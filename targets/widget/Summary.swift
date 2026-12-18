import Foundation
import SwiftUI

/// Mirror of `WidgetSummary` in src/services/widgetSummary.ts (version `v`).
/// The app writes it as JSON to the App Group; the widget never opens the database.
struct WidgetPalette: Codable {
  let background: String
  let surface: String
  let text: String
  let textMuted: String
  let accent: String
  let onAccent: String
  let complete: String
  let partial: String
  let missed: String
  let upcoming: String
  let today: String
}

struct WidgetLabels: Codable {
  let taskCount: String?
  let resetTaskCount: String?
  let tasksRemaining: String?
  let resetTasksRemaining: String?
  let day: String
  let of: String
  let streak: String
  let dayComplete: String
  let newDay: String
  let noChallenge: String
  let startsIn: String
  let finished: String
  let restart: String
  let readingAdd: String
  let exerciseAdd: String?
}

struct WidgetTaskItem: Codable {
  let title: String
  let done: Bool
}

struct WidgetColors: Codable {
  let light: WidgetPalette
  let dark: WidgetPalette
}

struct WidgetSummary: Codable {
  let v: Int
  let generatedAt: Double
  let dayEndsAt: Double
  let state: String
  let challengeName: String
  let dayNumber: Int
  let durationDays: Int
  let streak: Int
  let done: Int
  let total: Int
  let tasks: [WidgetTaskItem]
  let grid: String
  let todayGridIndex: Int?
  let labels: WidgetLabels
  let colors: WidgetColors

  static let supportedVersion = 2

  /// After the logical day ends without the app being opened, show a fresh day
  /// instead of yesterday's ticks.
  func rolledOver(at date: Date) -> Bool {
    state == "active" && date.timeIntervalSince1970 * 1000 >= dayEndsAt
  }
}

enum SummaryStore {
  /// Must match `appGroup` in src/config/product.json.
  static let appGroup = "group.com.legendario.hardline"
  static let key = "summary"

  static func load() -> WidgetSummary? {
    guard
      let json = UserDefaults(suiteName: appGroup)?.string(forKey: key),
      let data = json.data(using: .utf8),
      let summary = try? JSONDecoder().decode(WidgetSummary.self, from: data),
      summary.v == WidgetSummary.supportedVersion
    else { return nil }
    return summary
  }
}

extension Color {
  /// Parses #RRGGBB or #RRGGBBAA; unknown input falls back to gray.
  init(hex: String) {
    var value = hex.trimmingCharacters(in: .whitespacesAndNewlines)
    if value.hasPrefix("#") { value.removeFirst() }
    var rgba: UInt64 = 0
    guard Scanner(string: value).scanHexInt64(&rgba), value.count == 6 || value.count == 8 else {
      self = .gray
      return
    }
    if value.count == 6 { rgba = (rgba << 8) | 0xFF }
    self = Color(
      .sRGB,
      red: Double((rgba >> 24) & 0xFF) / 255,
      green: Double((rgba >> 16) & 0xFF) / 255,
      blue: Double((rgba >> 8) & 0xFF) / 255,
      opacity: Double(rgba & 0xFF) / 255
    )
  }
}

/// Resolved SwiftUI colors for the current appearance.
struct Palette {
  let background: Color
  let surface: Color
  let text: Color
  let textMuted: Color
  let accent: Color
  let onAccent: Color
  let complete: Color
  let partial: Color
  let missed: Color
  let upcoming: Color
  let today: Color

  init(_ p: WidgetPalette) {
    background = Color(hex: p.background)
    surface = Color(hex: p.surface)
    text = Color(hex: p.text)
    textMuted = Color(hex: p.textMuted)
    accent = Color(hex: p.accent)
    onAccent = Color(hex: p.onAccent)
    complete = Color(hex: p.complete)
    partial = Color(hex: p.partial)
    missed = Color(hex: p.missed)
    upcoming = Color(hex: p.upcoming)
    today = Color(hex: p.today)
  }

  /// Ember defaults, used until the app writes a summary.
  static func fallback(dark: Bool) -> Palette {
    Palette(
      WidgetPalette(
        background: dark ? "#0B0B0C" : "#F4F2EE",
        surface: dark ? "#161617" : "#FFFFFF",
        text: dark ? "#F4F2EE" : "#111111",
        textMuted: dark ? "#B9B5AE" : "#4A4743",
        accent: dark ? "#FF5A26" : "#C8380B",
        onAccent: dark ? "#0B0B0C" : "#FFFFFF",
        complete: dark ? "#FF5A26" : "#C8380B",
        partial: dark ? "#8A3A1E" : "#F4A58A",
        missed: dark ? "#77706B" : "#3A3633",
        upcoming: dark ? "#222224" : "#E2DED6",
        today: dark ? "#F4F2EE" : "#111111"
      ))
  }
}
