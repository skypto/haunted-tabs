# Security — Haunted Tabs

- **No real secrets in the repo.** Only `changeme` in `.env.example`. Gemini key is BYOK at runtime, stored in `chrome.storage.local` only, never logged, never in code, never in the demo.
- **Minimum permissions:** `tabs`, `storage`, `alarms`, `sidePanel`. No `<all_urls>`, no `cookies`, no `history`, no `webNavigation`.
- **AI payload by default:** tab title + URL + domain only. Page content is NEVER sent unless the user turns on `pageContentOptIn` in Settings, and the UI must say so when it is on.
- **Content script is opt-in and disabled by default** (`entrypoints/content.ts` has `matches: []`). It must not read page content.
- **Archive data stays local** in `chrome.storage.local`. No analytics, no tracking, no external requests except Gemini (when a key is set) and none at all in demo mode.
- **Undo, not delete:** exorcising a tab keeps its URL in the undo stack for 30 seconds.
