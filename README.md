# Haunted Tabs 👻

**Neglected tabs come back as ghosts. Exorcise them, resurrect them, or lay them to rest.**

Kiroween 2026 — **Costume Contest**. A Chrome extension (Manifest V3, WXT + React 19 + TypeScript + Tailwind v4). Built with Kiro.

## What it does
Open 30 tabs, forget 25 of them. Haunted Tabs lists every open tab as a ghost:

- **Wraith** — unclicked for >24 hours
- **Specter** — a duplicate of another open tab
- **Poltergeist** — noisy / auto-playing / heavy
- **Shade** — pinned but forgotten for >7 days

Each ghost has a **haunt score 0–100**, a one-line summary, and an age. The older the tab, the more ghostly it looks: it fades, fogs, and flickers. That is the point — the haunting *is* the urgency signal.

Per tab you can:
- **Resurrect** — focus the tab
- **Exorcise** — close it, with **undo for 30 seconds**
- **Archive** — save title + URL + summary to the Graveyard, then close it

**Banish All Duplicates** closes every Specter in one click (with undo).

The **Graveyard** (side panel) holds archived tabs and a **séance digest**: "You have 14 ghosts, 3 duplicates, oldest is X from 9 days ago."

## AI — on-device, optional
Summaries come from **Chrome built-in AI** when your Chrome supports it (on-device, free, no key, nothing leaves your computer), and from an informative **rule-based** summariser otherwise: the kind of page, how many other tabs share the site, and what to do about it. Every summary and the séance digest is labelled with its source, and the extension makes no network requests at all.

Only the tab title, URL (without query string) and domain go to the on-device model. Page content is never read.

## Run it
```bash
npm install
npm run dev        # WXT dev — opens Chrome with the extension loaded
npm run build      # production build in .output/chrome-mv3/
npm test           # Vitest + fast-check
npm run eval       # ghost scores on the demo data
```

### Load unpacked (for judges)
1. `npm run build`
2. Open `chrome://extensions`, turn on **Developer mode**
3. **Load unpacked** → select `.output/chrome-mv3/`
4. Click the Haunted Tabs icon. The side panel opens on the **Ghosts** tab with your own open tabs. No login, no key needed.

### Web demo (no install)
Open **`demo/index.html`** in any browser (double-click; no server, no key, no network). It is the real side-panel UI running on 12 sample ghosts, so judges can try the tabs, Settings, Archive and the Séance without installing anything. It is generated from the same code as the extension: `npm run build:demo` rebuilds it, and `npm run check:demo` checks that every card and number matches `npm run eval`.

## Tech
WXT 0.20.x · React 19 · TypeScript · Tailwind CSS v4 · Vite · Vitest + fast-check · Chrome built-in AI (on-device, optional) · `chrome.tabs` / `chrome.storage.local` / `chrome.alarms` — no backend server, no login.

## Permissions — minimum only
`tabs`, `storage`, `alarms`, `sidePanel`. No `<all_urls>` host permission. The content script (optional page-haunting overlay) is off by default and opt-in only.

## Project structure
```
entrypoints/  background.ts, sidepanel/ (the whole UI, opens on icon click), content.ts (opt-in)
src/lib/      ghosts.ts (scoring), ai.ts + ai/ (on-device AI), summary-rules.ts (rule-based), storage.ts, demo-data.ts
src/components/  GhostCard, HauntMeter, GhostFilter
src/styles/   haunted.css (tokens, fog, flicker, reduced-motion)
.kiro/        steering, hooks, agents, specs, MCP settings
kiro-prompts/ paste-ready Kiro prompts, in build order
demo/         standalone web demo — no extension needed
docs/         submission checklist, Devpost copy, demo script, Kiro log
```

## License
MIT — see `LICENSE`. Copyright (c) 2026 Kesse.
