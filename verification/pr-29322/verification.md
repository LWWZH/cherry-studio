# Verification — clipped scheduled-task run details (#28528)

## Revisions and setup

- Baseline: `main` @ `ccf4f888ffb0002796e7bc89509983b947f02fb7` (merge base; PR #28570's tooltip present, height-only measurement).
- Candidate: `344ac914f34214f410dc79b436943f42f16049fe` on branch `fix/28528`.
- Environment: Windows, Node/Vitest renderer project (jsdom) with the real `@cherrystudio/ui` Tooltip primitive; layout metrics (`scrollHeight`/`clientHeight`/`scrollWidth`/`clientWidth`) mocked per-test on `Element.prototype`, keyed to the exact detail text — the same technique as the pre-existing clipped-summary tests in this file.
- Fixtures: (1) failed run, `result: null`, `sessionId: null` (retention-cleaned), 360px-tall error ending in "Final cause: dependency database is locked."; (2) completed silent run whose result is a single 300-char identifier with no spaces (height 20/20, width 674/1323).

## Replay

```bash
pnpm vitest run --project renderer src/renderer/pages/agents/components/__tests__/ScheduledTaskRuns.test.tsx
pnpm typecheck:web
pnpm exec oxlint --deny-warnings <changed files>
pnpm exec oxfmt --check <changed files>
git diff --check
pnpm change:scope --base upstream/main
pnpm docs:affected --base upstream/main
```

RED check for the width case: with the measurement reverted to height-only, `reveals a horizontally clipped single-line identifier on hover and focus` fails (`findByRole('tooltip')` times out — no tooltip is ever enabled). With the both-axis measurement restored it passes.

## Results

- Targeted renderer suite: **14/14 passed**, including:
  - pre-existing clipped silent/relayed summary hover+focus tests (unchanged behavior);
  - new cleaned-up failed-run error test: short error shows no tooltip (asserted after a 100ms wait so a timer-driven open would have mounted), long error tooltip text equals the full saved error on Tab-focus and on hover, clicking the row calls neither `onViewConversation` nor `onViewProcess`, and `item.error` is unmutated;
  - new width-only clipping test: focus opens the tooltip with the full identifier and `wrap-anywhere` + `overflow-y-auto` on the content wrapper; after tabbing away and waiting for unmount, hover reopens it with the full text.
- `pnpm typecheck:web`: pass. Targeted `oxlint --deny-warnings`: pass. `oxfmt --check`: pass. `git diff --check`: clean.
- `pnpm change:scope --base upstream/main`: exactly 2 files (`ScheduledTaskRuns.tsx` + its test); no schema/API/i18n/main-process changes.
- `pnpm docs:affected --base upstream/main`: scheduled-tasks reference listed as candidate; no doc update required (extends the existing tooltip contract).

## Coverage and gaps

- Proves (jsdom + real Radix Tooltip): cleaned-up long errors and width-only clipped details are fully readable on hover and keyboard focus; stored item text is unmutated; fitting details get no tooltip.
- Not verified: live Electron/CDP hover and keyboard scrolling of the tooltip at real layout metrics, touch input, and screen-reader paths. The load-bearing browser assumption (`scrollWidth` on the `-webkit-line-clamp-2` span reflects the unwrapped line width) is supported by QA measurements on this exact element in #28835 (674px client / 1323px scroll), but a CDP spot-check on the candidate head is still recommended before marking ready.
- Known separate residual untouched: #28837 (focus lost when widening the viewport uncollapses a detail).
