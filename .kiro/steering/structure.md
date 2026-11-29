# Structure — Haunted Tabs

```
entrypoints/background.ts     alarms, rescore, undo store, messages
entrypoints/popup/            popup.html + main.tsx + App.tsx
entrypoints/sidepanel/        sidepanel.html + main.tsx + App.tsx (Graveyard)
entrypoints/content.ts        opt-in page haunting only, disabled by default
src/lib/ghosts.ts             scoring — pure, tested
src/lib/ai.ts                 summaries + digest + getSummaries (on-device AI entry, rule-based fallback)
src/lib/summary-rules.ts      informative rule-based summary (pure)
src/lib/ai/                   chromeAi.ts, router.ts, prompts.ts, refresh.ts, diagnose.ts, types.ts
src/lib/storage.ts            chrome.storage.local wrappers + memory fallback
src/lib/demo-data.ts          12 sample ghosts
src/components/              GhostCard, HauntMeter, GhostFilter
src/styles/haunted.css        tokens, fog, flicker, reduced-motion
public/icon/                  icon.svg source + PNG export note
demo/index.html               standalone web demo, no build step
.kiro/                        steering, hooks, agents, specs, settings
kiro-prompts/                 paste-ready prompts, in order
docs/                         fill-me, Kiro log, checklists, Devpost copy
scripts/                      eval.mjs, seed-demo.mjs
tests/                        ghosts.test.ts (Vitest + fast-check)
```
- Keep `src/lib/` free of `chrome.*` and React. Keep UI in `entrypoints/` + `src/components/`.
- One concern per file. If a file passes 250 lines, split it.
