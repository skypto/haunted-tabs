# Haunted Tabs 👻
Kiroween 2026 — **Costume Contest**. A Chrome extension (Manifest V3, WXT + React 19 + TypeScript). Built with Kiro.

## The idea in one line
Neglected browser tabs come back as ghosts. The older and more forgotten a tab is, the more ghostly it becomes — fading, fog, flicker. AI summarises each ghost, groups duplicates, and suggests: **Exorcise them, resurrect them, or lay them to rest.**

The haunting is functional, not decoration: opacity, fog and flicker *are* the haunt score. A judge can read urgency at a glance.


## Install (try it on your own tabs)
1. Download **[haunted-tabs-chrome.zip](https://github.com/skypto/haunted-tabs/releases/latest/download/haunted-tabs-chrome.zip)** from the [latest release](https://github.com/skypto/haunted-tabs/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
4. Click the Haunted Tabs icon. The side panel opens on the **Ghosts** tab with your own open tabs. No login, no key.

No install needed to look around: **[web demo](https://skypto.github.io/haunted-tabs/)** (12 sample ghosts).
## What it does

Open 30 tabs, forget 25 of them. Haunted Tabs lists every open tab as a ghost, one of four types:

- **Specter** — a duplicate of another open tab
- **Poltergeist** — a tab that is playing audio
- **Shade** — a pinned tab you have not touched for more than 7 days
- **Wraith** — any other neglected tab (the default type)

Each ghost has a **haunt score 0–100** (Calm 0–29, Eerie 30–54, Haunted 55–79, Possessed 80+), a one-line summary, and an age. The older the tab, the more ghostly it looks: it fades, fogs, and flickers. That is the point — the haunting *is* the urgency signal.

Click the toolbar icon and the **side panel** opens with three tabs:

- **Ghosts** — the list, grouped by haunt level, with search, a type filter and a haunt-level filter (Possessed, Haunted, Eerie, Calm, each with a count).
- **Séance** — the daily digest: ghosts, average haunt, duplicates, the heaviest sites, the oldest tab and plain next steps.
- **Graveyard** — archived tabs.

The gear at the top right opens **Settings** (summaries, haunt effects, a quick guide to the ghost types). The panel remembers your place and has a compact mode.

Per tab you can:

- **Resurrect** — focus the tab
- **Exorcise** — close it, with **undo for 30 seconds**
- **Archive** — save title + URL + summary to the Graveyard, then close it

**Banish all duplicates** closes the extra copies of duplicated pages (one copy of each is kept) after one confirmation, and one Undo brings them all back. In the Graveyard, **Resurrect** reopens (or switches to) an archived page and **Remove** deletes an entry, with a 10-second undo.

## AI — on-device, optional

Summaries come from **Chrome built-in AI** when your Chrome supports it (on-device, free, no key, nothing leaves your computer), and from an informative **rule-based** summariser otherwise: the kind of page, how many other tabs share the site, and what to do about it. Every summary and the séance digest is labelled with its source, and the extension makes no network requests at all.

Only the tab title, URL (without query string) and domain go to the on-device model. Page content is never read.

## Run it

```bash
npm install
npm run dev          # WXT dev — opens Chrome with the extension loaded
npm run build        # production build in .output/chrome-mv3/
npm test             # Vitest + fast-check (unit, property and project-guard tests)
npm run eval         # ghost scores on the demo data, using the real scoring code
npm run build:demo   # rebuild the web demo (demo/app/)
npm run check:demo   # open the demo from file:// in headless Chrome and compare it with eval
npm run e2e          # drive the built extension in real Chrome (needs Chrome)
npm run qa           # all of the above, in order
```

### Build the extension yourself
1. `npm run build` (output in `.output/chrome-mv3/`, which git ignores) or `npm run zip` (the release zip)
2. Load `.output/chrome-mv3/` with **Load unpacked** as in the Install section.
### Web demo (no install)

Open the [hosted demo](https://skypto.github.io/haunted-tabs/), or **`demo/index.html`** in any browser (double-click; no server, no key, no network). It is the real side-panel UI running on 12 sample ghosts, so judges can try the tabs, Settings, Archive and the Séance without installing anything. It is generated from the same code as the extension: `npm run build:demo` rebuilds it, and `npm run check:demo` checks that every card and number matches `npm run eval`.

## Demo video
[Watch the 1:41 demo on YouTube](https://youtu.be/Z1hcv6EqpBM). It shows the real extension in Chrome (toolbar click, side panel, on-device AI summary, undo, Séance, Graveyard) and the web demo.
**AI-generated media, disclosed:** the narration voice and music (ElevenLabs), the opening and closing scenes, the ghost character art and the thumbnail (Runway image and video models) are AI-generated. Kiro drove the video tools from an agent session (Runway through MCP) and the video was assembled with Remotion and ffmpeg. All of that happens outside this repository and outside the extension: it is not part of the build, adds no dependency, and the extension itself still makes no network requests. No video sources, media or keys are committed.
## Tech

WXT 0.20.x · React 19 · TypeScript · Vite · plain CSS with design tokens · Vitest + fast-check · Chrome Side Panel API · Chrome built-in AI (on-device, optional) · `chrome.tabs` / `chrome.storage.local` / `chrome.alarms` — no backend server, no login, no network requests.

## Permissions — minimum only

`tabs`, `storage`, `alarms`, `sidePanel`. No host permissions, no `<all_urls>`. There is no content script: the extension reads tab titles, URLs and age only, never page content.

## Project structure

```
entrypoints/  background.ts, sidepanel/ (the whole UI, opens on icon click)
src/lib/      ghosts.ts (scoring), ai.ts + ai/ (on-device AI), summary-rules.ts (rule-based), storage.ts, demo-data.ts, group/search/undo/panel logic (pure, tested)
src/components/  the side-panel views, ghost cards and SVG ghosts, Settings
src/styles/   haunted.css (tokens, cards, fog, flicker, reduced-motion), panel.css (shell)
scripts/      eval.ts, e2e-chrome.mjs, check-demo.mjs
tests/        Vitest + fast-check
.kiro/        steering, hooks, agents, specs, MCP settings
demo/         standalone web demo (the real UI, opens from file://)
docs/         design tokens, spec outline, screenshots, Kiro log
```

## License

MIT — see `LICENSE`. Copyright (c) 2026 Kesse.
