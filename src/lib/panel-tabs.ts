// Side panel tabs. Pure, so tab order, default and keyboard movement are testable.
export type PanelTab = 'ghosts' | 'seance' | 'graveyard';
export const PANEL_TABS: { id: PanelTab; label: string }[] = [
  { id: 'ghosts', label: 'Ghosts' },
  { id: 'seance', label: 'Séance' },
  { id: 'graveyard', label: 'Graveyard' },
];
export const DEFAULT_TAB: PanelTab = 'ghosts';

/** Unknown or missing values fall back to Ghosts. 'haunted' is the old name of the first tab and still works. */
export function parseTab(value: string | null | undefined): PanelTab {
  if (value === 'haunted') return 'ghosts';
  return PANEL_TABS.find((t) => t.id === value)?.id ?? DEFAULT_TAB;
}
/** Arrow / Home / End keys move between tabs (wrapping), as the ARIA tabs pattern expects. */
export function moveTab(current: PanelTab, key: string): PanelTab | null {
  const i = PANEL_TABS.findIndex((t) => t.id === current);
  const n = PANEL_TABS.length;
  if (key === 'ArrowRight') return PANEL_TABS[(i + 1) % n].id;
  if (key === 'ArrowLeft') return PANEL_TABS[(i - 1 + n) % n].id;
  if (key === 'Home') return PANEL_TABS[0].id;
  if (key === 'End') return PANEL_TABS[n - 1].id;
  return null;
}
