# Design — Haunted Tabs

## Architecture
No backend. Extension only + static web demo.

```
icon click ──► background: sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
side panel shell (React) ──► tabs: Haunted | Séance | Graveyard, gear ──► Settings view
Haunted ──► chrome.tabs.query ──► src/lib/ghosts.scoreTab ──► grouped GhostCard list (live on ghostScores changes)
Séance / Graveyard ──► chrome.storage.local (archive, undoStack, settings) ──► digest, stat tiles, archive
toast bar ──► undoStack (30s) + archive-remove undo (10s)
background ──► chrome.alarms (15 min) ──► rescore ──► chrome.storage.local.ghostScores
ai.ts ──► Chrome built-in AI (Prompt API, on-device, optional) ► rule-based summary (summary-rules.ts)
demo/index.html ──► static list, pre-computed from demo-data (no build step)
```

## Data model
```ts
// src/lib/ghosts.ts
type GhostType = 'wraith' | 'specter' | 'poltergeist' | 'shade';
interface RawTabInput { id: number; title: string; url: string; pinned: boolean; audible: boolean; lastAccessed: number; windowId: number; }
interface GhostTab extends RawTabInput {
  ageHours: number; score: number; // 0-100
  type: GhostType;
  hauntLevel: 'calm' | 'eerie' | 'haunted' | 'possessed';
  duplicateOfId: number | null; domain: string;
}
// src/lib/storage.ts
interface ArchiveEntry { id: string; title: string; url: string; domain: string; summary: string; archivedAt: number; }
interface Settings { intensity: 'calm' | 'spooky' | 'possessed'; effectsEnabled: boolean; aiEnabled: boolean; aiAllTabs: boolean; pageContentOptIn: boolean; }
```

## Scoring (see src/lib/ghosts.ts)
`ageScore` is a saturating ramp `15 + 80*age/(age+72)`: 3h ≈ 18, 24h ≈ 35, 72h ≈ 55, 7d ≈ 71, 12d ≈ 79. Then: duplicate +18, audible +15, pinned-and->7d +12, pinned −8, untitled +5. Clamp 0–100. The ramp is deliberately gentle so old tabs spread across 70–95 instead of all hitting 100. Haunt levels: <30 calm, 30–54 eerie, 55–79 haunted, 80+ possessed.

## AI contract (see src/lib/ai.ts)
- Input: list of `{id, title, url, type, score}` only.
- Output: JSON map `{id: one-line summary, max 12 words}`.
- Chrome AI: plain numbered lines (`N. summary`), parsed line by line, no JSON. The prompt tells the model not to repeat the title or domain.
- Coverage: `aiAllTabs` false (default) = one batch for the top 20; true = sequential batches of 20 over all tabs (max 100), results shown as each batch finishes, stop at the first failed batch.
- Any Chrome AI failure (unsupported, unavailable, download needed, empty, error) falls back to the rule-based summary for those tabs.
- Rule-based line: `<Kind> (+N more on this site) — <hint>`; kind from domain/URL/title patterns, hint from ghost type and haunt level.
- Failure → caller uses the rule-based summary and labels it rule-based.
- Digest: `buildDigest()` rule-based; when Chrome AI succeeds it may draft the digest from the same facts (same payload rule).

## UI states
- Loading: "Summoning ghosts…".
- Empty (per tab, one shared component with a small SVG ghost): no tabs / no filter matches / nothing archived / no digest data.
- Demo: banner "Demo mode — 12 sample ghosts, no key needed".
- Error (AI): summary falls back, small note "AI unavailable — rule-based summary".
- Undo: one toast bar at the bottom of the panel, on every tab: "Exorcised …" or "Banished N duplicates" with Undo and a 30s countdown (a banish restores as one group); "Removed … Undo" for 10s after removing an archive entry. No separate popup.

## Files
See `.kiro/steering/structure.md` for the full tree.
