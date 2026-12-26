#!/usr/bin/env python3
"""Check a local Hardline App Store export on macOS before uploading it."""

import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import plistlib
import subprocess
import tempfile


def require(condition, message):
    if not condition:
        raise SystemExit(f"FAIL  {message}")


def read_plist(path):
    require(path.is_file(), f"Missing {path.parent.name}/{path.name}")
    return plistlib.loads(path.read_bytes())


def check_target(target, identifier, config, build):
    info = read_plist(target / "Info.plist")
    require(info["CFBundleIdentifier"] == identifier, f"{target.name} bundle ID")
    require(info["CFBundleShortVersionString"] == config["version"], f"{target.name} version")
    require(info["CFBundleVersion"] == build, f"{target.name} build number")
    require(info["DTPlatformName"] == "iphoneos", f"{target.name} must target devices")
    for locale in ("en", "es"):
        require((target / f"{locale}.lproj" / "Localizable.strings").is_file(),
                f"{target.name} missing {locale} strings")

    subprocess.run(["codesign", "--verify", "--strict", target], check=True)
    signed = plistlib.loads(subprocess.check_output(
        ["codesign", "-d", "--entitlements", ":-", target], stderr=subprocess.PIPE
    ))
    profile = plistlib.loads(subprocess.check_output(
        ["security", "cms", "-D", "-i", target / "embedded.mobileprovision"]
    ))
    require(profile["ExpirationDate"] > dt.datetime.now(dt.timezone.utc).replace(tzinfo=None),
            f"{target.name} profile expired")
    require(not profile.get("ProvisionedDevices") and not profile.get("ProvisionsAllDevices"),
            f"{target.name} requires an App Store distribution profile")
    team = signed["com.apple.developer.team-identifier"]
    for rights in (signed, profile["Entitlements"]):
        require(rights["application-identifier"] == f"{team}.{identifier}", "Signing ID mismatch")
        require(not rights.get("get-task-allow"), f"{target.name} debugger enabled")
        require(config["appGroup"] in rights.get("com.apple.security.application-groups", []),
                f"{target.name} missing shared App Group")
        if identifier == config["bundleIdentifier"]:
            require(rights.get("com.apple.developer.healthkit"), "Missing app HealthKit entitlement")
            require(rights.get("aps-environment") == "production", "Push entitlement must be production")

    privacy = read_plist(target / "PrivacyInfo.xcprivacy")
    require(privacy.get("NSPrivacyTracking") is False and not privacy.get("NSPrivacyTrackingDomains")
            and not privacy.get("NSPrivacyCollectedDataTypes"), f"{target.name} privacy declaration")
    require(any(entry["NSPrivacyAccessedAPIType"] == "NSPrivacyAccessedAPICategoryUserDefaults"
                and "1C8F.1" in entry["NSPrivacyAccessedAPITypeReasons"]
                for entry in privacy.get("NSPrivacyAccessedAPITypes", [])),
            f"{target.name} missing App Group UserDefaults reason")
    print(f"OK    {identifier} {config['version']} ({build}), {info['DTSDKName']}, "
          f"iOS {info['MinimumOSVersion']}+, profile expires {profile['ExpirationDate'].date()}")
    return info, team


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ipa", type=Path)
    parser.add_argument("build", help="Expected CFBundleVersion")
    args = parser.parse_args()
    config = json.loads((Path(__file__).resolve().parents[1] / "src/config/product.json").read_text())
    with tempfile.TemporaryDirectory(prefix="hardline-ipa-") as directory:
        subprocess.run(["ditto", "-x", "-k", args.ipa.resolve(), directory], check=True)
        apps = list((Path(directory) / "Payload").glob("*.app"))
        require(len(apps) == 1, "Expected one app")
        app = apps[0]
        subprocess.run(["codesign", "--verify", "--deep", "--strict", app], check=True)
        app_id = config["bundleIdentifier"]
        info, team = check_target(app, app_id, config, args.build)
        require(info["UIDeviceFamily"] == [1], "Expected an iPhone-only app")
        require(info.get("ITSAppUsesNonExemptEncryption") is False, "Check export compliance")
        localized = plistlib.loads(subprocess.check_output([
            "plutil", "-convert", "xml1", "-o", "-", app / "es.lproj/InfoPlist.strings"
        ]))
        for key in ("NSCameraUsageDescription", "NSPhotoLibraryUsageDescription",
                    "NSPhotoLibraryAddUsageDescription",
                    "NSHealthShareUsageDescription", "NSHealthUpdateUsageDescription"):
            require(info.get(key, "").strip(), f"Missing {key}")
            require(localized.get(key, "").strip(), f"Missing Spanish {key}")
        require(info.get("CFBundleIcons", {}).get("CFBundlePrimaryIcon"), "Missing app icon")
        schemes = {scheme for entry in info.get("CFBundleURLTypes", [])
                   for scheme in entry.get("CFBundleURLSchemes", [])}
        require(config["scheme"] in schemes, "Missing widget deep-link scheme")
        require(info.get("HardlineWidgetAppGroup") == config["appGroup"],
                "The Check Progress shortcut cannot read the widget summary")
        actions_file = app / "Metadata.appintents/extract.actionsdata"
        require(actions_file.is_file(), "Missing App Intents metadata")
        actions = json.loads(actions_file.read_bytes())["actions"]
        expected = {"CheckTodayProgressIntent", "ReviewDailyCheckInIntent",
                    "OpenReadingLogEntryIntent", "OpenWorkoutLogEntryIntent"}
        require(expected.issubset(actions), "Missing a Hardline shortcut")
        phrases = {}
        for locale in ("en", "es"):
            table = app / f"{locale}.lproj" / "AppShortcuts.strings"
            require(table.is_file(), f"Missing {locale} shortcut phrases")
            phrases[locale] = plistlib.loads(subprocess.check_output([
                "plutil", "-convert", "xml1", "-o", "-", table
            ]))
            require(len(phrases[locale]) >= len(expected)
                    and all(value.strip() for value in phrases[locale].values()),
                    f"Incomplete {locale} shortcut phrases")
        require(phrases["en"].keys() == phrases["es"].keys(), "Shortcut phrase keys differ")
        widget = app / "PlugIns/HardlineWidget.appex"
        extension, widget_team = check_target(widget, app_id + ".progresswidget", config, args.build)
        require(team == widget_team, "App and widget signing teams differ")
        require(extension["NSExtension"]["NSExtensionPointIdentifier"] == "com.apple.widgetkit-extension",
                "Unexpected extension type")
        require(not any(app.rglob("*.storekit")) and not any(app.rglob("*.xctest")),
                "Local StoreKit or XCTest resources present")
        bundle = (app / "main.jsbundle").read_bytes()
        require(bundle, "Missing release JavaScript")
        require("iap" not in config and "entitlement" not in config,
                "Unexpected purchase configuration")
        for marker in (b"com.legendario.hardline.lifetime", b"com.legendario.hardline.entitlement",
                       b"expo-iap", b"expo-secure-store", b"paywall.headline",
                       b"restorePurchases", b"GridSharePaywall"):
            require(marker not in bundle, f"Retired store code in JavaScript: {marker.decode()}")
        executable = (app / info["CFBundleExecutable"]).read_bytes()
        for marker in (b"ExpoIapModule", b"ExpoIAPModule", b"OpenIAP", b"OpenIapModule"):
            require(marker not in executable, f"Unexpected native module: {marker.decode()}")
        print("OK    English and Spanish permission text and shortcut phrases")
        print("OK    No retired purchase identifiers, modules or test catalogs")
        print(f"OK    IPA SHA-256 {hashlib.sha256(args.ipa.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    main()
