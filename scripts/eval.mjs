// Haunted Tabs — eval: scores the 12 demo tabs and prints the digest.
// Run: node scripts/eval.mjs  (no key, no network, no build step)
// This is a standalone re-implementation of the scoring formula for eval
// purposes; the source of truth is src/lib/ghosts.ts — keep them in sync.
// If they disagree, fix this script, not the app.
const H = 3_600_000;
const now = Date.now();
const tabs = [
  { id: 1, title: "How to prune roses — Gardener's World", url: 'https://www.gardenersworld.com/how-to/grow-plants/how-to-prune-roses/', ageH: 24 * 9, pinned: false, audible: false },
  { id: 2, title: 'Cheap flights Toronto → Lisbon, November', url: 'https://example-travel.test/flights/yyz-lis', ageH: 24 * 6, pinned: false, audible: false },
  { id: 3, title: 'Cheap flights Toronto → Lisbon, November', url: 'https://example-travel.test/flights/yyz-lis', ageH: 24 * 6 + 2, pinned: false, audible: false },
  { id: 4, title: 'GitHub — kiroween 2026 rules', url: 'https://github.com/example/kiroween-rules', ageH: 3, pinned: false, audible: false },
  { id: 5, title: 'YouTube — lofi beats to haunt to', url: 'https://www.youtube.com/watch?v=example-lofi', ageH: 24 * 4, pinned: false, audible: true },
  { id: 6, title: 'MDN — chrome.tabs API', url: 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs', ageH: 24 * 2, pinned: false, audible: false },
  { id: 7, title: 'Recipe: pumpkin soup', url: 'https://example-recipes.test/pumpkin-soup', ageH: 24 * 12, pinned: true, audible: false },
  { id: 8, title: 'Amazon — LED candles (pack of 12)', url: 'https://www.example-shop.test/led-candles', ageH: 30, pinned: false, audible: false },
  { id: 9, title: 'Devpost — Kiroween 2026', url: 'https://kiroween.devpost.com/', ageH: 5, pinned: false, audible: false },
  { id: 10, title: 'Stack Overflow — WXT side panel not opening', url: 'https://stackoverflow.com/questions/example-wxt-sidepanel', ageH: 24 * 3, pinned: false, audible: false },
  { id: 11, title: 'Wikipedia — Teletext', url: 'https://en.wikipedia.org/wiki/Teletext', ageH: 24 * 8, pinned: false, audible: false },
  { id: 12, title: 'Wikipedia — Teletext', url: 'https://en.wikipedia.org/wiki/Teletext', ageH: 24 * 8 + 1, pinned: false, audible: false },
];
// Keep in sync with duplicateKey() in src/lib/ghosts.ts.
const TRACKING = /^(utm_.*|gclid|fbclid|msclkid|guccounter|mc_cid|mc_eid|igshid|_ga)$/i;
function dupKey(url) {
  try {
    const u = new URL(url);
    const q = [...u.searchParams.entries()].filter(([k]) => !TRACKING.test(k))
      .sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b))).map(([k, v]) => `${k}=${v}`).join('&');
    const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : '';
    return `${u.hostname.toLowerCase().replace(/^www\./, '')}${path}${q ? `?${q}` : ''}`;
  } catch { return url.split('#')[0]; }
}
function ageScore(h) { return 15 + (80 * h) / (h + 72); }
function score(t) {
  let s = ageScore(t.ageH);
  const dup = tabs.some((x) => x.id !== t.id && dupKey(x.url) === dupKey(t.url));
  if (dup) s += 18;
  if (t.audible) s += 15;
  if (t.pinned && t.ageH > 24 * 7) s += 12;
  if (t.pinned) s -= 8;
  if (!t.title) s += 5;
  return { ...t, score: Math.max(0, Math.min(100, Math.round(s))), type: dup ? 'specter' : t.audible ? 'poltergeist' : t.pinned && t.ageH > 24 * 7 ? 'shade' : 'wraith' };
}
// Same tie-break as sortGhosts() in src/lib/ghosts.ts: score, then older first.
const scored = tabs.map(score).sort((a, b) => b.score - a.score || b.ageH - a.ageH);
console.log('Haunted Tabs — eval (12 demo ghosts)');
for (const g of scored) console.log(`  ${String(g.score).padStart(3)}/100  ${g.type.padEnd(11)} ${Math.round(g.ageH)}h  ${g.title}`);
const dupes = scored.filter((g) => g.type === 'specter').length;
const oldest = [...scored].sort((a, b) => b.ageH - a.ageH)[0];
const avg = Math.round(scored.reduce((s, g) => s + g.score, 0) / scored.length);
console.log(`Digest: You have ${scored.length} ghosts (average haunt ${avg}/100), ${dupes} duplicates. Oldest is "${oldest.title}" from ${Math.round(oldest.ageH)} hours ago.`);
console.log('Checks: all scores 0-100:', scored.every((g) => g.score >= 0 && g.score <= 100));
