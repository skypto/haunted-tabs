// The chrome-facing adapter (src/chrome): which tabs count as ghosts, how they are scored and
// ordered, the demo fallback, and the two tab actions' order of operations.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasTabsApi, isGhostCandidate, loadGhosts, scoreAll, toRawTab, toRawTabs } from '../src/chrome/loadGhosts';
import { closeWithUndo, focusGhost } from '../src/chrome/actions';
import { DEMO_TABS } from '../src/lib/demo-data';
import { scoreTab } from '../src/lib/ghosts';

const now = Date.now();
const H = 3_600_000;
const tab = (over: Record<string, unknown> = {}) => ({ id: 1, windowId: 1, url: 'https://example.test/a', title: 'A', pinned: false, audible: false, lastAccessed: now - H, ...over }) as unknown as chrome.tabs.Tab;
afterEach(() => vi.unstubAllGlobals());

describe('which tabs are ghosts (R1: Chrome-internal pages are not)', () => {
  it.each(['chrome://extensions', 'chrome://newtab/', 'chrome-extension://abc/sidepanel.html', 'about:blank', 'edge://settings', 'brave://settings', ''])('%j is excluded', (url) => {
    expect(isGhostCandidate(tab({ url }))).toBe(false);
  });
  it('a missing url is excluded too', () => {
    expect(isGhostCandidate(tab({ url: undefined }))).toBe(false);
  });
  it.each(['https://example.test/', 'http://localhost:3000/x', 'file:///tmp/a.html'])('%j is a ghost', (url) => {
    expect(isGhostCandidate(tab({ url }))).toBe(true);
  });
  it('toRawTabs keeps only ghost candidates', () => {
    const raws = toRawTabs([tab({ id: 1 }), tab({ id: 2, url: 'chrome://extensions' }), tab({ id: 3, url: '' }), tab({ id: 4 })], now);
    expect(raws.map((r) => r.id)).toEqual([1, 4]);
  });
});

describe('toRawTab', () => {
  it('maps the fields the scoring needs and nothing else', () => {
    expect(toRawTab(tab({ id: 9, pinned: true, audible: true }), now)).toEqual({ id: 9, title: 'A', url: 'https://example.test/a', pinned: true, audible: true, lastAccessed: now - H, windowId: 1 });
  });
  it('fills in safe defaults when Chrome omits fields', () => {
    expect(toRawTab({ url: 'https://x.test/' } as chrome.tabs.Tab, now)).toMatchObject({ id: -1, title: '', pinned: false, audible: false, lastAccessed: now });
  });
});

describe('scoreAll / loadGhosts', () => {
  it('scores with scoreTab and sorts highest first', () => {
    const raws = toRawTabs([tab({ id: 1, lastAccessed: now - H }), tab({ id: 2, url: 'https://b.test/', lastAccessed: now - 24 * 9 * H })], now);
    const out = scoreAll(raws, now);
    expect(out.map((g) => g.id)).toEqual([2, 1]);
    expect(out[0].score).toBe(scoreTab(raws[1], raws, now).score);
  });
  it('outside the extension (no chrome.tabs) it returns the 12 demo ghosts, flagged as demo', async () => {
    expect(hasTabsApi()).toBe(false);
    const { ghosts, isDemo } = await loadGhosts();
    expect(isDemo).toBe(true);
    expect(ghosts).toHaveLength(12);
    expect(ghosts.map((g) => g.score)).toEqual([...ghosts.map((g) => g.score)].sort((a, b) => b - a));
  });
  it('inside the extension it reads chrome.tabs, drops internal pages and is not demo', async () => {
    vi.stubGlobal('chrome', { tabs: { query: vi.fn(async () => [tab({ id: 1 }), tab({ id: 2, url: 'chrome://extensions' }), tab({ id: 3, url: 'https://b.test/' })]) } });
    expect(hasTabsApi()).toBe(true);
    const { ghosts, isDemo } = await loadGhosts();
    expect(isDemo).toBe(false);
    expect(ghosts.map((g) => g.id).sort()).toEqual([1, 3]);
  });
});

describe('demo data', () => {
  it('is 12 distinct tabs that cover all four ghost types and none is a Chrome-internal page', () => {
    expect(DEMO_TABS).toHaveLength(12);
    expect(new Set(DEMO_TABS.map((t) => t.id)).size).toBe(12);
    const types = new Set(scoreAll(DEMO_TABS, now).map((g) => g.type));
    expect([...types].sort()).toEqual(['poltergeist', 'shade', 'specter', 'wraith']);
    expect(DEMO_TABS.every((t) => /^https?:/.test(t.url))).toBe(true);
  });
});

describe('tab actions: undo is recorded BEFORE the tab closes', () => {
  const ghost = () => scoreAll(toRawTabs([tab({ id: 7, windowId: 3, title: 'Seven' })], now), now)[0];
  function stub() {
    const calls: string[] = [];
    const sendMessage = vi.fn(async (m: { entry: unknown }) => { calls.push('record'); return m; });
    const remove = vi.fn(async () => { calls.push('remove'); });
    const update = vi.fn(async () => { calls.push('update'); });
    const winUpdate = vi.fn(async () => { calls.push('window'); });
    vi.stubGlobal('chrome', { runtime: { sendMessage }, tabs: { remove, update }, windows: { update: winUpdate } });
    return { calls, sendMessage, remove, update, winUpdate };
  }
  it('records, then removes', async () => {
    const s = stub();
    await closeWithUndo(ghost());
    expect(s.calls).toEqual(['record', 'remove']);
    expect(s.sendMessage.mock.calls[0][0]).toMatchObject({ type: 'HT_RECORD_CLOSED', entry: { url: 'https://example.test/a', title: 'Seven' } });
    expect(s.remove).toHaveBeenCalledWith(7);
  });
  it('a banish passes its batch id so one Undo restores the group; a single exorcise has none', async () => {
    const s = stub();
    await closeWithUndo(ghost(), 'B1');
    expect(s.sendMessage.mock.calls[0][0].entry).toMatchObject({ batchId: 'B1' });
    await closeWithUndo(ghost());
    expect(s.sendMessage.mock.calls[1][0].entry).not.toHaveProperty('batchId');
  });
  it('Resurrect focuses the tab, then its window', async () => {
    const s = stub();
    await focusGhost(ghost());
    expect(s.update).toHaveBeenCalledWith(7, { active: true });
    expect(s.winUpdate).toHaveBeenCalledWith(3, { focused: true });
    expect(s.calls).toEqual(['update', 'window']);
  });
  it('outside the extension both actions do nothing and do not throw', async () => {
    await expect(closeWithUndo(ghost())).resolves.toBeUndefined();
    await expect(focusGhost(ghost())).resolves.toBeUndefined();
  });
});
