import { Plugin } from "@opencode/plugin"

type ModelRef = { providerID: string; id: string; variant?: string }

interface AgentRule {
  id: string
  free: ModelRef
  paid: ModelRef
}

// Keep in sync with .opencode/opencode.jsonc (mode toggle comments).
const RULES: AgentRule[] = [
  {
    id: "scout",
    free: { providerID: "opencode", id: "deepseek-v4.1-flash-free" },
    paid: { providerID: "opencode-go", id: "glm-5.3-flash", variant: "high" },
  },
  {
    id: "explore",
    free: { providerID: "opencode", id: "tidepool-alpha-free" },
    paid: { providerID: "opencode-go", id: "glm-5.3-flash", variant: "low" },
  },
  {
    id: "general",
    free: { providerID: "opencode-go", id: "hy4-flash-free" },
    paid: { providerID: "opencode-go", id: "minimax-m3.1-flash", variant: "medium" },
  },
]

const flipped = new Set<string>()

function toRef(m: ModelRef): { providerID: string; id: string; variant?: string } {
  return { providerID: m.providerID, id: m.id, ...(m.variant ? { variant: m.variant } : {}) }
}

function refString(m: ModelRef): string {
  return `${m.providerID}/${m.id}${m.variant ? `#${m.variant}` : ""}`
}

function sameModel(a: ModelRef, b: { providerID: string; id: string; variant?: string }): boolean {
  return a.providerID === b.providerID && a.id === b.id
}

function isQuotaError(error: { type: string; message: string; status?: number }): boolean {
  if (error.status === 429) return true
  const text = `${error.type} ${error.message}`.toLowerCase()
  return /quota|credit|insufficient|exceeded|rate.?limit/.test(text)
}

export default Plugin.define({
  id: "mi-lana-model-fallback",
  async setup(ctx) {
    async function applyMode(mode: "free" | "paid", only?: string): Promise<void> {
      const targets = RULES.filter((rule) => !only || rule.id === only)
      await ctx.agent.transform((editor) => {
        for (const rule of targets) {
          editor.update(rule.id, (agent) => {
            agent.model = toRef(mode === "paid" ? rule.paid : rule.free)
          })
        }
      })
      console.log(
        `[model-fallback] mode=${mode}${only ? ` agent=${only}` : ` agents=${targets.map((t) => t.id).join(",")}`}`,
      )
    }

    // Automatic flip: a configured free model failing twice with a quota-style
    // error moves that agent to its paid fallback. Subagent launches after the
    // flip use the paid model; the failing run itself is not rescued.
    await ctx.session.hook("retry", (event) => {
      const rule = RULES.find((r) => sameModel(r.free, event.model))
      if (!rule) return
      if (!isQuotaError(event.error)) return
      if (event.attempt < 2) return
      if (flipped.has(rule.id)) return
      flipped.add(rule.id)
      void applyMode("paid", rule.id).catch((err) =>
        console.error(`[model-fallback] flip of ${rule.id} failed:`, err),
      )
    })

    await ctx.command.transform((editor) => {
      editor.add({
        name: "modo-paga",
        description: "Switch scout/explore/general to their paid fallback models",
        execute: async ({ sessionID }) => {
          await applyMode("paid")
          await ctx.session.synthetic({
            sessionID,
            text: `Modo paga aplicado: ${RULES.map((r) => `${r.id} → ${refString(r.paid)}`).join(", ")}.`,
          })
        },
      })
      editor.add({
        name: "modo-gratis",
        description: "Restore scout/explore/general to their free models",
        execute: async ({ sessionID }) => {
          flipped.clear()
          await applyMode("free")
          await ctx.session.synthetic({
            sessionID,
            text: `Modo gratis aplicado: ${RULES.map((r) => `${r.id} → ${refString(r.free)}`).join(", ")}.`,
          })
        },
      })
    })
  },
})
