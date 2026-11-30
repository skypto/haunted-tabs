// The archive list, kept in step with chrome.storage (the Graveyard tab and its count).
import { useCallback, useEffect, useState } from 'react';
import { loadArchive } from '../chrome/archive';
import type { ArchiveEntry } from '../lib/storage';

export function useArchive(): { archive: ArchiveEntry[]; reload: () => Promise<void> } {
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const reload = useCallback(async () => setArchive(await loadArchive()), []);
  useEffect(() => {
    void reload();
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    const onChange = (changes: Record<string, unknown>) => { if ('archive' in changes) void reload(); };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, [reload]);
  return { archive, reload };
}
