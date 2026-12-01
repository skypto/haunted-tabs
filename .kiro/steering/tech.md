# Tech — Haunted Tabs

- **Stack:** WXT 0.20.x, React 19 + TypeScript, plain CSS with design tokens (Tailwind is installed but unused), Vite, Vitest + fast-check.
- **Extension:** Chrome Manifest V3. Permissions: `tabs`, `storage`, `alarms`, `sidePanel` only.
- **AI:** Chrome built-in AI (Prompt API, on-device, optional) first; informative rule-based summaries as the fallback. No cloud AI, no keys, no network. Every summary is labelled with its source.
- **No backend.** `chrome.tabs`, `chrome.storage.local`, `chrome.alarms`. Web demo is a static page (`demo/index.html`).
- **Versions are pinned in `package.json`.** Do not upgrade mid-build without a reason and a test run.
- **More commands:** `npm run build:demo` (rebuild the web demo), `npm run check:demo`, `npm run e2e`, `npm run qa` (all of it).
- **Commands:** `npm run dev` (WXT dev), `npm run build` (`.output/chrome-mv3/`), `npm test`, `npm run eval`, `npm run typecheck`.
- **Pure logic lives in `src/lib/`** with no `chrome.*` calls, so Vitest can test it without a browser.
