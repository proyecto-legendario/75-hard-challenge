#!/bin/bash
set -euo pipefail

# Pass the dedicated simulator UDID and the test method to run.
# Install build 6 before test01, upgrade in place before test02, and use a clean build 7 install for test03.
device_id=$1
test_name=$2
case "$test_name" in
  test01SeedEnglishBuild6|test02UpgradeAndShareEnglish|test03FreshSpanishGridSharing|\
  test04GridAndDayOneLinks|test05WidgetLinksOpenForms|test06ProgressPhotoSharesLocally|\
  test07AllGridDesignSets) ;;
  *) printf 'Unknown test method %s\n' "$test_name" >&2; exit 2 ;;
esac

xcrun simctl list devices booted -j | /usr/bin/python3 -c '
import json, sys
matches = [d for devices in json.load(sys.stdin)["devices"].values() for d in devices
           if d["udid"] == sys.argv[1] and d["name"] == "Hardline 039 Verification"]
if len(matches) != 1:
    sys.exit("Boot Hardline 039 Verification and supply its simulator UDID.")
' "$device_id"
app_path=$(xcrun simctl get_app_container "$device_id" com.legendario.hardline app)
build_number=$(plutil -extract CFBundleVersion raw "$app_path/Info.plist")
if [[ "$test_name" == test01SeedEnglishBuild6 && "$build_number" != 6 ]]; then
  printf 'Install build 6 before seeding the upgrade fixture. Found build %s.\n' "$build_number" >&2
  exit 2
fi
if [[ "$test_name" != test01SeedEnglishBuild6 && ! "$build_number" =~ ^[0-9]+$ ]]; then
  printf 'Expected a numeric build number. Found %s.\n' "$build_number" >&2
  exit 2
fi
if [[ "$test_name" != test01SeedEnglishBuild6 && "$build_number" -lt 7 ]]; then
  printf 'Install the free build before exercising grid sharing. Found build %s.\n' "$build_number" >&2
  exit 2
fi

source_dir=$(cd "$(dirname "$0")" && pwd)
project_dir=$(mktemp -d "${TMPDIR:-/tmp}/hardline-release-ui.XXXXXX")
cp "$source_dir/HardlineReleaseUITests.swift" "$source_dir/HardlineLinksUITests.swift" \
  "$source_dir/free-release-simulator.rb" "$project_dir/"
cd "$project_dir"

if ! ruby -e 'require "xcodeproj"' 2>/dev/null; then
  pod_gems="$(brew --prefix cocoapods)/libexec"
  export GEM_PATH="$pod_gems:$(ruby -e 'require "rubygems"; puts Gem.path.join(":")')"
fi
ruby free-release-simulator.rb
printf 'Test artifacts will be saved in %s\n' "$project_dir"
xcodebuild test -project HardlineReleaseQA.xcodeproj -scheme HardlineReleaseUITests \
  -jobs 2 -destination "platform=iOS Simulator,id=$device_id" -parallel-testing-enabled NO \
  -derivedDataPath "$project_dir/build" -resultBundlePath "$project_dir/Results.xcresult" \
  "-only-testing:HardlineReleaseUITests/HardlineReleaseUITests/$test_name"
