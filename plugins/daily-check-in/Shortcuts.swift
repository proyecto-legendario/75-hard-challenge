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
  }
}
