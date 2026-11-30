import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scoreTab, type GhostTab, type RawTabInput } from '../src/lib/ghosts';
import { addToArchive, makeArchiveEntry, removeFromArchive } from '../src/lib/archive';
import fc from 'fast-check';
import { archiveGhost, loadArchive, removeArchived, restoreArchived, resurrectArchived } from '../src/chrome/archive';

const now = Date.now();
function ghost(over: Partial<RawTabInput> = {}): GhostTab {
  const t: RawTabInput = { id: 7, title: 'How to prune roses', url: 'https://www.gardenersworld.com/prune?x=1', pinned: false, audible: false, lastAccessed: now - 48 * 3_600_000, windowId: 1, ...over };
  return scoreTab(t, [t], now);
}

/** Minimal chrome stub: in-memory storage plus recorded tab calls, in call order. */
function stubChrome(opts: { failSet?: boolean } = {}) {
  const store: Record<string, unknown> = {};
  const calls: string[] = [];
  vi.stubGlobal('chrome', {
    storage: { local: {
      get: async (k: string) => ({ [k]: store[k] }),
      set: async (o: Record<string, unknown>) => { if (opts.failSet) throw new Error('quota'); calls.push('set'); Object.assign(store, o); },
    } },
    tabs: {
      remove: vi.fn(async (id: number) => { calls.push(`remove:${id}`); }),
      create: vi.fn(async (p: { url: string }) => { calls.push(`create:${p.url}`); }),
    },
  });
  return { store, calls, tabs: (globalThis as unknown as { chrome: { tabs: { remove: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> } } }).chrome.tabs };
}
afterEach(() => vi.unstubAllGlobals());

describe('makeArchiveEntry / addToArchive (pure)', () => {
  it('stores exactly {id,title,url,domain,summary,archivedAt} from the ghost and the shown summary', () => {
    const e = makeArchiveEntry(ghost(), 'Guide — going stale.', 123, 'id-1');
    expect(e).toEqual({ id: 'id-1', title: 'How to prune roses', url: 'https://www.gardenersworld.com/prune?x=1', domain: 'gardenersworld.com', summary: 'Guide — going stale.', archivedAt: 123 });
  });
  it('empty title becomes "Untitled tab" and the summary is capped', () => {
    const e = makeArchiveEntry(ghost({ title: '  ' }), 'x'.repeat(500), 1, 'i');
    expect(e.title).toBe('Untitled tab');
    expect(e.summary.length).toBe(200);
  });
  it('adds newest first and never drops existing entries', () => {
    const a = makeArchiveEntry(ghost({ id: 1 }), 's', 1, 'a');
    const b = makeArchiveEntry(ghost({ id: 2 }), 's', 2, 'b');
    expect(addToArchive([a], b).map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('archiveGhost (Archive button)', () => {
  beforeEach(() => { stubChrome(); });
  it('saves to chrome.storage.local `archive`, then closes the tab', async () => {
    const { store, calls, tabs } = stubChrome();
    const g = ghost();
    const entry = await archiveGhost(g, 'Guide — going stale.', 555, 'fixed-id');
    expect(store.archive).toEqual([entry]);
    expect(entry).toMatchObject({ id: 'fixed-id', title: g.title, url: g.url, domain: 'gardenersworld.com', summary: 'Guide — going stale.', archivedAt: 555 });
    expect(tabs.remove).toHaveBeenCalledWith(7);
    expect(calls).toEqual(['set', 'remove:7']); // saved BEFORE the tab was closed
  });
  it('if saving fails the tab is NOT closed', async () => {
    const { tabs } = stubChrome({ failSet: true });
    await expect(archiveGhost(ghost(), 's')).rejects.toThrow('quota');
    expect(tabs.remove).not.toHaveBeenCalled();
  });
  it('archiving a second tab keeps the first; the Graveyard lists both, newest first ("Archived (2)")', async () => {
    stubChrome();
    await archiveGhost(ghost({ id: 1, title: 'First' }), 's1', 100, 'a');
    await archiveGhost(ghost({ id: 2, title: 'Second' }), 's2', 200, 'b');
    const list = await loadArchive();
    expect(list.map((e) => e.title)).toEqual(['Second', 'First']);
    expect(list).toHaveLength(2);
  });
  it('a tab that is already gone does not lose the entry', async () => {
    const { store, tabs } = stubChrome();
    tabs.remove.mockRejectedValueOnce(new Error('No tab with id'));
    await archiveGhost(ghost(), 's', 1, 'a');
    expect(store.archive).toHaveLength(1);
  });
});

describe('Graveyard listing and Resurrect', () => {
  it('an empty archive lists nothing ("Archived (0)")', async () => {
    stubChrome();
    expect(await loadArchive()).toEqual([]);
  });
  it('Resurrect opens the archived URL in a new tab and keeps the entry', async () => {
    const { store, tabs } = stubChrome();
    const entry = await archiveGhost(ghost(), 's', 1, 'a');
    await resurrectArchived(entry);
    expect(tabs.create).toHaveBeenCalledWith({ url: entry.url });
    expect(store.archive).toEqual([entry]); // not deleted
    expect(await loadArchive()).toHaveLength(1);
  });
});

describe('Remove an archive entry', () => {
  const entries = ['a', 'b', 'c'].map((id, i) => makeArchiveEntry(ghost({ id: i + 1, title: `T${id}` }), `s${id}`, 100 + i, id));

  it('removes exactly the one entry and keeps the others untouched, in order', () => {
    const { list, removed } = removeFromArchive(entries, 'b');
    expect(removed?.id).toBe('b');
    expect(list).toEqual([entries[0], entries[2]]);
  });
  it('an unknown id removes nothing', () => {
    const { list, removed } = removeFromArchive(entries, 'zzz');
    expect(removed).toBeNull();
    expect(list).toBe(entries);
  });
  it('property: removing one id never changes any other entry', () => {
    fc.assert(fc.property(fc.uniqueArray(fc.string({ minLength: 1, maxLength: 6 }), { minLength: 1, maxLength: 8 }), fc.nat(7), (ids, pick) => {
      const list = ids.map((id, i) => makeArchiveEntry(ghost({ id: i + 1 }), 's', i, id));
      const target = ids[pick % ids.length];
      const { list: after } = removeFromArchive(list, target);
      return after.length === list.length - 1 && after.every((e) => e.id !== target) && list.filter((e) => e.id !== target).every((e, i) => after[i] === e);
    }));
  });

  it('removeArchived deletes only that entry from storage, closes no tabs, and returns it for Undo', async () => {
    const { store, tabs } = stubChrome();
    await archiveGhost(ghost({ id: 1, title: 'One' }), 's1', 100, 'one');
    await archiveGhost(ghost({ id: 2, title: 'Two' }), 's2', 200, 'two');
    tabs.remove.mockClear();
    const removed = await removeArchived('one');
    expect(removed?.title).toBe('One');
    expect((store.archive as { id: string }[]).map((e) => e.id)).toEqual(['two']);
    expect(tabs.remove).not.toHaveBeenCalled();
    expect(tabs.create).not.toHaveBeenCalled();
  });
  it('removeArchived with an unknown id leaves storage alone', async () => {
    const { store } = stubChrome();
    await archiveGhost(ghost(), 's', 1, 'a');
    expect(await removeArchived('nope')).toBeNull();
    expect(store.archive).toHaveLength(1);
  });
  it('Undo (restoreArchived) puts the entry back exactly once, in newest-first order', async () => {
    stubChrome();
    await archiveGhost(ghost({ id: 1, title: 'Old' }), 's', 100, 'old');
    await archiveGhost(ghost({ id: 2, title: 'New' }), 's', 200, 'new');
    const removed = await removeArchived('old');
    await restoreArchived(removed!);
    await restoreArchived(removed!); // a double Undo must not duplicate it
    expect((await loadArchive()).map((e) => e.title)).toEqual(['New', 'Old']);
  });
  it('Resurrect still works and keeps the entry; there is no "clear all" API', async () => {
    const { store } = stubChrome();
    const e = await archiveGhost(ghost(), 's', 1, 'a');
    await resurrectArchived(e);
    expect(store.archive).toHaveLength(1);
    const api = await import('../src/chrome/archive');
    expect(Object.keys(api).filter((k) => /clear|removeAll|deleteAll/i.test(k))).toEqual([]);
  });
});

describe('Resurrect never piles up duplicate tabs', () => {
  type Open = { id: number; url: string; windowId: number };
  function stubWithOpenTabs(open: Open[]) {
    const store: Record<string, unknown> = {};
    const tabs = {
      query: vi.fn(async () => open),
      update: vi.fn(async () => ({})),
      create: vi.fn(async () => ({})),
      remove: vi.fn(async () => undefined),
    };
    const windows = { update: vi.fn(async () => ({})) };
    vi.stubGlobal('chrome', { storage: { local: { get: async (k: string) => ({ [k]: store[k] }), set: async (o: Record<string, unknown>) => { Object.assign(store, o); } } }, tabs, windows });
    return { store, tabs, windows };
  }
  const entry = makeArchiveEntry(ghost({ url: 'https://example.test/page?id=7' }), 's', 1, 'e1');

  it('page not open -> opens a new tab', async () => {
    const { tabs } = stubWithOpenTabs([{ id: 1, url: 'https://other.test/', windowId: 1 }]);
    expect(await resurrectArchived(entry)).toBe('opened');
    expect(tabs.create).toHaveBeenCalledWith({ url: entry.url });
    expect(tabs.update).not.toHaveBeenCalled();
  });
  it('page already open -> focuses it (tab and window) and opens nothing', async () => {
    const { tabs, windows } = stubWithOpenTabs([{ id: 42, url: 'https://example.test/page?id=7', windowId: 9 }]);
    expect(await resurrectArchived(entry)).toBe('focused');
    expect(tabs.update).toHaveBeenCalledWith(42, { active: true });
    expect(windows.update).toHaveBeenCalledWith(9, { focused: true });
    expect(tabs.create).not.toHaveBeenCalled();
  });
  it('a tracking-parameter / fragment / www variant counts as already open', async () => {
    const { tabs } = stubWithOpenTabs([{ id: 5, url: 'https://www.example.test/page/?id=7&utm_source=mail#top', windowId: 1 }]);
    expect(await resurrectArchived(entry)).toBe('focused');
    expect(tabs.create).not.toHaveBeenCalled();
  });
  it('a different query (a different page) is not treated as open', async () => {
    const { tabs } = stubWithOpenTabs([{ id: 5, url: 'https://example.test/page?id=8', windowId: 1 }]);
    expect(await resurrectArchived(entry)).toBe('opened');
    expect(tabs.create).toHaveBeenCalledTimes(1);
  });
  it('clicking twice with the first result now open: opens once, then focuses', async () => {
    const open: Open[] = [];
    const { tabs } = stubWithOpenTabs(open);
    tabs.create.mockImplementation(async () => { open.push({ id: 100, url: entry.url, windowId: 1 }); return {}; });
    expect(await resurrectArchived(entry)).toBe('opened');
    expect(await resurrectArchived(entry)).toBe('focused');
    expect(await resurrectArchived(entry)).toBe('focused');
    expect(tabs.create).toHaveBeenCalledTimes(1);
  });
  it('the archive entry is untouched by Resurrect', async () => {
    const { store } = stubWithOpenTabs([]);
    await archiveGhost(ghost(), 's', 1, 'keep');
    await resurrectArchived((store.archive as { id: string; url: string }[])[0] as never);
    expect(store.archive).toHaveLength(1);
  });
});
