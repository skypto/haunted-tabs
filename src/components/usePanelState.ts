// Loads and saves the remembered panel state (tab, groups, filter, density) in chrome.storage.local.
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PANEL_STATE, PANEL_STATE_KEY, normalizePanelState, type PanelState } from '../lib/panel-state';
import { getStored, setStored } from '../lib/storage';

export interface PanelStateHook { state: PanelState; ready: boolean; update: (patch: Partial<PanelState>) => void }

export function usePanelState(): PanelStateHook {
  const [state, setState] = useState<PanelState>(DEFAULT_PANEL_STATE);
  const [ready, setReady] = useState(false);
  const latest = useRef(state);

  useEffect(() => {
    void getStored<unknown>(PANEL_STATE_KEY, null).then((raw) => {
      const s = normalizePanelState(raw);
      latest.current = s;
      setState(s);
      setReady(true);
    });
  }, []);

  const update = useCallback((patch: Partial<PanelState>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setState(next);
    void setStored(PANEL_STATE_KEY, next);
  }, []);
  return { state, ready, update };
}
