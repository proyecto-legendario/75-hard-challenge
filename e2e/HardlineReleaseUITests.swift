import XCTest

final class HardlineReleaseUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.legendario.hardline")

    override func setUpWithError() throws {
        continueAfterFailure = false
        #if targetEnvironment(simulator)
        try XCTSkipUnless(ProcessInfo.processInfo.environment["SIMULATOR_DEVICE_NAME"] == "Hardline 039 Verification")
        #else
        throw XCTSkip("These tests require the dedicated release simulator.")
        #endif
    }

    func launch(_ spanish: Bool = false) {
        app.launchArguments = [
            "-AppleLanguages", spanish ? "(es)" : "(en)",
            "-AppleLocale", spanish ? "es_MX" : "en_US"
        ]
        app.launch()
    }

    func element(_ label: String, in application: XCUIApplication? = nil) -> XCUIElement {
        (application ?? app).descendants(matching: .any).matching(identifier: label).firstMatch
    }

    func tab(_ label: String) -> XCUIElement {
        // Expo Router exposes the tab position in the button label on iOS.
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label + ",")).firstMatch
    }

    func tap(_ control: XCUIElement, reveal: Bool = false) {
        guard control.waitForExistence(timeout: 12) else {
            XCTFail("Missing control \(control). Current screen: \(app.debugDescription)")
            return
        }
        if reveal {
            for _ in 0..<4 {
                if control.isHittable { break }
                app.swipeUp()
            }
        }
        let tappable = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "hittable == true"), object: control
        )
        XCTAssertEqual(XCTWaiter.wait(for: [tappable], timeout: 15), .completed,
                       "Control is not tappable: \(control)")
        control.tap()
    }

    func onboard(spanish: Bool = false, dayEnd: Bool = false) {
        let next = app.buttons[spanish ? "Continuar" : "Continue"]
        tap(next)
        tap(next)
        if dayEnd {
            let hour = app.descendants(matching: .any)
                .matching(NSPredicate(format: "label MATCHES[c] %@", #"1:00\s*(AM|a\. m\.)?"#))
                .firstMatch
            tap(hour, reveal: true)
        }
        tap(next)
        if spanish {
            tap(app.buttons["Empezar el Día 1"])
            let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
            let permission = system.alerts.containing(
                NSPredicate(format: "label CONTAINS[c] %@", "Hardline")
            ).firstMatch
            let deny = permission.buttons.matching(
                NSPredicate(format: "label IN %@", ["Don’t Allow", "Don't Allow", "No permitir", "No permitirlo"])
            ).firstMatch
            tap(deny)
        } else {
            tap(app.buttons["Skip reminders"])
        }
    }

    private var diet: XCUIElement {
        app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Follow your diet")).firstMatch
    }

    func test01SeedEnglishBuild6() {
        launch()
        onboard(dayEnd: true)
        XCTAssertTrue(diet.waitForExistence(timeout: 12))
        let initial = diet.value as? String
        XCTAssertNotNil(initial, "The diet checkbox must expose its state")
        tap(diet)
        assertDietCompleted()
    }

    func test02UpgradeAndShareEnglish() {
        launch()
        assertDietCompleted()
        tap(tab("Progress"))
        openGrid(spanish: false)
        shareAndDismiss(spanish: false, saveLocally: true)
        tap(app.buttons["Close"])
        tap(tab("Settings"))
        XCTAssertFalse(element("Lifetime unlock").exists)
        XCTAssertFalse(element("Restore purchase").exists)
        archiveAndShare()
    }

    func archiveAndShare() {
        tap(app.buttons["End current attempt"], reveal: true)
        tap(app.alerts.buttons["End attempt"])
        tap(app.buttons["Attempt history"], reveal: true)
        let stopped = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Stopped")).firstMatch
        tap(stopped, reveal: true)
        openGrid(spanish: false)
        shareAndDismiss(spanish: false, saveLocally: true)
    }

    func test03FreshSpanishGridSharing() {
        launch(true)
        onboard(spanish: true)
        tap(tab("Progreso"))
        openGrid(spanish: true)
        shareAndDismiss(spanish: true, saveLocally: true)
    }

    func assertDietCompleted() {
        XCTAssertTrue(diet.waitForExistence(timeout: 12))
        let checked = NSPredicate(format: "value MATCHES[c] %@", #"(^|.*,\s*)checked($|,.*)|1"#)
        let expectation = XCTNSPredicateExpectation(predicate: checked, object: diet)
        XCTAssertEqual(XCTWaiter.wait(for: [expectation], timeout: 6), .completed,
                       "Expected a checked diet task. Found \(String(describing: diet.value))")
    }

    func openGrid(spanish: Bool) {
        tap(app.buttons[spanish ? "Compartir cuadrícula" : "Share progress grid"], reveal: true)
        let theme = element(spanish ? "Abstracto" : "Abstract")
        tap(theme)
        let selected = XCTNSPredicateExpectation(predicate: NSPredicate(format: "selected == true"), object: theme)
        XCTAssertEqual(XCTWaiter.wait(for: [selected], timeout: 8), .completed,
                       "The selected grid design must be visible before export")
        XCTAssertFalse(element(spanish ? "Restaurar compra" : "Restore purchase").exists)
    }

    private func saveToSimulatorPhotos() {
        let save = app.cells.matching(
            NSPredicate(format: "label IN %@", ["Save Image", "Guardar imagen"])
        ).firstMatch
        XCTAssertTrue(save.waitForExistence(timeout: 60), "Missing Save Image in the system share sheet")
        tap(save)
        let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let prompt = system.alerts.firstMatch
        if prompt.waitForExistence(timeout: 20) {
            // Only grant Photos add-only access, and only in this disposable simulator.
            let allow = prompt.buttons["kTCCServicePhotosAdd-allow-button"].firstMatch
            guard prompt.label.contains("Hardline"), allow.exists else {
                XCTFail("Unexpected permission request. No access granted.")
                return
            }
            let evidence = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            evidence.name = "Add-only Photos prompt"
            evidence.lifetime = .keepAlways
            add(evidence)
            tap(allow)
        }
        XCTAssertTrue(save.waitForNonExistence(timeout: 30))
    }

    func shareAndDismiss(spanish: Bool, saveLocally: Bool = false) {
        // A photo detail page can remain in the accessibility tree under its composer.
        let actions = app.buttons.matching(identifier: spanish ? "Compartir" : "Share")
        let share = actions.allElementsBoundByIndex.last(where: { $0.isHittable }) ?? actions.firstMatch
        let enabled = XCTNSPredicateExpectation(predicate: NSPredicate(format: "enabled == true"), object: share)
        XCTAssertEqual(XCTWaiter.wait(for: [enabled], timeout: 12), .completed)
        tap(share)
        if saveLocally {
            saveToSimulatorPhotos()
        } else {
            cancelShareSheet()
        }
        let ready = XCTNSPredicateExpectation(
            predicate: NSPredicate(format: "hittable == true AND enabled == true"), object: share
        )
        XCTAssertEqual(XCTWaiter.wait(for: [ready], timeout: 90), .completed,
                       "The composer must allow sharing again after the sheet closes")
    }

    private func cancelShareSheet() {
        let copy = app.descendants(matching: .any).matching(
            NSPredicate(format: "label IN %@", ["Copy", "Copiar"])
        ).firstMatch
        XCTAssertTrue(copy.waitForExistence(timeout: 60), "The system share sheet never opened")
        let settled = XCTNSPredicateExpectation(predicate: NSPredicate(format: "hittable == true"), object: copy)
        XCTAssertEqual(XCTWaiter.wait(for: [settled], timeout: 30), .completed)
        // The activity controller is presented above the app's own modal.
        // Dismiss the system sheet without choosing a sharing destination.
        let dismissal = element("PopoverDismissRegion")
        if dismissal.exists && dismissal.isHittable {
            dismissal.tap()
        } else {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25)).tap()
        }
        let sheet = element("ActivityListView")
        if !copy.waitForNonExistence(timeout: 6), sheet.exists && copy.isHittable {
            let header = sheet.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04))
            let bottom = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.97))
            header.press(forDuration: 0.1, thenDragTo: bottom)
        }
        XCTAssertTrue(copy.waitForNonExistence(timeout: 15), "The share sheet did not dismiss")
    }
}
