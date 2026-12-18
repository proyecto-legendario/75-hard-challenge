struct DailyCheckInShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: ReviewDailyCheckInIntent(),
      phrases: [
        "Log my day in \(.applicationName)",
        "Update my day in \(.applicationName)"
      ],
      shortTitle: "Review Check-in",
      systemImageName: "checklist"
    )
    AppShortcut(
      intent: CheckTodayProgressIntent(),
      phrases: ["Check my progress in \(.applicationName)"],
      shortTitle: "Check Progress",
      systemImageName: "chart.bar.fill"
    )
    AppShortcut(
      intent: OpenReadingLogEntryIntent(),
      phrases: ["Log reading in \(.applicationName)"],
      shortTitle: "Log Reading",
      systemImageName: "book.closed.fill"
    )
    AppShortcut(
      intent: OpenWorkoutLogEntryIntent(),
      phrases: ["Log a workout in \(.applicationName)"],
      shortTitle: "Log Workout",
      systemImageName: "dumbbell.fill"
    )
  }
}
