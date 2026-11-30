// The archive list, kept in step with chrome.storage (the Graveyard tab and its count).
import { useCallback, useEffect, useState } from 'react';
import { loadArchive } from '../chrome/archive';
import type { ArchiveEntry } from '../lib/storage';

export function useArchive(): { archive: ArchiveEntry[]; reload: () => Promise<void> } {
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const reload = useCallback(async () => setArchive(await loadArchive()), []);
  useEffect(() => {
    void reload();
    // Web demo: the in-memory store announces changes with a page event instead of chrome.storage.onChanged.
    const onPage = (e: Event) => { if ((e as CustomEvent<{ key: string }>).detail?.key === 'archive') void reload(); };
    window.addEventListener('ht-storage', onPage);
    const onChange = (changes: Record<string, unknown>) => { if ('archive' in changes) void reload(); };
    const hasChrome = typeof chrome !== 'undefined' && Boolean(chrome.storage?.onChanged);
    if (hasChrome) chrome.storage.onChanged.addListener(onChange);
    return () => {
      window.removeEventListener('ht-storage', onPage);
      if (hasChrome) chrome.storage.onChanged.removeListener(onChange);
    };
  }, [reload]);
  return { archive, reload };
}
