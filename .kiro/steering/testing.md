# Testing — Haunted Tabs

- **Vitest** for unit tests in `tests/`. Pure functions in `src/lib/` must have tests.
- **fast-check property test:** haunt score is monotonic with age — an older tab (same other inputs) never scores lower than a newer one. Score is always clamped 0–100.
- **Acceptance tests (manual, in the checklist):** load unpacked, open 12 tabs, check the side panel lists them (icon click opens it), exorcise + undo works, archive appears in Graveyard, demo mode works with no key, effects-off toggle works, reduced-motion works.
- **Eval:** `npm run eval` (`scripts/eval.ts`, run by vite-node against the real `src/lib` code, no second copy of the formula) prints scores, summaries, the digest and checks for the 12 demo tabs. Scores must match the Ghosts tab and the web demo (`npm run check:demo`).
- **Real-browser checks (need Chrome, kept out of `npm test`):** `npm run e2e` drives the built extension in real Chrome; `npm run check:demo` opens `demo/index.html` over `file://` and compares it with eval. `npm run qa` runs everything in order.
- **Project guards** (`tests/project-guards.test.ts`): manifest source, no popup, no secrets or cloud endpoints in live code, no network calls, `src/lib` purity, no skipped tests, no file over 250 lines.
- **Do not edit a test to make it pass** unless the test contradicts `.kiro/specs/`. Fix the code.
- Run `npm test` and `npm run typecheck` before every commit and before the Dec 1 checkpoint.
