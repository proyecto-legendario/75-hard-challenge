# 75 Hard Challenge — OpenCode agent setup

Portable agent configuration: one orchestrator that plans and delegates, four
subagents with narrow write scopes. Synced from the kuent setup; copy this
directory into another repo to reuse it.

```
.opencode/
├── opencode.jsonc                  # agents, models, permissions
├── plugins/
│   └── model-fallback/index.ts     # auto paid fallback + /modo-* commands
└── prompts/
    ├── orchestrator.md             # plan → approval gate → delegate
    ├── locator.md                  # read-only code search
    ├── builder.md                  # edits src/, e2e/, plan checkboxes
    ├── reviewer.md                 # read-only diff review
    └── scout.md                    # read-only research: repo, MCP, web
```

## How it works

1. `orchestrator` is the default primary agent. It reads the repo docs, writes a
   numbered plan under `docs/plans/`, and stops for explicit approval.
2. After approval it delegates independent units, integrates the results, and
   keeps the plan checklist current.
3. Subagents cannot ask questions. A blocked subagent reports back instead of
   guessing.

Permissions are deny-by-default per role:

| Agent | Mode | Writes | Shell |
| --- | --- | --- | --- |
| `orchestrator` | primary | anything, small diffs | `git push`, `git reset --hard`, `git clean` ask |
| `locator` | subagent | nothing | denied |
| `scout` | subagent | nothing | denied; MCP tools and web search remain available |
| `builder` | subagent | `src/**`, `docs/plans/**`, `e2e/**` | push/rm/sudo denied |
| `reviewer` | subagent | nothing | only `git diff` |

Every agent denies reads of `*.env` and `*.env.*` (`*.env.example` is allowed).

## Model routing

Free-first: cheap agents run on $0 models and fall back to paid ones when the
free quota is exhausted. The `model-fallback` plugin flips an agent after two
quota-style failures (429, quota, credits) on its free model; `/modo-paga` and
`/modo-gratis` switch all three manually. The failing run is not rescued —
launches after the flip use the paid model. The plugin manages `scout`,
`explore` and `general` only; `locator`'s paid fallback is its commented line
in `opencode.jsonc`, swapped by hand.

| Agent | Free model (active) | Paid fallback |
| --- | --- | --- |
| default `model` | — | `opencode-go/glm-5.3` (root default drops `#variant`) |
| `orchestrator` | — | `opencode-go/glm-5.3#high`: planning carries the most ambiguity |
| `locator` | `opencode-go/hy4-flash-free#high` | `opencode-go/glm-5.3-flash#high` |
| `scout` | `opencode/deepseek-v4.1-flash-free` | `opencode-go/glm-5.3-flash#high` |
| `builder` | — | `opencode-go/glm-5.3-flash#high`: scoped edits with a clear spec |
| `reviewer` | — | `opencode-go/gpt-6-luna#high`: catches builder-model mistakes |
| `explore` (built-in) | `opencode/tidepool-alpha-free` | `opencode-go/glm-5.3-flash#low` |
| `general` (built-in) | `opencode-go/hy4-flash-free` | `opencode-go/minimax-m3.1-flash#medium` |
| `title` (built-in) | — | `opencode-go/mimo-v2.6-flash`: low-stakes calls |

Paid fallbacks are the commented lines next to each agent in `opencode.jsonc`.
`qwen3.8-flash` is not used anywhere: through the local proxy it fails with
"OpenCode Go requires an API key" (2026-11-22). Do not use Muse Spark or Iceman
Contributor here: those endpoints train on request data. Free models cost $0
and never burn credits; what runs out is their usage quota, which triggers the
automatic flip.

## Install in another repo

```bash
cp -R .opencode /path/to/your-repo/
```

Then:

1. Edit `opencode.jsonc` and replace model IDs with ones your provider exposes.
2. Replace the repo-specific invariants inside `prompts/*.md` (the stack and
   product rules in `AGENTS.md`) with your own. Keep the reporting and
   approval-gate lines.
3. Run `opencode` in the repo root. `orchestrator` loads by default.
4. Keep the config in version control so every teammate and every session
   starts from the same permissions.

Requires OpenCode V2: agent definitions in `opencode.jsonc`, `{file:...}`
prompt substitution, and the plugin API (`ctx.session.hook`,
`ctx.agent.transform`) for `model-fallback`. Verify all resolve before relying
on the approval gate; it is prompt-level, not enforced by the runtime.

## Design notes

- Plans are written by the agent, approved by a human, then frozen. Only
  checkboxes and status change during execution.
- `decisions.md` is append-only. Changed decisions are marked superseded, never
  edited.
- One model per role beats one model for everything: expensive reasoning where
  a wrong call is costly, cheap models where the scope is already bounded.
- The orchestrator denies `general` on purpose: a generic subagent would bypass
  the narrow write scopes above. Delegation goes to a named role or nowhere.
- No `migration` agent: this repo has no database yet. When one lands, copy the
  migration agent (prompt + permissions) from kuent.
