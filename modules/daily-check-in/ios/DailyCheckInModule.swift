import AppIntents
import ExpoModulesCore
import Foundation

private struct Draft: Codable {
  let id: String
  let title: String
  let operation: String
  let amount: Double?
  let createdAt: Double
}

private let draftQueued = Notification.Name("HardlineDailyCheckInDraftQueued")

private actor DraftInbox {
  static let shared = DraftInbox()
  private let key = "daily-check-in-inbox"
  private let defaults = UserDefaults.standard

  func enqueue(title: String, operation: String, amount: Double?) throws {
    let draft = Draft(
      id: UUID().uuidString, title: title, operation: operation, amount: amount,
      createdAt: Date().timeIntervalSince1970 * 1000
    )
    try store(read() + [draft])
    NotificationCenter.default.post(name: draftQueued, object: nil)
  }

  func peek() throws -> String? {
    guard let draft = read().first else { return nil }
    return String(decoding: try JSONEncoder().encode(draft), as: UTF8.self)
  }

  func remove(_ id: String) throws {
    try store(read().filter { $0.id != id })
  }

  private func read() -> [Draft] {
    guard let data = defaults.data(forKey: key) else { return [] }
    return (try? JSONDecoder().decode([Draft].self, from: data)) ?? []
  }

  private func store(_ drafts: [Draft]) throws {
    defaults.set(try JSONEncoder().encode(drafts), forKey: key)
  }
}

enum CheckInOperation: String, AppEnum {
  case complete, incomplete, add, set

  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Change"
  static let caseDisplayRepresentations: [Self: DisplayRepresentation] = [
    .complete: "Complete task",
    .incomplete: "Mark task incomplete",
    .add: "Add to counter",
    .set: "Set counter total"
  ]
}

public struct ReviewDailyCheckInIntent: AppIntent {
  public static let title: LocalizedStringResource = "Review Daily Check-in"
  public static let openAppWhenRun = true
  public static let authenticationPolicy: IntentAuthenticationPolicy = .requiresLocalDeviceAuthentication

  public init() {}

  @Parameter(title: "Task name") var taskName: String
  @Parameter(title: "Change") var operation: CheckInOperation
  @Parameter(title: "Amount") var amount: Double?

  public static var parameterSummary: some ParameterSummary {
    Summary("\(\.$operation) for \(\.$taskName)") {
      \.$amount
    }
  }

  public func perform() async throws -> some IntentResult {
    let value: Double?
    switch operation {
    case .add, .set:
      if let amount {
        value = amount
      } else {
        value = try await $amount.requestValue("How much?")
      }
    case .complete, .incomplete:
      value = nil
    }
    try await DraftInbox.shared.enqueue(
      title: String(taskName.prefix(80)), operation: operation.rawValue, amount: value)
    return .result()
  }
}

@available(iOS 17.0, *)
public struct DailyCheckInIntents: AppIntentsPackage {}

public final class DailyCheckInModule: Module {
  private var observers: [NSObjectProtocol] = []

  public func definition() -> ModuleDefinition {
    Name("DailyCheckIn")
    Events("draftQueued", "openFormQueued")
    OnStartObserving { [weak self] in
      self?.observe(draftQueued, event: "draftQueued")
      self?.observe(openFormQueued, event: "openFormQueued")
    }
    OnStopObserving { [weak self] in
      self?.stopObservingInbox()
    }
    OnDestroy { [weak self] in
      self?.stopObservingInbox()
    }
    #if DEBUG
    AsyncFunction("enqueueTestDraft") { (title: String) async throws in
      try await DraftInbox.shared.enqueue(title: title, operation: "add", amount: 2)
    }
    #endif
    AsyncFunction("peekDraft") { () async throws -> String? in
      try await DraftInbox.shared.peek()
    }
    AsyncFunction("removeDraft") { (id: String) async throws in
      try await DraftInbox.shared.remove(id)
    }
    AsyncFunction("takeOpenForm") { () async -> String? in
      await OpenFormInbox.shared.take()
    }
  }

  private func observe(_ notification: Notification.Name, event: String) {
    observers.append(NotificationCenter.default.addObserver(
      forName: notification, object: nil, queue: .main
    ) { [weak self] _ in
      self?.sendEvent(event)
    })
  }

  private func stopObservingInbox() {
    for observer in observers {
      NotificationCenter.default.removeObserver(observer)
    }
    observers.removeAll()
  }
}
