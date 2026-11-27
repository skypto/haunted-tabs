# Requirements — Haunted Tabs

## R1 — Ghost list (popup)
- The popup lists all open tabs in the current browser, sorted by haunt score descending.
- Each row shows: ghost emoji + type label, title, domain, age, haunt score 0–100, one-line summary, summary source (AI / rule-based).
- Acceptance: with 12 demo tabs, the popup shows 12 rows, oldest/highest-scored first.
- Chrome-internal pages are not ghosts and are excluded from counts, digest, and scores.

## R2 — Ghost types and scoring
- Types: Wraith (unclicked >24h), Specter (duplicate URL), Poltergeist (audible), Shade (pinned >7 days).
- Score 0–100, clamped, monotonic with age (all else equal).
- Acceptance: `tests/ghosts.test.ts` passes, including the fast-check property test; an old tab scores higher than a new tab with the same other inputs.

## R3 — Actions
- Resurrect focuses the tab. Exorcise closes it and offers undo for 30s. Archive saves title+URL+summary to the Graveyard and closes the tab. Banish All Duplicates closes all Specters (with undo).
- Acceptance: each action works in the loaded extension; exorcised tab can be restored from the Graveyard undo button within 30s.

## R4 — Graveyard (side panel)
- Shows archived tabs and a séance digest: ghost count, duplicate count, oldest tab, average haunt.
- Acceptance: archiving a tab makes it appear in the Graveyard; digest numbers match the popup.

## R5 — AI summaries (BYOK)
- With a Gemini key, summaries come from Gemini (batched, title/URL/domain only). Without a key, rule-based summaries are used and labelled.
- Acceptance: demo mode (no key) shows all summaries labelled rule-based; with a key, summaries are labelled AI; removing the key returns to rule-based with no error.

## R6 — Haunting UI
- Dark midnight palette, pumpkin + violet, ghost opacity = haunt score, flicker only on possessed (80+), intensity slider Calm/Spooky/Possessed, effects-off toggle, `prefers-reduced-motion` respected.
- Acceptance: a judge can rank ghosts by urgency from visuals alone; with effects off or reduced motion, all text is fully legible and all buttons work.

## R7 — Demo mode and web demo
- Popup and `demo/index.html` work with no key and no login, using 12 sample ghosts.
- Acceptance: `npm run eval` prints 12 scored ghosts; `demo/index.html` opens in any browser and lists them.

## R8 — Privacy and permissions
- Permissions are `tabs`, `storage`, `alarms`, `sidePanel` only. No page content is sent to AI by default. Content script is opt-in, disabled by default.
- Acceptance: manifest lists only those four permissions; no `<all_urls>`; no network call in demo mode.
