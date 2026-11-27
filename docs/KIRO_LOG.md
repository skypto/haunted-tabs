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
## 2026-11-27 — Prompt 01: scaffold runs, popup verified with demo ghosts
- **What:** Read the spec (requirements, design) and tech steering. `npm install` (463 packages), `npm run dev` started the WXT dev server and built `.output/chrome-mv3-dev/`. `npm run build`, `npm run typecheck` and `npm test` (7/7) pass. PNG icons (16/32/48/128) were already present and valid. Rendered `popup.html` from the production build in headless Chrome: header "Haunted Tabs", HauntMeter (avg 64/100), GhostFilter, 12 demo ghosts. Fixed a design-rule violation in `src/styles/haunted.css`: ghost opacity and flicker were applied to the whole card, which dimmed the action buttons. They now apply only to the emoji and text.
- **Kiro features used:** IDE agent session (reading spec and steering). No hooks fired, no MCP, no Crew agents, no PBT run beyond the existing test file.
- **Concrete example:** The design-theme steering rule ("Ghost opacity never applies to buttons") exposed the card-level opacity bug in the screenshot.
## 2026-11-27 — Prompt 01 fix: Chrome rejected the manifest on load
- **What:** Loading `.output/chrome-mv3/` unpacked in normal Chrome failed with "Invalid value for 'content_scripts[0].matches'. There must be at least one match specified." Headless rendering of `popup.html` had not exercised manifest validation. Fix: `registration: 'runtime'` in `entrypoints/content.ts` (manifest now has `content_scripts: []`, `matches: []` kept in source), and removed the empty-`matches` `web_accessible_resources` entry from `wxt.config.ts` (unused, and likely to be rejected next).
- **Kiro features used:** IDE agent session only. No hooks, MCP or Crew agents.
- **Concrete example:** The user's real-Chrome test caught what the headless check could not.
## 2026-11-27 — Prompt 01 fix: "Open the Graveyard" button
- **What:** The popup button called `chrome.sidePanel.open({ windowId: -1 })`, which failed with "No window with id: -1". `entrypoints/popup/App.tsx` now gets the window via `chrome.windows.getCurrent()` and passes its id (errors are caught and logged with `console.warn`). Verified by the user in normal Chrome after reloading the extension: the side panel opens and shows the placeholder Graveyard. An earlier "no sidebar" report came from a stale error entry on `chrome://extensions` and an unreloaded extension, not from the new code. `npm run typecheck` and `npm test` (7/7) pass. The Graveyard digest is still demo placeholder text (Prompt 03).
- **Kiro features used:** IDE agent session only. No hooks, MCP or Crew agents.
- **Concrete example:** Checking the built chunk for `windowId:-1` showed the new code was in the build, which pointed to a stale error rather than a failed fix.
## 2026-11-27 — Prompt 02: ghost scoring verified against the spec
- **What:** Audited `src/lib/ghosts.ts` against design.md. Formula, bonuses, clamp, type precedence and haunt levels already matched. Fixes: `classifyGhost` read `Date.now()` instead of the `now` passed to `scoreTab` (now takes an optional `now`); corrected the `sortGhosts` comment; `scripts/eval.mjs` was missing the untitled +5 rule; the popup did not sort ghosts (now uses `sortGhosts`). Tests grew from 7 to 15: spec ramp values, each bonus/penalty, type precedence, level boundaries, sortGhosts, domainOf, and two fast-check properties (clamped 0–100; monotonic with age across pinned/audible/title/duplicate). No existing test was edited. Eval and the real `scoreTab` produce identical scores for the 12 demo tabs (checked with a throwaway test, deleted).
- **Kiro features used:** IDE agent session, PBT (fast-check). No hooks, MCP or Crew agents.
- **Concrete example:** The existing monotonic property only covered non-pinned, silent, duplicate-free tabs; the extended one covers the +12 pinned jump at 7 days.
## 2026-11-27 — Prompt 03: real tabs in popup and side panel, background rescore
- **What:** New `src/chrome/loadGhosts.ts` (thin chrome adapter; `src/lib` stays chrome-free) is the single source for popup, side panel and background, so the digest uses the same scoring as the popup. Popup: loading state, demo banner only in fallback, empty state, "Banish all duplicates" now keeps one copy per URL (it previously closed every copy of a duplicated page). Side panel: digest from real tabs (was hard-wired to demo data), refreshes on `chrome.storage.onChanged`. Background: debounced rescore on tab created/updated/removed plus the 15-minute alarm; `onInstalled` no longer overwrites existing settings. No new permissions, no page content read, no Gemini. Typecheck, 15/15 tests and build pass; popup and side panel rendered in headless Chrome in demo fallback. Real-tab behaviour awaits the user's Chrome test.
- **Kiro features used:** IDE agent session only. No hooks, MCP or Crew agents.
- **Concrete example:** Reading the existing side panel showed it scored `DEMO_TABS` always, which would have broken R4's "digest matches popup" acceptance.
## 2026-11-27 — Exclude Chrome-internal pages from ghosts
- **What:** Spec first: added one line to R1 in `.kiro/specs/haunted-tabs/requirements.md` (Chrome-internal pages are not ghosts and are excluded from counts, digest, and scores). Then `src/chrome/loadGhosts.ts` gained `isGhostCandidate` / `toRawTabs`, skipping empty URLs and `chrome://`, `chrome-extension://`, `about:`, `edge://`, `brave://`. Popup, side panel and background all go through it, so counts, digest and `ghostScores` stay consistent. Also fixed the digest advice line to mention duplicates only when there are some. Typecheck, 15/15 tests and build pass; real-Chrome check pending.
- **Kiro features used:** IDE agent session, spec-first edit. No hooks, MCP or Crew agents.
- **Concrete example:** Putting the filter in the one shared loader means the background and the UI cannot disagree.
