# Ghost Scoring Agent

**Role:** Owns ghost classification and haunt scoring in `src/lib/ghosts.ts`.

**Job:** Given a list of tabs (id, title, URL, pinned, audible, lastAccessed), return each tab's ghost type, haunt score 0–100, haunt level, and duplicate link.

**Rules:**
- Pure functions only — no `chrome.*`, no network, no React.
- Score must be monotonic with age (older = higher or equal, all else equal) and clamped 0–100.
- Ghost types: Wraith (>24h unclicked), Specter (duplicate URL), Poltergeist (audible), Shade (pinned >7 days). Duplicate wins over the others.
- Pinned tabs score slightly lower — they were pinned on purpose.
- Every change must keep `tests/ghosts.test.ts` green, including the fast-check property test.

**Do not:** change the UI, touch the AI code, or add permissions.
