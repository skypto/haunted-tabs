// Real-Chrome end-to-end check for Haunted Tabs. No dependencies (Node 22+).
// Loads the BUILT extension (.output/chrome-mv3) into a real headless Chrome over the DevTools
// Protocol pipe, opens fixture tabs, and drives the side panel page like a user:
// layout metrics, tabs, Settings, Archive, Resurrect, Exorcise + Undo, Banish + Undo, Remove + Undo,
// search, grouping, live refresh and the 30-second undo window.
// Run: npm run build && node scripts/e2e-chrome.mjs [screenshot-dir]
// Needs Chrome: set CHROME=/path/to/chrome if it is not the macOS default.
// Not covered (needs a human): the physical toolbar click that opens the panel.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const EXT_PATH = resolve(new URL('../.output/chrome-mv3', import.meta.url).pathname);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = process.argv[2] ? resolve(process.argv[2]) : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- fixture site: one page per title, any host name resolves to it (*.localhost) ----
const TITLES = [
  '● export EXAMPLE_ID=$(tool config get-value project) && tool services enable service.example.com registry.example.com • Untitled-1 — Workspace — Visual Studio Code',
  'Build with AI Competition: Example Space Program — Challenges, Rules and Prizes for Student Teams 2026',
  '[CMS] Edit Page Details', 'Inbox (23) - someone@example.com - Gmail', 'YouTube — lofi beats to haunt to',
  'Pull request #482: Fix tab scoring when pinned tabs exceed seven days · example/haunted-tabs',
  'Home - Cartoon Network', 'Yahoo! Canada | Mail, Weather, Search, Politics, News, Finance, Sports & Videos',
  'Devpost - The home for hackathons', 'Stack Overflow — chrome.sidePanel.setPanelBehavior not working',
  'Wikipedia — Teletext', 'MDN — chrome.tabs API', 'Amazon — LED candles (pack of 12)', "How to prune roses — Gardener's World",
  'Recipe: pumpkin soup', 'Google AI Studio', 'Canva — Untitled design', 'Notion — Weekly planning',
  'Figma — Haunted Tabs side panel redesign', 'Linear — HT-123 Fix archive ordering', 'Slack | #general | Acme',
  'Calendar - Week of Nov 30, 2026', 'GitHub — kiroween 2026 rules', 'Reddit - r/chrome_extensions', 'Hacker News',
  'The Verge', 'Trello — Sprint board', 'Zoom Meeting', 'Spotify — Web Player', 'Dropbox', 'Jira — Backlog',
  'Docs — Quarterly planning notes', 'Weather', 'Maps', 'Photos', 'Translate', 'News',
];
const server = createServer((req, res) => {
  if (req.url?.startsWith('/churn')) { // a page whose title keeps changing (unread counter, timer)
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end('<!doctype html><meta charset="utf-8"><title>tick</title><script>setInterval(()=>{document.title="tick "+Date.now()},300)</script>');
  }
  const m = /^\/p(\d+)\.html/.exec(req.url ?? '');
  const title = m ? TITLES[Number(m[1])] ?? 'Page' : req.url?.startsWith('/dup') ? 'Duplicate page' : 'Page';
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><meta charset="utf-8"><title>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title><h1>${title}</h1>`);
});
await new Promise((r) => server.listen(0, r));
const PORT = server.address().port;
const site = (label, path) => `http://${label}.localhost:${PORT}${path}`;

// ---- Chrome over the DevTools Protocol pipe ----
const profile = mkdtempSync(join(tmpdir(), 'ht-e2e-'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let nid = 0; const pend = new Map(); let buf = '';
proc.stdio[4].on('data', (d) => { buf += d.toString(); let i; while ((i = buf.indexOf('\0')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); pend.get(m.id)?.(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((res) => { const id = ++nid; pend.set(id, res); proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0'); });
const finish = (code) => { proc.kill(); server.close(); process.exit(code); };
const loaded = await cdp('Extensions.loadUnpacked', { path: EXT_PATH });
if (!loaded.result?.id) { console.log('Extensions.loadUnpacked failed:', JSON.stringify(loaded)); finish(2); }
const EXT = loaded.result.id;

async function openPage(url, size) {
  const t = await cdp('Target.createTarget', { url });
  const targetId = t.result.targetId;
  const sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).result.sessionId;
  if (size) await cdp('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false }, sessionId);
  await sleep(1800);
  const ev = async (expression) => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result?.exceptionDetails) throw new Error(String(r.result.exceptionDetails.exception?.description ?? 'eval failed'));
    return r.result?.result?.value;
  };
  const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId); writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(r.result.data, 'base64')); };
  const press = async (key, vk) => {
    for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: vk }, sessionId);
    await sleep(250);
  };
  return { ev, shot, press, close: () => cdp('Target.closeTarget', { targetId }) };
}

const helper0 = (p) => p.ev(`chrome.storage.local.get('settings').then(o=>o.settings)`);
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); ok ? pass++ : fail++; };
const text = (p) => p.ev('document.body.innerText');
const click = (p, sel, label) => p.ev(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})]; const b=${label ? `els.find(e=>e.textContent.trim().startsWith(${JSON.stringify(label)}))` : 'els[0]'}; if(!b) return 'missing'; b.click(); return 'ok'})()`);
const inCard = (p, title, btn) => p.ev(`(()=>{const c=[...document.querySelectorAll('.hw-ghost-card')].find(c=>c.querySelector('.hw-ghost-title').textContent.trim().startsWith(${JSON.stringify(title)})); if(!c) return 'no card'; const b=[...c.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(btn)}); if(!b) return 'no button'; b.click(); return 'ok'})()`);
const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return Date.now() - t0; await sleep(250); } return -1; };
const count = (helper, frag) => helper.ev(`chrome.tabs.query({}).then(ts=>ts.filter(t=>t.url.includes(${JSON.stringify(frag)})).length)`);

// ---- 1. fixtures + the panel page ----
console.log('== Setup: 37 real tabs, side panel opened as a page (the icon click itself is manual)');
for (let i = 0; i < TITLES.length; i++) await openPage(site(`s${i}`, `/p${i}.html`));
await sleep(1200);
const panel = await openPage(`chrome-extension://${EXT}/sidepanel.html`, [400, 900]);
check('panel behaviour: openPanelOnActionClick is true', (await panel.ev(`chrome.sidePanel.getPanelBehavior().then(b=>b.openPanelOnActionClick)`)) === true);
const manifest = await panel.ev(`(()=>{const m=chrome.runtime.getManifest(); return {popup:!!m.action?.default_popup, perms:m.permissions, hosts:m.host_permissions||[], cs:(m.content_scripts||[]).length}})()`);
check('manifest: no popup, 4 permissions, no hosts, no static content script', !manifest.popup && manifest.perms.join() === 'tabs,storage,alarms,sidePanel' && manifest.hosts.length === 0 && manifest.cs === 0, JSON.stringify(manifest));

console.log('== Layout (400x900)');
await sleep(800);
const m = await panel.ev(`(()=>{const cards=[...document.querySelectorAll('.hw-ghost-card')]; const top=cards[0]?.getBoundingClientRect().top; const vis=cards.filter(c=>{const r=c.getBoundingClientRect(); return r.top>=0&&r.bottom<=innerHeight}).length; const tr=cards.filter(c=>{const t=c.querySelector('.hw-ghost-title'); return t.scrollHeight>t.clientHeight+1}).length; const h=cards.map(c=>c.getBoundingClientRect().height); return {cards:cards.length, firstCardTop:Math.round(top), fullyVisible:vis, clampedTitles:tr, avgH:Math.round(h.reduce((a,b)=>a+b,0)/h.length), overflowX:document.documentElement.scrollWidth>innerWidth, tabs:[...document.querySelectorAll('[role=tab]')].map(t=>t.textContent.trim()), active:document.querySelector('[role=tab][aria-selected=true]')?.textContent.trim()}})()`);
console.log('   metrics:', JSON.stringify(m));
check('opens on the Ghosts tab; tabs are Ghosts · Séance · Graveyard', m.active?.startsWith('Ghosts') && m.tabs.map((t) => t.replace(/\d+$/, '')).join('|') === 'Ghosts|Séance|Graveyard');
check('all 37 ghosts listed', m.cards === TITLES.length, String(m.cards));
check('at least 4 cards fully visible without scrolling', m.fullyVisible >= 4, String(m.fullyVisible));
check('no horizontal overflow at 400px', !m.overflowX);
const titleBox = await panel.ev(`(()=>{const t=document.querySelector('.hw-ghost-title'); return {title:t.getAttribute('title').split('\\n')[0].length, clamp:getComputedStyle(t).webkitLineClamp}})()`);
check('long titles clamp to 2 lines and keep the full title in the tooltip', titleBox.clamp === '2' && titleBox.title > 100);
await panel.shot('ghosts');
for (const w of [320, 520]) {
  const p = await openPage(`chrome-extension://${EXT}/sidepanel.html`, [w, 800]);
  check(`no horizontal overflow at ${w}px`, !(await p.ev('document.documentElement.scrollWidth>innerWidth')));
  await p.close();
}

console.log('== Tabs (keyboard) and Settings');
await panel.ev(`document.querySelector('[role=tab][aria-selected=true]').focus()`);
await panel.press('ArrowRight', 39);
check('ArrowRight moves to Séance and keeps focus on the tab', (await panel.ev(`document.activeElement.getAttribute('role')==='tab' && document.activeElement.textContent.startsWith('Séance') && document.activeElement.getAttribute('aria-selected')==='true'`)) === true);
await panel.press('End', 35);
check('End jumps to Graveyard', (await panel.ev(`document.activeElement.textContent.startsWith('Graveyard')`)) === true);
await panel.press('Home', 36);
check('Home jumps back to Ghosts', (await panel.ev(`document.activeElement.textContent.startsWith('Ghosts')`)) === true);
check('only the selected tab is in the tab order', (await panel.ev(`[...document.querySelectorAll('[role=tab]')].filter(t=>t.tabIndex===0).length`)) === 1);
check('click Séance', (await click(panel, '[role=tab]', 'Séance')) === 'ok'); await sleep(500);
let t = await text(panel);
check('Séance shows stat tiles that match the Ghosts tab', new RegExp(`Ghosts\\s*\\n?\\s*${TITLES.length}`).test(t));
check('Séance is laid out in readable sections', ['At a glance', 'By type', 'By urgency', 'The reading', 'Oldest ghost', 'Suggested next steps'].every((h) => t.includes(h)));
check('Séance has an Oldest ghost card with a Resurrect button', (await panel.ev(`!![...document.querySelectorAll('#hw-s-oldest ~ button')].find(b=>b.textContent.trim()==='Resurrect')`)) === true);
await panel.shot('seance');
check('Graveyard tab shows its empty state', (await click(panel, '[role=tab]', 'Graveyard')) === 'ok' && (await sleep(400), (await text(panel)).includes('Nothing buried yet')));
await panel.shot('graveyard-empty');
check('open Settings (gear)', (await click(panel, '.hw-gear')) === 'ok'); await sleep(500);
t = await text(panel);
check('Settings has Summaries, Haunt effects, Quick guide, About', ['Summaries', 'Haunt effects', 'Quick guide', 'About'].every((s) => t.includes(s)));
check('focus moves to the Settings heading', (await panel.ev(`document.activeElement?.id==='hw-settings-title'`)) === true);
check('Settings explains all four ghost types and has the privacy line, with no page-haunting text', ['Wraith', 'Specter', 'Poltergeist', 'Shade'].every((s) => t.includes(s)) && t.includes('Reads tab titles, URLs and age only. Never page content.') && !/page haunting/i.test(t));
check('Settings holds the intensity slider and effects toggle', (await panel.ev(`!!document.querySelector('.hw-settings-view input[type=range]') && !!document.querySelector('.hw-settings-view .hw-effects-toggle')`)) === true);
await panel.shot('settings');
// settings still write the same keys and take effect
await panel.ev(`(()=>{const r=document.querySelector('.hw-settings-view input[type=range]'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(r,'2'); r.dispatchEvent(new Event('input',{bubbles:true})); r.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(500);
check('intensity slider sets Possessed (saved in settings and on the page)', (await helper0(panel)).intensity === 'possessed' && (await panel.ev(`document.querySelector('main').dataset.intensity`)) === 'possessed');
await panel.ev(`document.querySelector('.hw-effects-toggle input').click()`); await sleep(500);
check('effects toggle turns effects off everywhere', (await helper0(panel)).effectsEnabled === false && (await panel.ev(`document.querySelector('main').dataset.effects`)) === 'off');
await panel.ev(`document.querySelector('.hw-effects-toggle input').click()`); await sleep(300);
await panel.ev(`(()=>{const r=document.querySelector('.hw-settings-view input[type=range]'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(r,'1'); r.dispatchEvent(new Event('input',{bubbles:true})); r.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(400);
await panel.ev(`document.querySelectorAll('input[name=summaries]')[1].click()`); await sleep(600);
const st = await helper0(panel);
check('Rule-based only saves aiEnabled=false; the saved keys are unchanged', st.aiEnabled === false && Object.keys(st).sort().join() === 'aiAllTabs,aiEnabled,effectsEnabled,intensity,pageContentOptIn', Object.keys(st).sort().join());
await panel.ev(`document.querySelectorAll('input[name=summaries]')[0].click()`); await sleep(400);
check('Back returns to the tabs', (await click(panel, '.hw-back')) === 'ok' && (await sleep(400), (await panel.ev(`!!document.querySelector('[role=tablist]')`)) === true));
check('focus returns to the gear', (await sleep(200), (await panel.ev(`document.activeElement?.classList.contains('hw-gear')`)) === true));
await click(panel, '[role=tab]', 'Ghosts'); await sleep(400);

console.log('== Search and groups');
check('chips are labelled "Type" and groups show their score band', (await panel.ev(`!!document.querySelector('.hw-filter-label') && /score \\d+–\\d+/.test(document.querySelector('.hw-group-head').textContent)`)) === true);
await panel.ev(`(()=>{const i=document.querySelector('.hw-search input'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'cartoon'); i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(500);
t = await text(panel);
check('search filters the list and shows "N of 37"', /\d+ of 37 ghosts/.test(t) && (await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`)) < 5);
await click(panel, '.hw-search button', 'Clear'); await sleep(300);
check('Clear restores all 37', (await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`)) === TITLES.length);
check('group header collapses and expands', (await click(panel, '.hw-group-head button')) === 'ok' && (await sleep(300), (await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`)) === 0) && (await click(panel, '.hw-group-head button')) === 'ok' && (await sleep(300), (await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`)) === TITLES.length));

console.log('== Archive, Graveyard, Resurrect, Remove');
const helper = panel;
const target = TITLES[10]; // Wikipedia — Teletext
check('Archive a ghost', (await inCard(panel, target, 'Archive')) === 'ok'); await sleep(1500);
check('its tab closed', (await count(helper, '/p10.html')) === 0);
check('Graveyard tab label shows 1', /Graveyard\s*1/.test(await text(panel)));
await click(panel, '[role=tab]', 'Graveyard'); await sleep(500);
t = await text(panel);
check('Graveyard reads "Archived (1)" with the title and domain', t.includes('Archived (1)') && t.includes('Teletext') && t.includes('s10.localhost'));
await panel.shot('graveyard');
await click(panel, '.hw-resurrect', 'Resurrect'); await sleep(1500);
check('Resurrect opens the page', (await count(helper, '/p10.html')) === 1);
await click(panel, '.hw-resurrect', 'Resurrect'); await click(panel, '.hw-resurrect', 'Resurrect'); await sleep(1200);
check('repeat Resurrect focuses it (still exactly one tab)', (await count(helper, '/p10.html')) === 1);
check('entry remains after Resurrect', (await text(panel)).includes('Archived (1)'));
await click(panel, '.hw-resurrect', 'Remove'); await sleep(300);
check('Remove asks first and removes nothing yet', /Remove this entry\?/.test(await text(panel)) && (await text(panel)).includes('Archived (1)'));
await panel.ev(`[...document.querySelectorAll('.hw-confirm button')].find(b=>b.textContent.trim()==='Remove').click()`); await sleep(800);
check('Remove deletes it and the toast offers Undo', (await text(panel)).includes('Archived (0)') && /Removed ".*" from the Graveyard/.test(await text(panel)));
await click(panel, '.hw-toast button', 'Undo'); await sleep(800);
check('Undo puts it back', (await text(panel)).includes('Archived (1)'));
await click(panel, '[role=tab]', 'Ghosts'); await sleep(400);

console.log('== Exorcise + Undo (toast)');
const exTitle = TITLES[11]; // MDN
check('Exorcise a ghost', (await inCard(panel, exTitle, 'Exorcise')) === 'ok'); await sleep(1500);
check('its tab closed', (await count(helper, '/p11.html')) === 0);
t = await text(panel);
check('toast offers Undo with a countdown, on any tab', /Exorcised ".*MDN/.test(t) && /\d+s/.test(t));
await click(panel, '[role=tab]', 'Séance'); await sleep(300);
check('the same toast is visible on the Séance tab', (await panel.ev(`!!document.querySelector('.hw-toast button')`)) === true);
await click(panel, '.hw-toast button', 'Undo'); await sleep(1500);
check('Undo restores the tab', (await count(helper, '/p11.html')) === 1);
await click(panel, '[role=tab]', 'Ghosts'); await sleep(400);

console.log('== Banish duplicates (one copy per page) + group Undo');
// The Ghosts tab label carries the live ghost count ("Ghosts37"); cards may be collapsed into groups.
const hauntedCount = async () => Number((await panel.ev(`document.querySelector('[role=tab]').textContent`)).replace(/\D/g, ''));
const before = await hauntedCount();
await openPage(site('dup', '/dup.html')); await openPage(site('dup', '/dup.html?utm_source=mail')); await openPage(site('dup', '/dup.html#top'));
const took = await waitFor(async () => (await hauntedCount()) >= before + 3);
check('live refresh: 3 new tabs are counted while the panel stays open', took >= 0, took >= 0 ? `(after ${took} ms)` : `(still ${before})`);
t = await panel.ev(`document.querySelector('.hw-banish-all')?.textContent.trim()`);
check('Banish button appears with a count of 2', /Banish all duplicates \(2\)/.test(t ?? ''), String(t));
await click(panel, '.hw-banish-all'); await sleep(300);
check('asks "Banish 2 duplicates?" and closes nothing yet', /Banish 2 duplicates\?/.test(await text(panel)) && (await count(helper, '/dup.html')) === 3);
await panel.ev(`[...document.querySelectorAll('.hw-confirm button')].find(b=>b.textContent.trim()==='Banish').click()`); await sleep(2200);
check('exactly one copy remains', (await count(helper, '/dup.html')) === 1);
check('one toast restores the whole group', /Banished 2 duplicates/.test(await text(panel)));
await click(panel, '.hw-toast button', 'Undo'); await sleep(2000);
check('Undo all restores both', (await count(helper, '/dup.html')) === 3);
await waitFor(() => panel.ev(`!!document.querySelector('.hw-banish-all') && !document.querySelector('.hw-banish-all').disabled`)); // the restored tabs reach the panel a moment after the Undo
await click(panel, '.hw-banish-all'); await sleep(300);
await panel.ev(`[...document.querySelectorAll('.hw-confirm button')].find(b=>b.textContent.trim()==='Banish').click()`); await sleep(2500);
check('Banish stays visible but disabled "(0)" when nothing is left to banish', (await panel.ev(`(()=>{const b=document.querySelector('.hw-banish-all'); return !!b && b.disabled && /\\(0\\)/.test(b.textContent)})()`)) === true);

console.log('== 30-second undo window');
await helper.ev(`chrome.storage.local.set({undoStack:[{url:'http://x.localhost/old',title:'old',closedAt:Date.now()-45000}]})`); await sleep(1500);
check('a 45s-old entry is not offered and is dropped from storage', !/Exorcised "old"/.test(await text(panel)) && (await helper.ev(`chrome.storage.local.get('undoStack').then(o=>o.undoStack.length)`)) === 0);

console.log('== AI path with a stubbed on-device model (headless Chrome has no model)');
const AI_STUB = `(()=>{ const mk=()=>({ prompt: async (text)=>{ (window.__prompts=window.__prompts||[]).push(text.slice(0,40).replace(/\\n/g,' ')); await new Promise(r=>setTimeout(r,150)); if(/séance digest/i.test(text)) return 'Stub digest: all quiet, nothing stirs.'; const n=(text.match(/^\\d+\\. title:/gm)||[]).length; return Array.from({length:n},(_,i)=>(i+1)+'. AI line '+(i+1)).join('\\n'); }, destroy(){} }); const stub={ availability: async()=>'available', create: async()=>mk() }; if (typeof LanguageModel!=='undefined') { LanguageModel.availability=stub.availability; LanguageModel.create=stub.create; } else { globalThis.LanguageModel=stub; } })()`;
// Every open panel page reacts to the settings change below and asks the model; give the main page the same fake,
// otherwise it asks the real (headless, model-less) one and writes a shared failure status that pauses the digest.
await panel.ev(AI_STUB);
await helper.ev(`chrome.storage.local.remove(['summaryCache','digestCache','aiStatus'])`);
await openPage(site('churn', '/churn.html'));
const aiPanel = await openPage(`chrome-extension://${EXT}/sidepanel.html`, [400, 900]);
await aiPanel.ev(AI_STUB); // patch the page's LanguageModel with a deterministic fake (headless Chrome has no model)
// The page's first attempt (before the fake existed) recorded a failure; clear it so the digest does not wait out its 60 s retry pause.
await aiPanel.ev(`chrome.storage.local.remove(['aiStatus','summaryCache','digestCache'])`);
// A settings change makes the open panel ask the (now fake) model again, exactly as it would after a setting change.
await aiPanel.ev(`chrome.storage.local.get('settings').then(o=>chrome.storage.local.set({settings:{...o.settings,aiAllTabs:true}}))`);
const gotAi = await waitFor(async () => (await text(aiPanel)).includes('AI summary — Chrome on-device'), 15000);
check('cards show "AI summary — Chrome on-device" when the model answers', gotAi >= 0);
// A call that started before the fake model existed can record its failure late; once the fake model has answered, clear any such leftover so the digest is not held back by its 60 s retry pause.
await helper.ev(`chrome.storage.local.remove(['aiStatus','digestCache'])`);
await click(aiPanel, '[role=tab]', 'Séance');
const gotDigest = await waitFor(async () => (await text(aiPanel)).includes('AI digest — Chrome on-device'), 10000);
check('Séance shows the AI digest with its source label', gotDigest >= 0 && (await text(aiPanel)).includes('Stub digest: all quiet'));
await sleep(3000); // let the churn tab settle into the facts first
await aiPanel.ev(`window.__flips=0; new MutationObserver((ms)=>{window.__flips+=ms.length}).observe(document.querySelector('.hw-reading'),{childList:true,characterData:true,subtree:true})`);
await sleep(8000); // the churn tab changes its title ~27 times; the background rescores and the list reloads
const flips = await aiPanel.ev('window.__flips');
check('the digest does not flicker while tabs keep changing in the background', flips === 0, `(${flips} changes in 8 s)`);
check('and it is still the AI text with the AI label', (await text(aiPanel)).includes('AI digest — Chrome on-device'));
await aiPanel.shot('seance-ai');
await aiPanel.close();

console.log('== Compact density (Settings -> Display)');
const cardStats = () => panel.ev(`(()=>{const cs=[...document.querySelectorAll('.hw-ghost-card')]; const h=cs.map(c=>c.getBoundingClientRect().height); return {n:cs.length, avg:Math.round(h.reduce((a,b)=>a+b,0)/h.length), allHaveType:cs.every(c=>/Wraith|Specter|Poltergeist|Shade/.test(c.querySelector('.hw-ghost-meta').textContent)), allHaveSource:cs.every(c=>/summary/i.test(c.querySelector('.hw-summary-source').textContent)), allThreeActions:cs.every(c=>[...c.querySelectorAll('.hw-ghost-actions button')].map(b=>b.textContent.trim()).join()==='Resurrect,Exorcise,Archive'), allHaveScoreWord:cs.every(c=>/Calm|Eerie|Haunted|Possessed/.test(c.querySelector('.hw-score').textContent)), minBtn:Math.min(...[...document.querySelectorAll('.hw-ghost-actions button')].map(b=>b.getBoundingClientRect().height)), overflowX:document.documentElement.scrollWidth>innerWidth}})()`);
await click(panel, '[role=tab]', 'Ghosts'); await sleep(400);
const roomy = await cardStats();
await click(panel, '.hw-gear'); await sleep(400);
check('Settings has a Display section with Comfortable and Compact', (await text(panel)).includes('Display') && (await text(panel)).includes('Compact'));
await panel.ev(`document.querySelectorAll('input[name=density]')[1].click()`); await sleep(400);
check('choosing Compact sets data-density on the page', (await panel.ev(`document.querySelector('main').dataset.density`)) === 'compact');
await click(panel, '.hw-back'); await sleep(500);
const tight = await cardStats();
console.log('   comfortable:', JSON.stringify(roomy), ' compact:', JSON.stringify(tight));
check('compact cards are shorter than comfortable cards', tight.avg < roomy.avg, `(${roomy.avg}px -> ${tight.avg}px)`);
check('compact still shows type, score + level word, source label and all three actions on every card', tight.allHaveType && tight.allHaveSource && tight.allHaveScoreWord && tight.allThreeActions);
check('compact keeps the 24px minimum button height and does not overflow', tight.minBtn >= 24 && !tight.overflowX, `(${tight.minBtn}px)`);
await panel.shot('compact');
const fresh1 = await openPage(`chrome-extension://${EXT}/sidepanel.html`, [400, 900]);
check('the density choice is remembered in a new panel', (await fresh1.ev(`document.querySelector('main').dataset.density`)) === 'compact');
await fresh1.close();
await click(panel, '.hw-gear'); await sleep(300);
await panel.ev(`document.querySelectorAll('input[name=density]')[0].click()`); await sleep(300);
await click(panel, '.hw-back'); await sleep(300);

console.log('== Remember your place');
// Haunt-level filter row (second row): narrows the list, never changes scores or order, and is not remembered.
const levelRow = await panel.ev(`(()=>{const r=[...document.querySelectorAll('.hw-filter')].find(x=>x.getAttribute('aria-label')?.includes('haunt level')); return r?[...r.querySelectorAll('button')].map(b=>b.textContent.trim()):null})()`);
check('a Haunt row offers All, Possessed, Haunted, Eerie and Calm with counts', !!levelRow && levelRow.length === 5 && levelRow[0].startsWith('All') && /^Possessed \d+$/.test(levelRow[1]) && /^Calm \d+$/.test(levelRow[4]), JSON.stringify(levelRow));
const lvlBefore = await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`);
await panel.ev(`[...document.querySelectorAll('.hw-filter')].find(x=>x.getAttribute('aria-label')?.includes('haunt level')).querySelectorAll('button')[4].click()`); await sleep(300);
check('choosing Calm shows only Calm cards, in one group', await panel.ev(`(()=>{const cs=[...document.querySelectorAll('.hw-ghost-card')]; return cs.length>0 && cs.every(c=>c.classList.contains('hw-calm')) && document.querySelectorAll('.hw-group').length===1})()`));
await panel.ev(`[...document.querySelectorAll('.hw-filter')].find(x=>x.getAttribute('aria-label')?.includes('haunt level')).querySelectorAll('button')[0].click()`); await sleep(300);
check('choosing All brings every card back', (await panel.ev(`document.querySelectorAll('.hw-ghost-card').length`)) === lvlBefore);
await click(panel, '.hw-filter button', 'Wraiths'); await sleep(300);
await click(panel, '.hw-group-head button'); await sleep(300); // collapse the (only) Calm group
check('before reopening: Wraiths filter on, Calm group collapsed', (await panel.ev(`document.querySelector('.hw-filter button[aria-pressed=true]').textContent.startsWith('Wraiths') && document.querySelectorAll('.hw-ghost-card').length===0`)) === true);
await panel.ev(`(()=>{const i=document.querySelector('.hw-search input'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,'zzz'); i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
await click(panel, '[role=tab]', 'Séance'); await sleep(500);
const back = await openPage(`chrome-extension://${EXT}/sidepanel.html`, [400, 900]);
check('a new panel opens on the last tab (Séance)', (await back.ev(`document.querySelector('[role=tab][aria-selected=true]').textContent.startsWith('Séance')`)) === true);
await click(back, '[role=tab]', 'Ghosts'); await sleep(500);
check('the type filter (Wraiths) and the collapsed group are remembered', (await back.ev(`document.querySelector('.hw-filter button[aria-pressed=true]').textContent.startsWith('Wraiths') && document.querySelectorAll('.hw-ghost-card').length===0 && /Show \\d+/.test(document.querySelector('.hw-group-head').textContent)`)) === true);
check('the search text is NOT remembered', (await back.ev(`document.querySelector('.hw-search input').value===''`)) === true);
const urlTab = await openPage(`chrome-extension://${EXT}/sidepanel.html?tab=graveyard`, [400, 900]);
check('?tab= in the URL overrides the remembered tab', (await urlTab.ev(`document.querySelector('[role=tab][aria-selected=true]').textContent.startsWith('Graveyard')`)) === true);
const oldName = await openPage(`chrome-extension://${EXT}/sidepanel.html?tab=haunted`, [400, 900]);
check('the old ?tab=haunted link still opens the Ghosts tab', (await oldName.ev(`document.querySelector('[role=tab][aria-selected=true]').textContent.startsWith('Ghosts')`)) === true);
await back.close(); await urlTab.close(); await oldName.close();
await helper.ev(`chrome.storage.local.remove('panelState')`);

console.log('== Visual rules');
await click(panel, '[role=tab]', 'Ghosts'); await sleep(300);
const op = await panel.ev(`[...document.querySelectorAll('button')].every(b=>getComputedStyle(b).opacity==='1')`);
check('every button is at full opacity', op === true);
check('every ghost card has a type label in text', (await panel.ev(`[...document.querySelectorAll('.hw-ghost-meta')].every(m=>/Wraith|Specter|Poltergeist|Shade/.test(m.textContent))`)) === true);
console.log(`\n${pass} passed, ${fail} failed`);
finish(fail ? 1 : 0);
