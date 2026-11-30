# Requirements — Haunted Tabs

## R1 — Ghost list (popup)
- The popup lists all open tabs in the current browser, sorted by haunt score descending.
- Each row shows: ghost emoji + type label, title, domain, age, haunt score 0–100, one-line summary, summary source (AI / rule-based).
- Acceptance: with 12 demo tabs, the popup shows 12 rows, oldest/highest-scored first.
- Chrome-internal pages are not ghosts and are excluded from counts, digest, and scores.

## R2 — Ghost types and scoring
- Types: Wraith (unclicked >24h), Specter (duplicate URL), Poltergeist (audible), Shade (pinned >7 days).
- Score 0–100, clamped, monotonic with age (all else equal).
- Duplicate means the same page after ignoring: `#fragment`, a trailing slash, `www.`, http vs https, host case, parameter order, and tracking parameters (`utm_*`, `gclid`, `fbclid`, `msclkid`, `guccounter`, `mc_cid`, `mc_eid`, `igshid`, `_ga`). Any other query parameter still makes pages different (two searches or two videos are not duplicates). The scoring formula is unchanged.
- Acceptance: `https://ca.yahoo.com/?p=us` and `https://ca.yahoo.com/?p=us&guccounter=1` are duplicates; `https://example.test/search?q=a` and `?q=b` are not.
- Acceptance: `tests/ghosts.test.ts` passes, including the fast-check property test; an old tab scores higher than a new tab with the same other inputs.

## R3 — Actions
- Resurrect focuses the tab. Exorcise closes it and offers undo for 30s. Archive saves title+URL+summary to the Graveyard and closes the tab. Banish All Duplicates closes all Specters (with undo).
- Archive saves `{id, title, url, domain, summary, archivedAt}` (the summary shown on the card) to `chrome.storage.local` `archive` BEFORE closing the tab. Archived entries are only ever removed by an explicit user action; Resurrect from the Graveyard opens the URL in a new tab and keeps the entry, unless the same page (same `duplicateKey`) is already open: then it focuses that tab and opens nothing, so repeated clicks never create duplicate tabs.
- Each Graveyard entry has a Remove button. It asks "Remove this entry?" first, removes only that one entry, and offers a 10-second Undo that puts it back. There is no "clear all".
- Banish All Duplicates keeps one copy per `duplicateKey` (the most recently used), asks one confirmation ("Banish N duplicates?"), records one undo entry per closed tab, and a single Undo restores the whole banish group.
- Undo entries older than 30s can never be restored and are dropped.
- Acceptance: removing an archive entry needs a confirmation, deletes only that entry, and Undo within 10s restores it; each action works in the loaded extension; an archived tab appears in the Graveyard as "Archived (1)" and its tab closes; an exorcised tab, or a whole banished group, can be restored from the Graveyard undo button within 30s; Resurrect from the Graveyard opens a new tab (or focuses the already-open one) and the entry remains.

## R4 — Graveyard (side panel)
- Shows archived tabs and a séance digest: ghost count, duplicate count, oldest tab, average haunt.
- Acceptance: archiving a tab makes it appear in the Graveyard; digest numbers match the popup.

## R5 — Summaries: on-device AI + rule-based
- Provider order: Chrome built-in AI (on-device, optional, user can switch it off) first; rule-based fallback always. No cloud AI, no API key, no network. One batched on-device call per refresh, title/URL/domain only.
- AI coverage is a setting. Default: the top 20 ghosts by haunt score get AI summaries, the rest stay rule-based and labelled. Optional "summarize every tab": all tabs (up to 100) are summarised in sequential batches of 20, with already-summarised tabs skipped. If a batch fails, the remaining tabs stay rule-based.
- Rule-based summaries must add information beyond the title already shown on the card: the kind of page (from domain/URL/title patterns), a count of other tabs on the same site, and a short action hint that depends on ghost type and haunt level. They never invent page content.
- Every summary and the séance digest is labelled: `AI summary — Chrome on-device` or `Rule-based summary`.
- Acceptance: with Chrome AI unavailable or switched off, every summary is labelled rule-based, is not just the title, and there is no error and no network call; with Chrome AI available, summaries are labelled on-device; switching it off returns to rule-based with no error.

## R6 — Haunting UI
- Dark midnight palette, pumpkin + violet, ghost opacity = haunt score, flicker only on possessed (80+), intensity slider Calm/Spooky/Possessed, effects-off toggle, `prefers-reduced-motion` respected.
- Opacity fades the ghost emoji, the title and the card fill. The haunt score, meta line, summary and source label are never faded, so text keeps WCAG AA contrast at every level. Buttons are never faded. Flicker pulses the emoji and a glow only, never the text.
- The intensity slider (Calm / Spooky / Possessed) and an effects-off toggle sit in the popup header. Calm = colours only, no opacity fade, no flicker, no fog. Spooky = opacity + possessed flicker + light fog. Possessed = stronger flicker + stronger fog + emoji drift. Effects off = none of the motion or fade. Intensity changes never change data, order or actions.
- Every card has a static coloured edge bar for its haunt level (green calm, amber eerie, orange haunted, red possessed) in all three intensities; it is the only thing that distinguishes Calm from effects-off, and it is removed when effects are off.
- Fog appears only in the header / Graveyard header, behind content, with `pointer-events: none`.
- Ghost type is labelled in text. Settings state that page haunting (content script) is off.
- Acceptance: a judge can rank ghosts by urgency from visuals alone; with effects off or reduced motion, all text is fully legible and all buttons work; contrast of every text/surface pair, including the faded title at 0.55, is at least 4.5:1.

## R7 — Demo mode and web demo
- Popup and `demo/index.html` work with no key and no login, using 12 sample ghosts.
- Acceptance: `npm run eval` prints 12 scored ghosts; `demo/index.html` opens in any browser and lists them.

## R8 — Privacy and permissions
- Permissions are `tabs`, `storage`, `alarms`, `sidePanel` only. No host permissions. No page content is sent to AI by default. Content script is opt-in, disabled by default.
- Acceptance: manifest lists only those four permissions and no host permissions; no `<all_urls>`; the extension makes no network requests at all.
