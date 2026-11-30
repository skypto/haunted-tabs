// Archive actions (extension pages). Archive saves FIRST, then closes the tab, so a failed save
// never loses a tab. Entries are never deleted here: Resurrect only opens the URL.
import { duplicateKey, type GhostTab } from '../lib/ghosts';
import { addToArchive, makeArchiveEntry, removeFromArchive } from '../lib/archive';
import { getStored, setStored, type ArchiveEntry } from '../lib/storage';

const KEY = 'archive';

export async function loadArchive(): Promise<ArchiveEntry[]> {
  const list = await getStored<ArchiveEntry[]>(KEY, []);
  return [...list].sort((a, b) => b.archivedAt - a.archivedAt);
}

export async function archiveGhost(
  g: GhostTab,
  summary: string,
  now = Date.now(),
  id: string = crypto.randomUUID(),
): Promise<ArchiveEntry> {
  const entry = makeArchiveEntry(g, summary, now, id);
  await setStored(KEY, addToArchive(await getStored<ArchiveEntry[]>(KEY, []), entry));
  if (typeof chrome !== 'undefined' && chrome.tabs?.remove) {
    try {
      await chrome.tabs.remove(g.id);
    } catch {
      /* the tab is already gone; the entry is saved either way */
    }
  }
  return entry;
}

/** Removes ONE entry by id (user action, after confirmation). Returns it so the UI can offer Undo. */
export async function removeArchived(id: string): Promise<ArchiveEntry | null> {
  const { list, removed } = removeFromArchive(await getStored<ArchiveEntry[]>(KEY, []), id);
  if (removed) await setStored(KEY, list);
  return removed;
}

/** Puts a just-removed entry back (the Undo after Remove). */
export async function restoreArchived(entry: ArchiveEntry): Promise<void> {
  await setStored(KEY, addToArchive(await getStored<ArchiveEntry[]>(KEY, []), entry));
}

/**
 * Resurrect: if the same page is already open (same duplicateKey) focus that tab, otherwise open a
 * new one. Repeated clicks therefore never pile up duplicate tabs. The archive entry always stays.
 */
export async function resurrectArchived(entry: ArchiveEntry): Promise<'focused' | 'opened'> {
  if (typeof chrome === 'undefined' || !chrome.tabs) return 'opened';
  const key = duplicateKey(entry.url);
  const open = chrome.tabs.query ? await chrome.tabs.query({}) : [];
  const existing = open.find((t) => t.id !== undefined && t.url && duplicateKey(t.url) === key);
  if (existing?.id !== undefined) {
    await chrome.tabs.update(existing.id, { active: true });
    if (existing.windowId !== undefined && chrome.windows?.update) await chrome.windows.update(existing.windowId, { focused: true });
    return 'focused';
  }
  if (chrome.tabs.create) await chrome.tabs.create({ url: entry.url });
  return 'opened';
}
