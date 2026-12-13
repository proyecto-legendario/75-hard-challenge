import AppIntents
import Foundation

enum OpenFormDestination: String {
  case reading, workout
}

let openFormQueued = Notification.Name("HardlineOpenFormQueued")

actor OpenFormInbox {
  static let shared = OpenFormInbox()
  private let key = "app-intent-open-form"
  private let defaults = UserDefaults.standard

  // The latest requested form is the foreground destination.
  func enqueue(_ destination: OpenFormDestination) {
    defaults.set(destination.rawValue, forKey: key)
    NotificationCenter.default.post(name: openFormQueued, object: nil)
  }

  func take() -> String? {
    guard let destination = defaults.string(forKey: key) else { return nil }
    defaults.removeObject(forKey: key)
    return OpenFormDestination(rawValue: destination)?.rawValue
  }
}

public struct OpenReadingLogEntryIntent: AppIntent {
  public static let title: LocalizedStringResource = "Open Reading Log Entry"
  public static let description = IntentDescription("Open the form for logging today's reading.")
  public static let openAppWhenRun = true
  @available(iOS 26.0, *)
  public static let supportedModes: IntentModes = .foreground

  public init() {}

  public func perform() async throws -> some IntentResult {
    await OpenFormInbox.shared.enqueue(.reading)
    return .result()
  }
}

public struct OpenWorkoutLogEntryIntent: AppIntent {
  public static let title: LocalizedStringResource = "Open Workout Log Entry"
  public static let description = IntentDescription("Open the form for logging a workout.")
  public static let openAppWhenRun = true
  @available(iOS 26.0, *)
  public static let supportedModes: IntentModes = .foreground

  public init() {}

  public func perform() async throws -> some IntentResult {
    await OpenFormInbox.shared.enqueue(.workout)
    return .result()
  }
}
