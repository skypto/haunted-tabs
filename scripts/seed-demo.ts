// Haunted Tabs — seed demo: prints the 12 demo tabs (the same data the demo and eval use).
// Run: npm run seed
import { DEMO_TABS } from '../src/lib/demo-data';

const now = Date.now();
for (const t of DEMO_TABS) {
  const flags = [t.pinned ? 'pinned' : '', t.audible ? 'audible' : ''].filter(Boolean).join(', ');
  console.log(`${Math.round((now - t.lastAccessed) / 3_600_000)}h  ${t.title}  —  ${t.url}${flags ? `  (${flags})` : ''}`);
}
console.log(`Total: ${DEMO_TABS.length} demo tabs. Open these in Chrome to try the extension with real tabs, or open demo/index.html.`);
