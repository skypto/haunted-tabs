# Tasks — Haunted Tabs (in order)

## Phase 1 — Bootstrap (Nov 25) — prompt 01
- [ ] 1.1 `npm install`, `npm run dev`, Chrome opens with the extension loaded.
- [ ] 1.2 Export PNG icons from `public/icon/icon.svg` (16/32/48/128).
- [ ] 1.3 Popup renders "Haunted Tabs" header with demo ghosts when `chrome.tabs` is unavailable.

## Phase 2 — Ghost scoring (Nov 25–26) — prompt 02
- [ ] 2.1 Implement `scoreTab`, `classifyGhost`, `hauntLevelFor`, `sortGhosts` per design.md.
- [ ] 2.2 `tests/ghosts.test.ts` green, including fast-check monotonicity property.
- [ ] 2.3 `npm run eval` prints 12 demo ghosts with scores 0–100.

## Phase 3 — Popup + side panel (Nov 26–27) — prompt 03
- [ ] 3.1 Popup lists real tabs via `chrome.tabs.query`, sorted by score.
- [ ] 3.2 GhostCard, HauntMeter, GhostFilter wired up.
- [ ] 3.3 Side panel shows Graveyard + séance digest.

## Phase 4 — AI summaries (Nov 27) — prompt 04
- [ ] 4.1 AI settings: on/off switch, Chrome AI status + download, Test connection.
- [ ] 4.2 Batched on-device summaries with an informative rule-based fallback; source labelled in UI.
- [ ] 4.3 Séance digest drafted by AI when a key is set, rule-based otherwise.

## Phase 5 — Haunting UI (Nov 27–28) — prompt 05
- [ ] 5.1 Tokens, opacity mapping (emoji, title, card fill), flicker (possessed only, emoji + glow), fog (header only).
- [ ] 5.2 Intensity slider + effects-off toggle in the popup header + reduced-motion; AA contrast test.
- [ ] 5.3 Content script stays opt-in / disabled by default; Settings says page haunting is off.

## Phase 6 — Archive + undo (Nov 28) — prompt 06
- [ ] 6.1 Archive saves to `chrome.storage.local` (before closing) and closes the tab; Graveyard lists it; Resurrect opens it and keeps the entry.
- [ ] 6.2 Exorcise records undo entry; Graveyard undo restores within 30s.
- [ ] 6.2b Remove an archive entry: per-entry button, confirmation, one entry only, 10s undo.
- [ ] 6.3 Banish All Duplicates: one confirmation, keeps one copy per duplicateKey, one undo restores the group.

## Phase 7 — Demo + tests + packaging (Nov 28–Dec 1) — prompts 07–09
- [ ] 7.1 `demo/index.html` lists the 12 demo ghosts; numbers match `npm run eval`.
- [ ] 7.2 `npm test`, `npm run typecheck`, `npm run build` all green.
- [ ] 7.3 Load unpacked from `.output/chrome-mv3/`, manual acceptance per testing.md.
- [ ] 7.4 **Dec 1, 12:00 PM PT CHECKPOINT:** popup + scoring + exorcise/resurrect + demo mode working. If not, cut AI polish and ship rule-based only.

## Phase 8 — Video + Devpost (Dec 2–3)
- [ ] 8.1 Record demo video (<3 min) per `docs/demo-script.md`.
- [ ] 8.2 Fill `docs/DEVPOST_SUBMISSION.md` with real URLs, submit on Devpost.
- [ ] 8.3 Submit by Dec 4, 2:00 PM PT. No new features on Dec 4.
