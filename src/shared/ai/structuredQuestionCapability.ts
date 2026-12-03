/**
 * Structured-question interaction capability.
 *
 * A "structured user question" is the narrow, schema-validated contract the
 * product renders as interactive single-select / multi-select controls:
 * `AskUserQuestion` / `builtin_AskUserQuestion` with 1-4 questions, each with
 * 2-4 options (`packages/agent-behavior/src/core/interaction/askUser.ts`,
 * `src/renderer/components/chat/messages/tools/shared/agentToolTypes.ts`).
 *
 * This is deliberately NOT arbitrary A2UI / remote UI: the client never
 * executes remote markup or synthesizes controls from unstructured prose.
 * A runtime that cannot produce the schema-validated call falls back to plain
 * text plus an explicit capability notice — it must not gain controls by
 * parsing freeform model output.
 *
 * Known gap: the DeepSeek Harness (`deepseek-harness`) ACP preset has no
 * question/elicitation protocol adapter, so its skill steps surface as text
 * while Claude Agent renders the same step through `AskUserQuestion`.
 */

/** Limits mirrored from the `AskUserQuestion` schemas (single source for docs/tests). */
export const STRUCTURED_QUESTION_LIMITS = {
  minQuestions: 1,
  maxQuestions: 4,
  minOptions: 2,
  maxOptions: 4
} as const

/**
 * Local ACP presets known not to produce structured question calls.
 * Everything not listed is treated as supporting the contract (fail-open for
 * new presets; add entries here only with evidence).
 */
export const STRUCTURED_QUESTION_UNSUPPORTED_PRESETS: ReadonlySet<string> = new Set(['deepseek-harness'])

export interface StructuredQuestionRuntime {
  /** Library agent runtime (`claude-code` | `pi` | `pi-durable` | `local`). */
  agentType?: string
  /** Local CLI preset id (e.g. `deepseek-harness`) — only meaningful for `local`. */
  presetId?: string
}

/**
 * Whether the selected runtime can produce structured user questions.
 * Library runtimes all support the contract; the `local` runtime defers to
 * the CLI preset denylist above (DSH unsupported).
 */
export function supportsStructuredQuestions(runtime: StructuredQuestionRuntime = {}): boolean {
  const { presetId } = runtime
  if (presetId !== undefined && STRUCTURED_QUESTION_UNSUPPORTED_PRESETS.has(presetId)) return false
  return true
}

/**
 * Stable, renderer-safe digest of a question list for draft migration across
 * runtime switches / retries (new approval id, same questions).
 * FNV-1a over the normalized JSON — not cryptographic, collision risk is
 * acceptable for a best-effort draft restore.
 */
export function structuredQuestionDigest(questions: unknown): string {
  const normalized = JSON.stringify(questions ?? null)
  let hash = 0x811c9dc5
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
