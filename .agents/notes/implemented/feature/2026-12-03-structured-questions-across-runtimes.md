# Agent Note: Consistent structured questions across Agent runtimes

Status: implemented

English | [中文](2026-12-03-structured-questions-across-runtimes.zh.md)

## Problem

[Issue #20215](https://github.com/CherryHQ/cherry-studio/issues/20215): users install skills that ask structured, multiple-choice questions to steer long Agent workflows. The same workflow rendered an interactive question with Claude Agent (through its `AskUserQuestion` tool) while DeepSeek Harness (DSH) fell back to plain text choices. Users could not tell whether the skill was misconfigured or the selected runtime lacked the interaction capability.

## Decision

Each runtime now declares structured-question support, and the product renders one consistent experience on top of the existing renderers:

- `src/shared/ai/structuredQuestionCapability.ts` owns the contract (1-4 questions, 2-4 options each), `supportsStructuredQuestions({ agentType, presetId })`, a renderer-safe question digest, and the A2UI boundary: schema-validated `AskUserQuestion` only, never remote markup, never controls synthesized from unstructured prose. The `deepseek-harness` preset is the known unsupported runtime; unknown presets fail open.
- `AgentRuntimeCapabilities.structuredQuestions` is true for `claude-code`, `pi`, `pi-durable` and `local`; the DSH denylist refines `local` per preset.
- Supported runtimes reuse `AskUserQuestionComposer` and `projectInteractionForm` for normalized single-select / multi-select controls (including elicitation and `native-request` interview actions).
- Unsupported runtimes show an explicit capability notice before the plain-text fallback: `agent.askUserQuestion.unsupportedNotice` in the composer, a `remote.interaction.questionUnsupported` warning notice in the remote projection. Submission still works through the free-text path.
- Unsubmitted answers migrate across runtime switches and retries: when the same question digest re-appears under a new approval id with an empty target draft, the draft is copied; the answer is submitted exactly once against the new approval id.
- The boundary is documented in `docs/dev/references/ai/local-agent-runtime.md` and `docs/dev/references/ai/adding-a-runtime.md`.

Related owners are unchanged: `AskUserQuestion` validation stays in `packages/agent-behavior`; per-runtime descriptors stay in `agentRuntimeCapabilities.ts`; parent-routed delegation questions stay with the local delegation decision.

## Alternatives considered

- Full per-preset capability matrix for every CLI: accurate but drifts; the fail-open denylist covers the known DSH gap.
- Parsing DSH plain-text choices into synthetic controls: rejected, risks hallucinated options and hides the limitation.
- Separate fallback composer for unsupported runtimes: rejected, duplicates the existing free-text path.

## Consequences

- DSH users see why a skill step has no choice controls and can answer in plain text or switch runtimes without losing a pending answer.
- New CLI presets are treated as supporting until evidence says otherwise; adding a denylist entry is the only change needed for a newly found gap.
- Draft migration is best-effort keyed by question digest and never overwrites an existing answer.

## Verification

- AC1 — `pnpm vitest run src/shared/ai/__tests__/structuredQuestionCapability.test.ts src/shared/ai/__tests__/structuredQuestionRuntimeCapability.test.ts`: 7 tests pass, covering limits, DSH unsupported, Claude/Pi supported, fail-open presets, digest stability.
- AC2 — `pnpm vitest run src/renderer/components/composer/variants/__tests__/AskUserQuestionUnsupported.test.tsx src/main/services/remoteAccess/__tests__/structuredQuestionFallback.test.ts`: single-select controls render identically with and without the notice; joint run of all six new suites: 21 tests pass.
- AC3 — same suites: multi-select `multiple: true` projection asserted for supported runtimes.
- AC4 — same suites: unsupported notice asserted in composer (`data-testid`) and remote projection (`tone: warning`), with plain-text submission still succeeding.
- AC5 — `pnpm vitest run src/renderer/components/composer/variants/__tests__/askUserQuestionDraftMigration.test.ts`: 3 tests pass (switch preserves, no overwrite, no-op cases); regressions `AskUserQuestionComposer.test.tsx`, `useToolApprovalComposerOverrides.test.ts`, `askUserQuestionDraftCache.test.ts`, `interactionProjection.test.ts` pass (49 tests in the focused run).
- AC6 — `pnpm docs:check`: all gates pass; `pnpm docs:affected --base HEAD` reviewed, boundary documented in the owning references.
- Regression — `pnpm typecheck:node` and `pnpm typecheck:web`: clean; `oxlint` on changed files: clean; `eslint`: one pre-existing warning in `useAgentChatRuntimeState.ts` (template literal in `t()`), untouched by this change.
- Gap — user-visible notice screenshots were not collected in this environment (requires a live signed-in agent session); UI behavior is covered by the renderer/remote jsdom suites above.
