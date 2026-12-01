// Fixed sample ghosts for the "Show me the levels" preview in the Quick guide.
// Not computed from the user's tabs and never counted anywhere. One per haunt level.
import { hauntLevelFor, type GhostTab } from './ghosts';

const SAMPLE_BASE = { pinned: false, audible: false, windowId: 0, type: 'wraith' as const, duplicateOfId: null, domain: 'example.com' };
function sample(id: number, ageHours: number, score: number, label: string): GhostTab {
  return { ...SAMPLE_BASE, id, title: `Sample: ${label}`, url: 'https://example.com/sample', lastAccessed: 0, ageHours, score, hauntLevel: hauntLevelFor(score) };
}
export const LEVEL_SAMPLES: GhostTab[] = [
  sample(-1, 3, 18, 'opened 3 hours ago'),
  sample(-2, 24, 35, 'opened a day ago'),
  sample(-3, 120, 65, 'opened 5 days ago'),
  sample(-4, 480, 90, 'opened 20 days ago'),
];
export const LEVEL_SAMPLE_SUMMARY = 'Example card. Your own tabs are never shown here.';
