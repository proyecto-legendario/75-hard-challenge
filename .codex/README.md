# Hardline Codex setup

Start a new session in a trusted checkout. The main thread uses Sol Low and
orchestrates the approval, worktree, and integration workflow in
[AGENTS.md](../AGENTS.md). Large plans can run up to three independent
subagents at once, with one level of delegation.

| Role     | Model     | Assignment                                          |
| -------- | --------- | --------------------------------------------------- |
| Locator  | Luna High | Targeted code lookup with path and line evidence    |
| Scout    | Luna High | Bounded research and read-only lookups              |
| Builder  | Sol Low   | Approved edits in assigned paths and focused checks |
| Reviewer | Luna High | Diff evidence against the plan and repo invariants  |

User-facing chat uses Ultracave. Agent briefs and reports use Megacave, with technical details quoted
verbatim. Codex uses fixed role models. OpenCode manages its own model
rotation and fallback. Codex agents inherit the session sandbox and approval
settings. The scout's shell tool is disabled. Other role boundaries are
instructions, including the locator's read-only command scope and the
reviewer's use of git diff.
