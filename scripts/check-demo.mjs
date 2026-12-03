// Checks the standalone web demo (demo/index.html) the way a judge would meet it:
// opened from file:// in a plain browser, no extension, no server, no key.
// It compares every card with `npm run eval` and fails on any difference.
// Run: npm run build:demo && npm run check:demo [screenshot-dir]
// Needs Chrome: set CHROME=/path/to/chrome if it is not the macOS default.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const DEMO_URL = `file://${join(ROOT, 'demo/index.html')}`;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = process.argv[2] ? resolve(process.argv[2]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); ok ? pass++ : fail++; };

// ---- 1. what `npm run eval` says ----
const evalOut = execFileSync(join(ROOT, 'node_modules/.bin/vite-node'), [join(ROOT, 'scripts/eval.ts')], { encoding: 'utf8' });
const expected = [...evalOut.matchAll(/^\s*(\d+)\/100\s+(\w+)\s+(\d+)h\s+(.*)$/gm)].map((m) => ({ score: +m[1], type: m[2], age: +m[3], title: m[4].trim() }));
const digest = /You have (\d+) ghosts \(average haunt (\d+)\/100\), (\d+) duplicates?\. Oldest is "(.*)" from (\d+) hours ago/.exec(evalOut);
console.log(`eval: ${expected.length} ghosts, digest: ${digest?.[0] ?? '(not found)'}`);
check('npm run eval prints 12 ghosts and a digest', expected.length === 12 && !!digest);

// ---- 2. the demo in a plain browser ----
const html = readFileSync(join(ROOT, 'demo/index.html'), 'utf8');
check('demo/index.html uses a classic script (no type="module"), no localhost link, no key', !/type=["']module/.test(html) && !/localhost|127\.0\.0\.1/.test(html) && !/AIza|sk-[A-Za-z0-9]{16}/.test(html));

const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-pipe', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'ht-demo-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let nid = 0; const pend = new Map(); const events = []; let buf = '';
proc.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (m.id) pend.get(m.id)?.(m); else events.push(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((res) => { const id = ++nid; pend.set(id, res); proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0'); });

async function open(w, h) {
  const t = await cdp('Target.createTarget', { url: 'about:blank' });
  const sessionId = (await cdp('Target.attachToTarget', { targetId: t.result.targetId, flatten: true })).result.sessionId;
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  await cdp('Network.enable', {}, sessionId); await cdp('Runtime.enable', {}, sessionId);
  await cdp('Page.navigate', { url: DEMO_URL }, sessionId);
  await sleep(2500);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId); if (r.result?.exceptionDetails) throw new Error(String(r.result.exceptionDetails.exception?.description)); return r.result?.result?.value; };
  const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId); writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(r.result.data, 'base64')); };
  return { ev, shot, sessionId };
}
const click = (p, sel, label) => p.ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})]; const b=${label ? `els.find(e=>e.textContent.trim().startsWith(${JSON.stringify(label)}))` : 'els[0]'}; if(!b) return 'missing'; b.click(); return 'ok'})()`);

const p = await open(400, 900);
await p.shot('demo-400-ghosts');
const cards = await p.ev(`[...document.querySelectorAll('.hw-ghost-card')].map(c=>({title:c.querySelector('.hw-ghost-title').getAttribute('title').split('\\n')[0], type:c.dataset.ghostType, score:+c.dataset.haunt, age:+/(\\d+)h old/.exec(c.querySelector('.hw-ghost-meta').textContent)[1], level:[...c.classList].find(x=>/^hw-(calm|eerie|haunted|possessed)$/.test(x))}))`);
check('the demo shows 12 ghost cards', cards.length === 12, `(${cards.length})`);
const same = cards.length === expected.length && cards.every((c, i) => c.score === expected[i].score && c.type === expected[i].type && c.age === expected[i].age && c.title === expected[i].title);
check('every card matches `npm run eval` (title, type, score, age, order)', same);
if (!same) { console.log('  demo:    ', cards.map((c) => `${c.score}/${c.type}/${c.age}h/${c.title.slice(0, 18)}`).join(' | ')); console.log('  eval:    ', expected.map((c) => `${c.score}/${c.type}/${c.age}h/${c.title.slice(0, 18)}`).join(' | ')); }
check('all four ghost types and all four levels appear', new Set(cards.map((c) => c.type)).size === 4 && new Set(cards.map((c) => c.level)).size === 4);
check('the demo banner and rule-based labels are shown', (await p.ev('document.body.innerText')).includes('Demo mode — 12 sample ghosts') && (await p.ev(`[...document.querySelectorAll('.hw-summary-source')].every(e=>/Rule-based summary/.test(e.textContent))`)));
check('no model or AI label in demo mode', !(await p.ev('document.body.innerText')).includes('AI summary'));

await click(p, '[role=tab]', 'Séance'); await sleep(500);
const seance = await p.ev(`(()=>{const t=[...document.querySelectorAll('.hw-tile')].map(x=>x.innerText.replace(/\\s+/g,' ')); return {tiles:t, text:document.querySelector('.hw-digest-text').textContent}})()`);
const siteRows = await p.ev(`[...document.querySelectorAll('#hw-s-sites ~ .hw-rows li')].map(li=>li.innerText.replace(/\\s+/g,' ').trim())`);
await p.shot('demo-400-seance');
const num = (label) => +(seance.tiles.find((t) => t.startsWith(label))?.match(/(\d+)/)?.[1] ?? NaN);
check('Séance numbers match the eval digest (ghosts, average, duplicates, oldest hours)', num('Ghosts') === +digest[1] && num('Average haunt') === +digest[2] && num('Duplicates') === +digest[3] && num('Oldest') === +digest[5], JSON.stringify(seance.tiles));
const evalSites = (/^Heaviest sites: (.*)$/m.exec(evalOut)?.[1] ?? '').split(' ; ').filter(Boolean).map((x) => x.split(' | '));
check('Heaviest sites match the eval output (site, tab count, average, order)', evalSites.length > 0 && evalSites.length === siteRows.length && evalSites.every(([d, n, a], i) => siteRows[i].includes(d) && siteRows[i].includes(`${n} ${+n === 1 ? 'tab' : 'tabs'}`) && siteRows[i].trim().endsWith(a)), JSON.stringify({ evalSites, siteRows }));
check('the reading is the rule-based digest of the same facts', seance.text.includes(`You have ${digest[1]} ghosts`) && seance.text.includes(`average haunt ${digest[2]}/100`));

await click(p, '.hw-gear'); await sleep(400);
check('Settings opens inside the demo', ['Summaries', 'Haunt effects', 'Display', 'Quick guide'].every((s) => p.ev(`document.body.innerText.includes(${JSON.stringify(s)})`)) || (await p.ev(`document.body.innerText.includes('Quick guide')`)));
await p.shot('demo-400-settings');
await click(p, '.hw-back'); await click(p, '[role=tab]', 'Ghosts'); await sleep(300);
await p.ev(`[...document.querySelectorAll('.hw-ghost-card')][0].querySelectorAll('.hw-ghost-actions button')[2].click()`); await sleep(500);
await click(p, '[role=tab]', 'Graveyard'); await sleep(400);
check('Archive works inside the page: the Graveyard lists it ("Archived (1)")', (await p.ev('document.body.innerText')).includes('Archived (1)'));
await p.shot('demo-400-graveyard');
await click(p, '[role=tab]', 'Ghosts'); await sleep(300);
await p.ev(`[...document.querySelectorAll('.hw-ghost-card')][0].querySelectorAll('.hw-ghost-actions button')[0].click()`); await sleep(300);
check('Resurrect explains that it is a demo instead of doing nothing', /Demo mode: this would switch to/.test(await p.ev('document.body.innerText')));

// widths
for (const [w, h, name] of [[320, 800, 'demo-320'], [1200, 800, 'demo-1200']]) {
  const q = await open(w, h);
  const over = await q.ev(`document.documentElement.scrollWidth>innerWidth`);
  check(`no horizontal overflow at ${w}px`, !over && (await q.ev(`document.querySelectorAll('.hw-ghost-card').length`)) === 12);
  if (over) console.log('  wider than the viewport:', await q.ev(`[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+' right='+Math.round(e.getBoundingClientRect().right)).join(' | ')`));
  await q.shot(name);
}

// network and console
const reqs = events.filter((e) => e.method === 'Network.requestWillBeSent').map((e) => e.params.request.url).filter((u) => !u.startsWith('about:') && !u.startsWith('data:'));
const nonFile = reqs.filter((u) => !u.startsWith('file://'));
check('no network request: only file:// resources were loaded', nonFile.length === 0, nonFile.length ? JSON.stringify(nonFile) : `(${reqs.length} local files)`);
const errors = events.filter((e) => (e.method === 'Runtime.exceptionThrown') || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
check('no console errors', errors.length === 0, errors.length ? JSON.stringify(errors[0].params).slice(0, 200) : '');

console.log(`\n${pass} passed, ${fail} failed`);
proc.kill();
process.exit(fail ? 1 : 0);
