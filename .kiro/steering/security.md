# Security — Haunted Tabs

- **No real secrets in the repo.** Only `changeme` in `.env.example`. There are no API keys anywhere: AI is on-device only.
- **Minimum permissions:** `tabs`, `storage`, `alarms`, `sidePanel`. No host permissions, no `<all_urls>`, no `cookies`, no `history`, no `webNavigation`.
- **AI payload:** tab title + URL (no query string) + domain only, to the on-device model. Page content is never read or sent. `pageContentOptIn` stays `false` and has no UI until a feature needs it.
- **Content script is opt-in and disabled by default** (`entrypoints/content.ts` has `matches: []`). It must not read page content.
- **Archive data stays local** in `chrome.storage.local`. No analytics, no tracking, no external requests of any kind. Chrome built-in AI runs on-device and sends nothing off-device.
- **Undo, not delete:** exorcising a tab keeps its URL in the undo stack for 30 seconds.
