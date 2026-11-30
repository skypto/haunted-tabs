// Intensity + effects-off state, shared by the popup and the side panel.
// Stored in the `settings` object; changing it never touches ghost data, order or actions.
import { useCallback, useEffect, useState } from 'react';
import { getSettings, saveSettings } from '../lib/storage';
import { INTENSITIES, type Intensity } from '../lib/haunt-visuals';

export interface HauntState {
  intensity: Intensity;
  effects: boolean;
  setIntensity: (i: Intensity) => void;
  setEffects: (on: boolean) => void;
}

/** Outside the extension (web preview, screenshots) the URL can preset the look: ?intensity=calm&effects=off */
function presetFromUrl(): { intensity?: Intensity; effects?: boolean } {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) return {};
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const i = q.get('intensity') as Intensity | null;
  return {
    intensity: i && INTENSITIES.includes(i) ? i : undefined,
    effects: q.has('effects') ? q.get('effects') !== 'off' : undefined,
  };
}

export function useHaunt(): HauntState {
  const [intensity, setI] = useState<Intensity>('spooky');
  const [effects, setE] = useState(true);

  useEffect(() => {
    const load = async () => {
      const s = await getSettings();
      const p = presetFromUrl();
      setI(p.intensity ?? s.intensity);
      setE(p.effects ?? s.effectsEnabled);
    };
    void load();
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    // The popup and side panel are separate windows; keep them in step.
    const onChange = (changes: Record<string, unknown>) => { if ('settings' in changes) void load(); };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, []);

  const setIntensity = useCallback((i: Intensity) => { setI(i); void saveSettings({ intensity: i }); }, []);
  const setEffects = useCallback((on: boolean) => { setE(on); void saveSettings({ effectsEnabled: on }); }, []);
  return { intensity, effects, setIntensity, setEffects };
}
