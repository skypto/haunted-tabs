// Haunted Tabs — seed demo: prints the 12 demo tabs (title + URL + age).
// Run: node scripts/seed-demo.mjs
const H = 3_600_000;
const now = Date.now();
const tabs = [
  ['How to prune roses', 'https://www.gardenersworld.com/how-to/grow-plants/how-to-prune-roses/', 24 * 9],
  ['Cheap flights Toronto → Lisbon', 'https://example-travel.test/flights/yyz-lis', 24 * 6],
  ['Cheap flights Toronto → Lisbon (dup)', 'https://example-travel.test/flights/yyz-lis', 24 * 6 + 2],
  ['GitHub — kiroween 2026 rules', 'https://github.com/example/kiroween-rules', 3],
  ['YouTube — lofi beats to haunt to', 'https://www.youtube.com/watch?v=example-lofi', 24 * 4],
  ['MDN — chrome.tabs API', 'https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs', 24 * 2],
  ['Recipe: pumpkin soup (pinned)', 'https://example-recipes.test/pumpkin-soup', 24 * 12],
  ['Amazon — LED candles', 'https://www.example-shop.test/led-candles', 30],
  ['Devpost — Kiroween 2026', 'https://kiroween.devpost.com/', 5],
  ['Stack Overflow — WXT side panel', 'https://stackoverflow.com/questions/example-wxt-sidepanel', 24 * 3],
  ['Wikipedia — Teletext', 'https://en.wikipedia.org/wiki/Teletext', 24 * 8],
  ['Wikipedia — Teletext (dup)', 'https://en.wikipedia.org/wiki/Teletext', 24 * 8 + 1],
];
for (const [title, url, ageH] of tabs) console.log(`${Math.round(ageH)}h  ${title}  —  ${url}`);
console.log(`Total: ${tabs.length} demo tabs. Open these in Chrome to demo with real tabs, or use demo/index.html.`);
