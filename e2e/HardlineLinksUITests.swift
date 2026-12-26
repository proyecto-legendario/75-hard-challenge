import Foundation
import XCTest

extension HardlineReleaseUITests {
    func test04GridAndDayOneLinks() throws {
        launch()
        try openReleaseLink("hardline://share?kind=grid")
        XCTAssertTrue(element("Share card preview").waitForExistence(timeout: 12))
        XCTAssertTrue(element("Original").exists)
        shareAndDismiss(spanish: false)
        tap(app.buttons["Close"])
        XCTAssertTrue(element("Share card preview").waitForNonExistence(timeout: 6))

        try openReleaseLink("hardline://share?kind=milestone&day=1")
        XCTAssertTrue(element("Share card preview").waitForExistence(timeout: 12))
        XCTAssertFalse(element("Original").exists)
        shareAndDismiss(spanish: false)
        tap(app.buttons["Close"])
        XCTAssertTrue(element("Share card preview").waitForNonExistence(timeout: 6))
    }

    func test05WidgetLinksOpenForms() throws {
        launch()
        try openReleaseLink("hardline://reading/add")
        XCTAssertTrue(element("Add reading material").waitForExistence(timeout: 12))
        XCTAssertTrue(element("Title or name").exists)
        tap(app.buttons["Close"])
        XCTAssertTrue(element("Title or name").waitForNonExistence(timeout: 6))

        try openReleaseLink("hardline://exercise/add?source=widget")
        XCTAssertTrue(element("Add exercise").waitForExistence(timeout: 12))
        XCTAssertTrue(element("Duration in minutes").exists)
        tap(app.buttons["Cancel"], reveal: true)
        XCTAssertTrue(element("Duration in minutes").waitForNonExistence(timeout: 6))
    }

    func test06ProgressPhotoSharesLocally() {
        launch()
        tap(tab("Photos"))
        let thumbnail = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Day 1 ·")).firstMatch

        // If the attempt has no photo, import a fixture from the dedicated simulator's library.
        if !thumbnail.exists {
            tap(app.buttons["Add today’s photo"])
            tap(app.buttons["Choose from library"])
            // The system picker exposes individual assets as images on newer iOS versions.
            let firstPhoto = element("PXGGridLayout-Info")
            let legacyCell = app.collectionViews.cells.firstMatch
            if firstPhoto.waitForExistence(timeout: 18) {
                tap(firstPhoto)
            } else if legacyCell.exists {
                tap(legacyCell)
            } else {
                // Some versions of the out-of-process picker group the images.
                // The first cell is one sixth of the way across its three-column grid.
                let grid = app.descendants(matching: .any).matching(
                    NSPredicate(format: "label BEGINSWITH %@", "Photo,")
                ).firstMatch
                XCTAssertTrue(grid.waitForExistence(timeout: 10), "Seed one sample image in simulator Photos")
                let offset = grid.frame.width > app.frame.width / 2 ? 1.0 / 6 : 0.5
                grid.coordinate(withNormalizedOffset: CGVector(dx: offset, dy: 0.15)).tap()
            }
        }

        tap(thumbnail, reveal: true)
        tap(app.buttons["Share"], reveal: true)
        XCTAssertTrue(element("Share card preview").waitForExistence(timeout: 12))
        shareAndDismiss(spanish: false)
        tap(app.buttons["Close"])
        XCTAssertTrue(element("Share card preview").waitForNonExistence(timeout: 6))
    }

    func test07AllGridDesignSets() throws {
        launch()
        try openReleaseLink("hardline://share?kind=grid")
        let share = app.buttons["Share"]
        let save = app.cells.matching(
            NSPredicate(format: "label IN %@", ["Save Image", "Guardar imagen"])
        ).firstMatch
        let sets = ["Original", "Abstract", "Sketch", "Doomed", "Editorial", "Impacto", "Nocturno"]
        for name in sets {
            let tab = element(name)
            XCTAssertTrue(tab.waitForExistence(timeout: 12), "Missing design: \(name)")
            if !tab.isSelected { tap(tab) }
            let selected = XCTNSPredicateExpectation(predicate: NSPredicate(format: "selected == true"), object: tab)
            XCTAssertEqual(XCTWaiter.wait(for: [selected], timeout: 8), .completed,
                           "Design did not select: \(name)")
            let ready = NSPredicate(format: "hittable == true AND enabled == true")
            let canShare = XCTNSPredicateExpectation(predicate: ready, object: share)
            XCTAssertEqual(XCTWaiter.wait(for: [canShare], timeout: 16), .completed,
                           "Share remained unavailable: \(name)")
            let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            image.name = "Theme " + name
            image.lifetime = .keepAlways
            add(image)
            tap(share)
            XCTAssertTrue(save.waitForExistence(timeout: 45), "Missing Save Image action: \(name)")
            // Run after the fresh-install test has granted Photos add-only access.
            tap(save)
            XCTAssertTrue(save.waitForNonExistence(timeout: 20), "Save Image did not close: \(name)")
            let recovered = XCTNSPredicateExpectation(predicate: ready, object: share)
            XCTAssertEqual(XCTWaiter.wait(for: [recovered], timeout: 35), .completed,
                           "Share did not recover after saving: \(name)")
        }
    }

    private func openReleaseLink(_ link: String) throws {
        app.open(try XCTUnwrap(URL(string: link)))
    }
}
