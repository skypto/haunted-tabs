# KIRO_LOG — Haunted Tabs

Log every Kiro session here. This log is evidence for the Devpost "how you used Kiro" write-up. Be factual: date, what was built, which Kiro features were used, one concrete example where Kiro changed the outcome.

## 2026-11-25 — Pack built (before any Kiro build session)
- **What:** This pack was assembled as a starter (specs, steering, hooks, agents, prompts, demo data, starter code) so Kiro has a complete, consistent starting point.
- **Kiro features used:** None yet — no Kiro IDE/CLI/Web/Crew session has run on Haunted Tabs. The `.kiro/` files in this pack are the *plan* for Kiro to follow, not evidence of use.
- **Note:** Do not claim Kiro built this pack. The honest story starts with prompt 01.

## 2026-11-25 — Pre-build verification: Prompt 01 gate tested, 2 starter bugs fixed (done outside Kiro)
- **What:** Before any Kiro session, the delivered starter was run end-to-end in a clean copy: `npm install` (412 packages, OK), `npm run typecheck`, `npm run build`, `npm test`, `npm run eval`. Two defects blocked Prompt 01's acceptance proof: (1) `entrypoints/background.ts` had no `export default defineBackground(...)`, so `wxt build` failed with "Default export not found"; (2) `entrypoints/background.ts` and `entrypoints/content.ts` relied on WXT auto-imports for `defineBackground` / `defineContentScript`, so `tsc --noEmit` failed (TS2304). Fixed with explicit imports from `wxt/utils/define-background` and `wxt/utils/define-content-script` and by wrapping the background body in `defineBackground(() => {...})`. After the fix: typecheck clean, build succeeds (216 KB `.output/chrome-mv3/`), 7/7 Vitest tests pass, eval runs (12 demo ghosts, avg haunt 64). Still open for Prompt 01 on the Mac: export the PNG icons from `public/icon/icon.svg` (manifest references icon16/32/48/128.png, only the SVG ships) and run `npm run dev` / load unpacked in Chrome.
- **Kiro features used:** None yet — this was verification of the starter before Kiro work begins.
- **Concrete example:** Catching the missing `defineBackground` here saves a failed first Kiro session: Prompt 01's acceptance proof (`npm run dev` + popup + typecheck) could not have passed from the pack as first delivered.

<!-- Add entries below, newest first, in this format: -->
<!-- ## YYYY-MM-DD — <short title>
- **What:** ...
- **Kiro features used:** spec / steering / hooks / MCP (context7, playwright) / Crew agents / PBT / Kiro powers / IDE / CLI
- **Concrete example:** ...
-->
