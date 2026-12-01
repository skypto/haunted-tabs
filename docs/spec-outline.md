# Spec outline — Haunted Tabs

This is the map. The full spec lives in `.kiro/specs/haunted-tabs/`.

1. **Requirements** — 8 requirements (R1–R8) with acceptance criteria: ghost list (side panel), ghost types and scoring, actions, Séance and Graveyard, summaries (Chrome on-device AI + rule-based, no keys), haunting UI, demo mode and web demo (including how visitors install from a GitHub Release), privacy and permissions.
2. **Design** — architecture (no backend), data model (`GhostTab`, `ArchiveEntry`, `Settings`), scoring formula, summary contract, UI states.
3. **Tasks** — 9 phases in order, from bootstrap to the side-panel redesign and the video and Devpost phase.

If the plan changes, change the spec first, then the code. That is the Kiro workflow this project followed.
