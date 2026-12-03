# Requirements — Haunted Tabs

## R1 — Ghost list (side panel)
- Clicking the extension icon opens the side panel (no popup). The panel has three tabs, in this order: **Ghosts · Séance · Graveyard**, and opens on Ghosts (the level "Haunted 55–79" keeps its name; only the tab was renamed to avoid the clash). A gear button at the top right opens Settings.
- The Ghosts tab lists all open tabs in the current browser, sorted by haunt score descending, and stays live while the panel is open (tabs opening, closing and changing update the list).
- Each card shows: ghost icon, title (up to two lines, full title and URL on hover), type label in text, domain, age, haunt score 0–100 with its level word, one-line summary, summary source (AI / rule-based), and the actions Resurrect, Exorcise, Archive.
- The list is grouped by haunt level (Possessed 80+, Haunted 55–79, Eerie 30–54, Calm 0–29) with a count per group; groups are collapsible and the Calm group starts collapsed when it has more than 8 cards and other groups exist (if every tab is calm the list stays open). Grouping never changes the order: the on-screen order equals the flat score-sorted order.
- The panel remembers your place: the last tab, which score-band groups you opened or collapsed, and the type filter come back when you reopen it (not the search text, the haunt-level filter or Settings). `?tab=` in the page URL overrides the remembered tab for demos and tests. Nothing here changes data, order or actions.
- Settings has a Display section with **Comfortable** (default) and **Compact**. Compact tightens the cards (one-line title and summary, smaller icon, smaller badge) but never hides the type label, the score and its level word, the source label or any of the three actions. The choice is remembered.
- A search box filters by title, domain or summary and combines with the type filter. A second row, **Haunt**, filters by haunt level (All, Possessed, Haunted, Eerie, Calm) with a count on each chip; it combines with the type filter and the search. Like the search text it is not remembered, so the list never opens already narrowed by a forgotten filter, and the saved panel state is unchanged. It only decides which ghosts are shown: scores, order, groups and actions do not change, and "Banish all duplicates" still works on all open tabs. Both filter rows and the Banish button stay pinned while scrolling.
- The two classifications are labelled: the chips are **Type** (what kind of ghost: Wraith, Specter, Poltergeist, Shade) and the groups are **score bands** (how urgent: Possessed, Haunted, Eerie, Calm, each showing its score range).
- "Banish all duplicates (N)" is always visible. It is disabled, with a muted dashed style and a hint, when N is 0, so the user can always see that the feature exists.
- Acceptance: with 12 demo tabs, the Ghosts tab shows 12 cards, highest-scored first.
- Chrome-internal pages are not ghosts and are excluded from counts, digest, and scores.

## R2 — Ghost types and scoring
- Types, in precedence order: Specter (duplicate page), Poltergeist (audible), Shade (pinned for more than 7 days), Wraith (every other neglected tab: the default type). Scoring is unchanged.
- Score 0–100, clamped, monotonic with age (all else equal).
- Duplicate means the same page after ignoring: `#fragment`, a trailing slash, `www.`, http vs https, host case, parameter order, and tracking parameters (`utm_*`, `gclid`, `fbclid`, `msclkid`, `guccounter`, `mc_cid`, `mc_eid`, `igshid`, `_ga`). Any other query parameter still makes pages different (two searches or two videos are not duplicates). The scoring formula is unchanged.
- Acceptance: `https://ca.yahoo.com/?p=us` and `https://ca.yahoo.com/?p=us&guccounter=1` are duplicates; `https://example.test/search?q=a` and `?q=b` are not.
- Acceptance: `tests/ghosts.test.ts` passes, including the fast-check property test; an old tab scores higher than a new tab with the same other inputs.

## R3 — Actions
- Resurrect focuses the tab. Exorcise closes it and offers undo for 30s in a toast at the bottom of the panel, visible on every tab. Archive saves title+URL+summary to the Graveyard and closes the tab. Banish All Duplicates closes all Specters (with undo).
- Archive saves `{id, title, url, domain, summary, archivedAt}` (the summary shown on the card) to `chrome.storage.local` `archive` BEFORE closing the tab. Archived entries are only ever removed by an explicit user action; Resurrect from the Graveyard opens the URL in a new tab and keeps the entry, unless the same page (same `duplicateKey`) is already open: then it focuses that tab and opens nothing, so repeated clicks never create duplicate tabs.
- Each Graveyard entry has a Remove button. It asks "Remove this entry?" first, removes only that one entry, and offers a 10-second Undo that puts it back. There is no "clear all".
- Banish All Duplicates keeps one copy per `duplicateKey` (the most recently used), asks one confirmation ("Banish N duplicates?"), records one undo entry per closed tab, and a single Undo restores the whole banish group.
- Undo entries older than 30s can never be restored and are dropped.
- Acceptance: removing an archive entry needs a confirmation, deletes only that entry, and Undo within 10s restores it; each action works in the loaded extension; an archived tab appears in the Graveyard as "Archived (1)" and its tab closes; an exorcised tab, or a whole banished group, can be restored from the Graveyard undo button within 30s; Resurrect from the Graveyard opens a new tab (or focuses the already-open one) and the entry remains.

## R4 — Séance and Graveyard (side panel tabs)
- **Séance** is laid out as readable sections, not one compressed block: At a glance (stat tiles), By type, By urgency (score bands), Heaviest sites (up to five sites, each with its tab count and average haunt as a bar coloured by the site's most haunted tab; sorted by average, then count, then name), The reading (the AI-drafted or rule-based digest text in comfortable type, with its source label), Oldest ghost (title, site, age, score, with Resurrect) and Suggested next steps (derived from the same counts). All numbers come from the same data as the Ghosts tab; the sites view only reads the domains and scores already shown on the cards and adds no new data. `npm run eval` prints the same sites, and `npm run check:demo` checks the demo against them.
- The digest text is stable: it changes only when its facts change, and never flips between AI and rule-based while the tab list refreshes in the background.
- **Graveyard** shows archived tabs (Resurrect / Remove) and is labelled with its count. Every tab has a designed empty state.
- Acceptance: archiving a tab makes it appear in the Graveyard as "Archived (1)"; the Séance numbers match the Ghosts tab.

## R5 — Summaries: on-device AI + rule-based
- Provider order: Chrome built-in AI (on-device, optional, user can switch it off) first; rule-based fallback always. No cloud AI, no API key, no network. One batched on-device call per refresh, title/URL/domain only.
- AI coverage is a setting. Default: the top 20 ghosts by haunt score get AI summaries, the rest stay rule-based and labelled. Optional "summarize every tab": all tabs (up to 100) are summarised in sequential batches of 20, with already-summarised tabs skipped. If a batch fails, the remaining tabs stay rule-based.
- Rule-based summaries must add information beyond the title already shown on the card: the kind of page (from domain/URL/title patterns), a count of other tabs on the same site, and a short action hint that depends on ghost type and haunt level. They never invent page content.
- Every summary and the séance digest is labelled: `AI summary — Chrome on-device` or `Rule-based summary`.
- Acceptance: with Chrome AI unavailable or switched off, every summary is labelled rule-based, is not just the title, and there is no error and no network call; with Chrome AI available, summaries are labelled on-device; switching it off returns to rule-based with no error.

## R6 — Haunting UI
- Dark midnight palette, pumpkin + violet, ghost opacity = haunt score, flicker only on possessed (80+), intensity slider Calm/Spooky/Possessed, effects-off toggle, `prefers-reduced-motion` respected.
- Opacity fades the ghost emoji, the title and the card fill. The haunt score, meta line, summary and source label are never faded, so text keeps WCAG AA contrast at every level. Buttons are never faded. Flicker pulses the emoji and a glow only, never the text.
- Settings (gear, top right) contains, in this order: Summaries (Local AI vs rule-based, coverage, status, Download, Test connection, the method notice), Haunt effects (the intensity slider Calm / Spooky / Possessed and the effects-off toggle), Display (Comfortable / Compact), a quick guide to the four ghost types and the haunt levels, and an About note: "Reads tab titles, URLs and age only. Never page content." Calm = colours only, no opacity fade, no flicker, no fog. Spooky = opacity + possessed flicker + light fog. Possessed (the default for a fresh install; saved choices are kept) = stronger flicker + stronger fog + emoji drift. Effects off = none of the motion or fade. Intensity changes never change data, order or actions.
- Every card has a static coloured edge bar for its haunt level (green calm, amber eerie, orange haunted, red possessed) in all three intensities; it is the only thing that distinguishes Calm from effects-off, and it is removed when effects are off.
- Fog appears only in the header / Graveyard header, behind content, with `pointer-events: none`.
- The Quick guide has a "Show me the levels" button, closed by default and not remembered. It shows four fixed sample cards (scores 18, 35, 65, 90, one per haunt level) built from the real GhostCard, labelled "Sample", with no action buttons. It reads no tabs, writes no storage and is never counted.
- The two action buttons in Settings → Summaries (Download model, Test connection) use a filled orange style: orange fill, dark text (at least 4.5:1 contrast), bold, and a soft glow made with `box-shadow` only (never opacity or a filter). When busy or disabled they switch to the muted dashed style. Colour and border change, never opacity.
- Ghost type is labelled in text. Settings has a one-line About privacy note (tab titles, URLs and age only; never page content).
- Each ghost is an inline SVG composed from parts: a type accessory (Wraith wisp, Specter twin outline, Poltergeist jolt, Shade pin) and a face by haunt level. The SVG is decorative; the type stays written as text. It takes the same fade, flicker and drift as before.
- Acceptance: a judge can rank ghosts by urgency from visuals alone; with effects off or reduced motion, all text is fully legible and all buttons work; contrast of every text/surface pair, including the faded title at 0.55, is at least 4.5:1.

## R7 — Demo mode and web demo
- The side panel page (`sidepanel.html`) works with no key and no login, using 12 sample ghosts when `chrome.tabs` is unavailable. `sidepanel.html?tab=ghosts&intensity=possessed&effects=off` presets the view for demos and tests.
- `demo/index.html` is the **real side-panel UI**, built from the same code as a classic script (`demo/app/demo.js`, `demo/app/demo.css`, regenerated by `npm run build:demo`), so it opens by double-click from `file://` in any browser. It needs no key, no server, no login and makes no network request. In demo mode the actions that cannot act on a real tab say so in a notice; Archive works inside the page.
- Install for visitors: the built extension is a zip attached to a GitHub Release (`haunted-tabs-chrome.zip`, made by `npm run zip`), not a folder in git. The README starts with an Install section (download the zip, unzip it, `chrome://extensions` → Developer mode → Load unpacked) and the demo banner links to the latest release.
- Acceptance: `npm run eval` prints 12 scored ghosts; `demo/index.html` opened from `file://` lists the same 12 ghosts with the same scores, types and ages, and the same Séance numbers (`npm run check:demo` compares them and fails on any difference).

## R8 — Privacy and permissions
- Permissions are `tabs`, `storage`, `alarms`, `sidePanel` only. No host permissions. No page content is sent to AI by default. There is no content script and no page haunting.
- Acceptance: manifest lists only those four permissions and no host permissions; no `<all_urls>`; the extension makes no network requests at all.
