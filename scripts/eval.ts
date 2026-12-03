// Haunted Tabs — eval: scores the 12 demo tabs with the REAL scoring code and prints the digest.
// Run: npm run eval   (vite-node runs this TypeScript file against src/lib; no key, no network, no build step)
// There is no second copy of the formula here: if scoring changes, this output changes with it.
import { DEMO_TABS } from '../src/lib/demo-data';
import { scoreTab, sortGhosts } from '../src/lib/ghosts';
import { buildDigest } from '../src/lib/ai';
import { ruleSummaryFor } from '../src/lib/summary-rules';
import { heaviestSites, seanceStats } from '../src/lib/seance';
import { TYPE_ORDER } from '../src/lib/ghost-info';

const now = Date.now();
const ghosts = sortGhosts(DEMO_TABS.map((t) => scoreTab(t, DEMO_TABS, now)));

console.log('Haunted Tabs — eval (12 demo ghosts)');
for (const g of ghosts) {
  console.log(`  ${String(g.score).padStart(3)}/100  ${g.type.padEnd(11)} ${Math.round(g.ageHours)}h  ${g.title}`);
}
console.log('Summaries (rule-based):');
for (const g of ghosts) console.log(`  ${g.title.slice(0, 30).padEnd(30)} ${ruleSummaryFor(g, ghosts)}`);
console.log(`Digest: ${buildDigest(ghosts)}`);

const s = seanceStats(ghosts);
const typeLine = TYPE_ORDER.map((t) => `${t} ${s.byType[t]}`).join(', ');
console.log(`By type: ${typeLine}`);
console.log(`By level: ${Object.entries(s.byLevel).map(([l, n]) => `${l} ${n}`).join(', ')}`);
console.log(`Heaviest sites: ${heaviestSites(ghosts).map((x) => `${x.domain} | ${x.count} | ${x.average}`).join(' ; ')}`);
console.log('Checks: 12 ghosts:', ghosts.length === 12);
console.log('Checks: all scores 0-100:', ghosts.every((g) => g.score >= 0 && g.score <= 100));
console.log('Checks: sorted by score, highest first:', ghosts.every((g, i) => i === 0 || ghosts[i - 1].score >= g.score));
console.log('Checks: all four ghost types appear:', TYPE_ORDER.every((t) => s.byType[t] > 0));
