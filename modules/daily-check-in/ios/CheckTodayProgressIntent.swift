import AppIntents
import Foundation

// Read only the fields already computed by the engine for WidgetSummary v2.
private struct ProgressSummary: Decodable {
  enum State: String, Decodable {
    case none, scheduled, active, completed, failed
  }

  let v: Int
  let generatedAt: Double
  let dayEndsAt: Double
  let state: State
  let dayNumber: Int
  let done: Int
  let total: Int

  static func load(at date: Date) -> Self? {
    let now = date.timeIntervalSince1970 * 1000
    guard
      let appGroup = Bundle.main.object(forInfoDictionaryKey: "HardlineWidgetAppGroup") as? String,
      let json = UserDefaults(suiteName: appGroup)?.string(forKey: "summary"),
      let summary = try? JSONDecoder().decode(Self.self, from: Data(json.utf8)),
      summary.v == 2,
      summary.generatedAt <= now, now < summary.dayEndsAt
    else { return nil }
    return summary
  }
}

public struct CheckTodayProgressIntent: AppIntent {
  public static let title: LocalizedStringResource = "Check Today's Progress"
  public static let description = IntentDescription(
    "Tell me the challenge day and how many required tasks are complete."
  )
  public static let authenticationPolicy: IntentAuthenticationPolicy = .requiresLocalDeviceAuthentication

  public init() {}

  public func perform() async throws -> some IntentResult & ReturnsValue<String> & ProvidesDialog {
    var response = progressResponse()
    // Resolve once with the app's language so Shortcuts' text output and dialog agree.
    if let language = Bundle.main.preferredLocalizations.first {
      response.locale = Locale(identifier: language)
    }
    let message = String(localized: response)
    return .result(value: message, dialog: "\(message)")
  }

  private func progressResponse() -> LocalizedStringResource {
    guard let summary = ProgressSummary.load(at: Date()) else {
      return "Open Hardline to refresh today's progress."
    }
    guard summary.state == .active else {
      return "There is no active challenge day in Hardline today."
    }
    return "Day \(summary.dayNumber). Required tasks complete: \(summary.done) of \(summary.total)."
  }
}
