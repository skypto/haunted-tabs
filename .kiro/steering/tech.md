# Tech — Haunted Tabs

- **Stack:** WXT 0.20.x, React 19 + TypeScript, Tailwind CSS v4, Vite, Vitest + fast-check.
- **Extension:** Chrome Manifest V3. Permissions: `tabs`, `storage`, `alarms`, `sidePanel` only.
- **AI:** Gemini 2.5 Flash, BYOK at runtime (key in `chrome.storage.local`, set in Settings). Fallback: rule-based summaries, always labelled.
- **No backend.** `chrome.tabs`, `chrome.storage.local`, `chrome.alarms`. Web demo is a static page (`demo/index.html`).
- **Versions are pinned in `package.json`.** Do not upgrade mid-build without a reason and a test run.
- **Commands:** `npm run dev` (WXT dev), `npm run build` (`.output/chrome-mv3/`), `npm test`, `npm run eval`, `npm run typecheck`.
- **Pure logic lives in `src/lib/`** with no `chrome.*` calls, so Vitest can test it without a browser.
