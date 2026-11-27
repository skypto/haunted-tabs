# Spec outline — Haunted Tabs

This is the map. The full spec lives in `.kiro/specs/haunted-tabs/`.

1. **Requirements** — 8 requirements (R1–R8) with acceptance criteria: ghost list, scoring, actions, Graveyard, AI BYOK, haunting UI, demo mode, privacy.
2. **Design** — architecture (no backend), data model (`GhostTab`, `ArchiveEntry`, `Settings`), scoring formula, AI contract, UI states.
3. **Tasks** — 8 phases in order, with the Dec 1 checkpoint: popup + scoring + exorcise/resurrect + demo mode working, or cut AI polish.

If the plan changes, change the spec first, then the code. That is the Kiro workflow this pack is built for.
