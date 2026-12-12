import SwiftUI
import WidgetKit

// MARK: - Timeline

struct HardlineEntry: TimelineEntry {
  let date: Date
  let summary: WidgetSummary?
}

struct HardlineProvider: TimelineProvider {
  func placeholder(in context: Context) -> HardlineEntry {
    HardlineEntry(date: Date(), summary: nil)
  }

  func getSnapshot(in context: Context, completion: @escaping (HardlineEntry) -> Void) {
    completion(HardlineEntry(date: Date(), summary: SummaryStore.load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<HardlineEntry>) -> Void) {
    let now = Date()
    let summary = SummaryStore.load()
    var entries = [HardlineEntry(date: now, summary: summary)]
    var refresh = now.addingTimeInterval(60 * 60)
    if let summary, summary.dayEndsAt > 0 {
      let dayEnd = Date(timeIntervalSince1970: summary.dayEndsAt / 1000)
      if dayEnd > now {
        // Flip to the "new day" state exactly at the user's day end.
        entries.append(HardlineEntry(date: dayEnd, summary: summary))
        refresh = min(refresh, dayEnd.addingTimeInterval(60))
      }
    }
    completion(Timeline(entries: entries, policy: .after(refresh)))
  }
}

// MARK: - Derived view model

struct WidgetModel {
  let palette: Palette
  let summary: WidgetSummary?
  let rolledOver: Bool

  init(entry: HardlineEntry, dark: Bool) {
    summary = entry.summary
    rolledOver = entry.summary?.rolledOver(at: entry.date) ?? false
    if let s = entry.summary {
      palette = Palette(dark ? s.colors.dark : s.colors.light)
    } else {
      palette = .fallback(dark: dark)
    }
  }

  var isActive: Bool { summary?.state == "active" }
  var done: Int { rolledOver ? 0 : (summary?.done ?? 0) }
  var total: Int { summary?.total ?? 0 }
  var dayComplete: Bool { isActive && total > 0 && done >= total }
  var progress: Double { total == 0 ? 0 : min(1, Double(done) / Double(total)) }

  /// A finished day rolls into the next one; an unfinished one stays put until the app judges it.
  var dayNumber: Int {
    guard let s = summary else { return 0 }
    if rolledOver && s.done >= s.total && s.total > 0 { return min(s.durationDays, s.dayNumber + 1) }
    return s.dayNumber
  }

  var tasks: [WidgetTaskItem] {
    guard let s = summary else { return [] }
    return rolledOver ? s.tasks.map { WidgetTaskItem(title: $0.title, done: false) } : s.tasks
  }

  var grid: [Character] {
    guard let s = summary else { return [] }
    return Array(s.grid)
  }

  var headline: String {
    guard let s = summary else { return "" }
    switch s.state {
    case "none": return s.labels.noChallenge
    case "scheduled": return s.labels.startsIn
    case "completed": return s.labels.finished
    case "failed": return s.labels.restart
    default: return rolledOver ? s.labels.newDay : (dayComplete ? s.labels.dayComplete : s.challengeName)
    }
  }

  func cellColor(_ c: Character) -> Color {
    switch c {
    case "c": return palette.complete
    case "p": return palette.partial
    case "m": return palette.missed
    default: return palette.upcoming
    }
  }
}

// MARK: - Pieces

struct DayCount: View {
  let model: WidgetModel
  let big: CGFloat

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Text((model.summary?.labels.day ?? "Day").uppercased())
        .font(.system(size: 11, weight: .bold))
        .tracking(1.2)
        .foregroundStyle(model.palette.textMuted)
      Text("\(model.dayNumber)")
        .font(.system(size: big, weight: .heavy))
        .monospacedDigit()
        .minimumScaleFactor(0.5)
        .lineLimit(1)
        .foregroundStyle(model.palette.text)
      if let s = model.summary, s.durationDays > 0 {
        Text("\(s.labels.of) \(s.durationDays)")
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(model.palette.textMuted)
      }
    }
    .accessibilityElement(children: .combine)
  }
}

struct Ring: View {
  let model: WidgetModel
  let size: CGFloat

  var body: some View {
    ZStack {
      Circle().stroke(model.palette.upcoming, lineWidth: size / 7)
      Circle()
        .trim(from: 0, to: model.progress)
        .stroke(model.palette.accent, style: StrokeStyle(lineWidth: size / 7, lineCap: .round))
        .rotationEffect(.degrees(-90))
      Text("\(model.done)/\(model.total)")
        .font(.system(size: size / 3.6, weight: .bold))
        .monospacedDigit()
        .foregroundStyle(model.palette.text)
    }
    .frame(width: size, height: size)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(model.done) / \(model.total)")
  }
}

struct Grid: View {
  let model: WidgetModel
  let columns: Int
  let cell: CGFloat
  let maxCells: Int

  var body: some View {
    let cells = Array(model.grid.suffix(maxCells))
    let rows = stride(from: 0, to: cells.count, by: columns).map { Array(cells[$0..<min($0 + columns, cells.count)]) }
    VStack(alignment: .leading, spacing: cell / 4) {
      ForEach(rows.indices, id: \.self) { r in
        HStack(spacing: cell / 4) {
          ForEach(rows[r].indices, id: \.self) { i in
            let c = rows[r][i]
            RoundedRectangle(cornerRadius: cell / 5)
              .fill(model.cellColor(c))
              .overlay(
                RoundedRectangle(cornerRadius: cell / 5)
                  .stroke(model.palette.today, lineWidth: c == "t" ? 2 : 0)
              )
              .frame(width: cell, height: cell)
          }
        }
      }
    }
    .accessibilityHidden(true)
  }
}

// MARK: - Families

struct SmallView: View {
  let model: WidgetModel

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .top) {
        DayCount(model: model, big: 40)
        Spacer(minLength: 0)
        if model.isActive { Ring(model: model, size: 42) }
      }
      Spacer(minLength: 0)
      Grid(model: model, columns: 7, cell: 12, maxCells: 7)
      Text(model.headline)
        .font(.system(size: 11, weight: .semibold))
        .lineLimit(1)
        .foregroundStyle(model.dayComplete ? model.palette.accent : model.palette.textMuted)
    }
  }
}

struct MediumView: View {
  let model: WidgetModel

  var body: some View {
    HStack(alignment: .top, spacing: 14) {
      VStack(alignment: .leading, spacing: 8) {
        DayCount(model: model, big: 40)
        Spacer(minLength: 0)
        Grid(model: model, columns: 7, cell: 10, maxCells: 28)
      }
      VStack(alignment: .leading, spacing: 5) {
        Text(model.headline)
          .font(.system(size: 12, weight: .bold))
          .lineLimit(1)
          .foregroundStyle(model.dayComplete ? model.palette.accent : model.palette.text)
        ForEach(Array(model.tasks.prefix(5).enumerated()), id: \.offset) { _, task in
          HStack(spacing: 6) {
            Image(systemName: task.done ? "checkmark.circle.fill" : "circle")
              .font(.system(size: 13, weight: .semibold))
              .foregroundStyle(task.done ? model.palette.accent : model.palette.textMuted)
            Text(task.title)
              .font(.system(size: 12, weight: .medium))
              .lineLimit(1)
              .strikethrough(task.done)
              .foregroundStyle(task.done ? model.palette.textMuted : model.palette.text)
          }
          .accessibilityElement(children: .combine)
        }
        Spacer(minLength: 0)
        if let s = model.summary, model.isActive {
          Text("\(s.labels.streak) \(s.streak)")
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(model.palette.textMuted)
        }
        if let s = model.summary {
          HStack(spacing: 12) {
            addShortcut(s.labels.readingAdd, icon: "book.closed.fill", url: "hardline://reading/add")
            if let label = s.labels.exerciseAdd {
              addShortcut(label, icon: "dumbbell.fill", url: "hardline://exercise/add?source=widget")
            }
          }
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
  }

  private func addShortcut(_ label: String, icon: String, url: String) -> some View {
    Link(destination: URL(string: url)!) {
      HStack(spacing: 2) {
        Image(systemName: icon)
          .font(.system(size: 13, weight: .semibold))
        Image(systemName: "plus")
          .font(.system(size: 8, weight: .bold))
      }
      .foregroundStyle(model.palette.accent)
      .padding(.vertical, 2)
    }
    .accessibilityLabel(Text(label))
  }
}

struct CircularView: View {
  let model: WidgetModel

  var body: some View {
    let total = Double(max(1, model.summary?.durationDays ?? 1))
    Gauge(value: Double(model.dayNumber), in: 0...total) {
      Text(model.summary?.labels.day ?? "Day")
    } currentValueLabel: {
      Text("\(model.dayNumber)").monospacedDigit()
    }
    .gaugeStyle(.accessoryCircularCapacity)
  }
}

struct RectangularView: View {
  let model: WidgetModel

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      if let s = model.summary {
        Text("\(s.labels.day) \(model.dayNumber) \(s.labels.of) \(s.durationDays)")
          .font(.headline)
          .widgetAccentable()
        Text(model.isActive ? "\(model.done)/\(model.total) · \(s.labels.streak) \(s.streak)" : model.headline)
          .font(.caption)
        Text(s.challengeName).font(.caption2).lineLimit(1)
      } else {
        Text("Hardline").font(.headline)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct InlineView: View {
  let model: WidgetModel

  var body: some View {
    if let s = model.summary, s.state != "none" {
      Text("\(s.labels.day) \(model.dayNumber) \(s.labels.of) \(s.durationDays)")
    } else {
      Text("Hardline")
    }
  }
}

struct HardlineWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: HardlineEntry

  var body: some View {
    let model = WidgetModel(entry: entry, dark: scheme == .dark)
    Group {
      switch family {
      case .systemMedium: MediumView(model: model)
      case .accessoryCircular: CircularView(model: model)
      case .accessoryRectangular: RectangularView(model: model)
      case .accessoryInline: InlineView(model: model)
      default: SmallView(model: model)
      }
    }
    .containerBackground(for: .widget) {
      model.palette.background
    }
    .widgetURL(URL(string: "hardline://today"))
  }
}

// MARK: - Widget

struct HardlineWidget: Widget {
  let kind = "HardlineWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: HardlineProvider()) { entry in
      HardlineWidgetView(entry: entry)
    }
    .configurationDisplayName("Hardline")
    .description("Today's checklist, day count and streak.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}

@main
struct HardlineWidgetBundle: WidgetBundle {
  var body: some Widget {
    HardlineWidget()
  }
}
