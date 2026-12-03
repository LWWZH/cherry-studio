# Agent Note: 跨 Agent 运行时的结构化提问一致性

Status: implemented

[English](2026-12-03-structured-questions-across-runtimes.md) | 中文

## Problem

[Issue #20215](https://github.com/CherryHQ/cherry-studio/issues/20215)：用户安装的技能会提出结构化的多选问题，以引导长时间的 Agent 工作流。同一个工作流在 Claude Agent 下渲染为交互式问题（通过其 `AskUserQuestion` 工具），而在 DeepSeek Harness（DSH）下退化为纯文本选项。用户无法判断是技能配置错误，还是所选运行时缺少该交互能力。

## Decision

各运行时现在声明结构化提问支持情况，产品在现有渲染器之上提供一致体验：

- `src/shared/ai/structuredQuestionCapability.ts` 拥有该契约（1–4 个问题，每个 2–4 个选项）、`supportsStructuredQuestions({ agentType, presetId })`、渲染器安全的提问摘要，以及 A2UI 边界：仅 schema 校验的 `AskUserQuestion`，不执行远端标记，不从非结构化文本合成控件。`deepseek-harness` preset 是已知不支持的运行时；未知 preset 默认视为支持。
- `AgentRuntimeCapabilities.structuredQuestions` 在 `claude-code`、`pi`、`pi-durable` 与 `local` 上均为 true；DSH 拒绝名单对 `local` 按 preset 细化。
- 声明支持的运行时复用 `AskUserQuestionComposer` 与 `projectInteractionForm` 渲染标准化的单选 / 多选控件（含 elicitation 与 `native-request` 访谈动作）。
- 不支持的运行时在纯文本降级之前展示明确的能力说明：编辑器内为 `agent.askUserQuestion.unsupportedNotice`，远端投影为 `remote.interaction.questionUnsupported` 警告提示。提交仍可走纯文本路径。
- 未提交的答案可跨运行时切换与重试迁移：相同问题摘要以新 approval id 重新出现且目标尚无答案时复制草稿；答案仍只针对新 approval id 提交一次。
- 该边界记录在 `docs/dev/references/ai/local-agent-runtime.md` 与 `docs/dev/references/ai/adding-a-runtime.md`。

相关归属不变：`AskUserQuestion` 校验仍在 `packages/agent-behavior`；各运行时描述仍在 `agentRuntimeCapabilities.ts`；经由父会话路由的委派问题仍归本地委派决策覆盖。

## Alternatives considered

- 为每个 CLI 维护完整的能力矩阵：准确但容易漂移；带默认支持的拒绝名单已覆盖已知 DSH 缺口。
- 把 DSH 纯文本选项解析成合成控件：已否决，可能捏造选项并掩盖真实限制。
- 为不支持的运行时另建降级编辑器：已否决，与现有纯文本路径重复。

## Consequences

- DSH 用户能看到技能步骤为何没有选项控件，可用纯文本回答，或切换运行时而不丢失待回答的问题。
- 新 CLI preset 默认视为支持，直到有证据表明否则；发现新缺口时只需增加拒绝名单条目。
- 草稿迁移按问题摘要尽力而为，绝不覆盖已有答案。

## Verification

- AC1 — `pnpm vitest run src/shared/ai/__tests__/structuredQuestionCapability.test.ts src/shared/ai/__tests__/structuredQuestionRuntimeCapability.test.ts`：7 项测试通过，覆盖上下限、DSH 不支持、Claude/Pi 支持、未知 preset 默认支持、摘要稳定性。
- AC2 — `pnpm vitest run src/renderer/components/composer/variants/__tests__/AskUserQuestionUnsupported.test.tsx src/main/services/remoteAccess/__tests__/structuredQuestionFallback.test.ts`：单选控件在有无提示时渲染一致；六个新测试套件联合运行：21 项通过。
- AC3 — 同上：断言支持的运行时多选投影 `multiple: true`。
- AC4 — 同上：断言编辑器（`data-testid`）与远端投影（`tone: warning`）均出现不支持提示，且纯文本提交仍成功。
- AC5 — `pnpm vitest run src/renderer/components/composer/variants/__tests__/askUserQuestionDraftMigration.test.ts`：3 项通过（切换保留、不覆盖、有无情况）；回归套件 `AskUserQuestionComposer.test.tsx`、`useToolApprovalComposerOverrides.test.ts`、`askUserQuestionDraftCache.test.ts`、`interactionProjection.test.ts` 通过（聚焦运行 49 项）。
- AC6 — `pnpm docs:check`：全部通过；`pnpm docs:affected --base HEAD` 已逐项检查，边界已记入归属文档。
- Regression — `pnpm typecheck:node` 与 `pnpm typecheck:web`：干净；变更文件 `oxlint`：干净；`eslint`：`useAgentChatRuntimeState.ts` 中一处既有警告（`t()` 模板字面量），与本次变更无关。
- Gap — 本环境未采集用户可见提示的截图（需要已登录的实时智能体会话）；UI 行为由上述 renderer/remote jsdom 套件覆盖。
