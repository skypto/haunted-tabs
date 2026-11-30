# Testing — Haunted Tabs

- **Vitest** for unit tests in `tests/`. Pure functions in `src/lib/` must have tests.
- **fast-check property test:** haunt score is monotonic with age — an older tab (same other inputs) never scores lower than a newer one. Score is always clamped 0–100.
- **Acceptance tests (manual, in the checklist):** load unpacked, open 12 tabs, check the side panel lists them (icon click opens it), exorcise + undo works, archive appears in Graveyard, demo mode works with no key, effects-off toggle works, reduced-motion works.
- **Eval:** `npm run eval` (`scripts/eval.mjs`) prints ghost scores for the 12 demo tabs. Scores must match the Haunted tab.
- **Do not edit a test to make it pass** unless the test contradicts `.kiro/specs/`. Fix the code.
- Run `npm test` and `npm run typecheck` before every commit and before the Dec 1 checkpoint.
