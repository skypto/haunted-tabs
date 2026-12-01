# Structure — Haunted Tabs

```
entrypoints/background.ts     alarms, rescore, undo store, messages
entrypoints/sidepanel/        sidepanel.html + main.tsx + App.tsx (the whole UI: shell, tabs, settings; opens on icon click)
entrypoints/content.ts        opt-in page haunting only, disabled by default
src/lib/ghosts.ts             scoring — pure, tested
src/lib/ai.ts                 summaries + digest + getSummaries (on-device AI entry, rule-based fallback)
src/lib/summary-rules.ts      informative rule-based summary (pure)
src/lib/ai/                   chromeAi.ts, router.ts, prompts.ts, refresh.ts, diagnose.ts, types.ts
src/lib/storage.ts            chrome.storage.local wrappers + memory fallback
src/lib/demo-data.ts          12 sample ghosts
src/components/              shell, tabs, views, GhostCard, GhostIcon, Toast, SettingsView, EmptyState
src/lib/                      + panel-tabs, group-ghosts, ghost-search, ghost-icon (pure, tested)
src/styles/haunted.css        tokens, ghost cards, fog, flicker, reduced-motion
src/styles/panel.css          shell, tabs, toolbar, groups, toast, settings
public/icon/                  icon.svg source + PNG export note
demo/index.html               standalone web demo, no build step
.kiro/                        steering, hooks, agents, specs, settings
kiro-prompts/                 paste-ready prompts, in order
docs/                         fill-me, Kiro log, checklists, Devpost copy
scripts/                      eval.ts + seed-demo.ts (run the real code via vite-node), check-demo.mjs, e2e-chrome.mjs (real-Chrome checks)
tests/                        Vitest + fast-check: scoring, undo, archive, AI paths, panel logic, CSS guards, project guards
```
- Keep `src/lib/` free of `chrome.*` and React. Keep UI in `entrypoints/` + `src/components/`.
- One concern per file. If a file passes 250 lines, split it.
