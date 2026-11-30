// Archive entries. Pure. The entry stores the summary already shown on the card;
// nothing is generated or invented here.
import type { GhostTab } from './ghosts';
import type { ArchiveEntry } from './storage';

const MAX_SUMMARY = 200;

export function makeArchiveEntry(g: GhostTab, summary: string, now: number, id: string): ArchiveEntry {
  return {
    id,
    title: g.title.trim() || 'Untitled tab',
    url: g.url,
    domain: g.domain,
    summary: summary.trim().slice(0, MAX_SUMMARY),
    archivedAt: now,
  };
}
/** Removes exactly one entry by id. Every other entry is returned untouched and in order. */
export function removeFromArchive(list: ArchiveEntry[], id: string): { list: ArchiveEntry[]; removed: ArchiveEntry | null } {
  const removed = list.find((e) => e.id === id) ?? null;
  return { list: removed ? list.filter((e) => e.id !== id) : list, removed };
}
/** Newest first. Never drops an existing entry. */
export function addToArchive(list: ArchiveEntry[], entry: ArchiveEntry): ArchiveEntry[] {
  return [entry, ...list.filter((e) => e.id !== entry.id)];
}
