// What the side panel remembers between openings (R20) and the display density (R19).
// Pure: loading validates whatever was stored, so a bad or old value can never break the panel.
// Deliberately NOT remembered: the search text (coming back to a filtered list is confusing) and
// whether Settings is open.
import type { GhostType } from './ghosts';
import { LEVEL_ORDER, TYPE_ORDER, type HauntLevel } from './ghost-info';
import { DEFAULT_TAB, parseTab, type PanelTab } from './panel-tabs';

export type FilterValue = 'all' | GhostType;
export type Density = 'comfortable' | 'compact';
export interface PanelState {
  tab: PanelTab;
  filter: FilterValue;
  /** Score-band groups the user opened (true) or collapsed (false). Missing = the default rule. */
  open: Partial<Record<HauntLevel, boolean>>;
  density: Density;
}
export const PANEL_STATE_KEY = 'panelState';
export const DEFAULT_PANEL_STATE: PanelState = { tab: DEFAULT_TAB, filter: 'all', open: {}, density: 'comfortable' };

export function normalizePanelState(raw: unknown): PanelState {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const openRaw = (o.open && typeof o.open === 'object' ? o.open : {}) as Record<string, unknown>;
  const open: PanelState['open'] = {};
  for (const l of LEVEL_ORDER) if (typeof openRaw[l] === 'boolean') open[l] = openRaw[l] as boolean;
  const filter = o.filter === 'all' || TYPE_ORDER.includes(o.filter as GhostType) ? (o.filter as FilterValue) : 'all';
  return {
    tab: parseTab(typeof o.tab === 'string' ? o.tab : null),
    filter,
    open,
    density: o.density === 'compact' ? 'compact' : 'comfortable',
  };
}
