# Design — Haunted Tabs

## Architecture
No backend. Extension only + static web demo.

```
popup (React) ──► chrome.tabs.query ──► src/lib/ghosts.scoreTab ──► GhostCard list
side panel ──► chrome.storage.local (archive, undoStack, settings) ──► Graveyard + digest
background ──► chrome.alarms (15 min) ──► rescore ──► chrome.storage.local.ghostScores
ai.ts ──► Gemini (BYOK, only if key set) ──► summaries; else ruleSummary()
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
interface Settings { intensity: 'calm' | 'spooky' | 'possessed'; effectsEnabled: boolean; aiEnabled: boolean; geminiModel: string; pageContentOptIn: boolean; }
```

## Scoring (see src/lib/ghosts.ts)
`ageScore` is a saturating ramp `15 + 80*age/(age+72)`: 3h ≈ 18, 24h ≈ 35, 72h ≈ 55, 7d ≈ 71, 12d ≈ 79. Then: duplicate +18, audible +15, pinned-and->7d +12, pinned −8, untitled +5. Clamp 0–100. The ramp is deliberately gentle so old tabs spread across 70–95 instead of all hitting 100. Haunt levels: <30 calm, 30–54 eerie, 55–79 haunted, 80+ possessed.

## AI contract (see src/lib/ai.ts)
- Input: list of `{id, title, url, type, score}` only.
- Output: JSON map `{id: one-line summary, max 12 words}`.
- Model: `gemini-2.5-flash` (user-changeable in Settings).
- Failure → `null` → caller uses `ruleSummary()` and labels it rule-based.
- Digest: `buildDigest()` rule-based; with a key, Gemini may draft it from the same ghost list (same payload rule).

## UI states
- Loading: "Summoning ghosts…" skeleton rows.
- Empty: "No ghosts. The house is quiet… for now."
- Demo: banner "Demo mode — 12 sample ghosts, no key needed".
- Error (AI): summary falls back, small note "AI unavailable — rule-based summary".
- Undo: notice bar for 5s in popup; undo button in Graveyard for 30s.

## Files
See `.kiro/steering/structure.md` for the full tree.
