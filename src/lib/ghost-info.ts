// Names and definitions for ghost types and haunt levels. One source for the cards, filters,
// the quick guide in Settings and the tests. Definitions match .kiro/specs R2.
import type { GhostTab, GhostType } from './ghosts';

export type HauntLevel = GhostTab['hauntLevel'];
export const TYPE_ORDER: GhostType[] = ['wraith', 'specter', 'poltergeist', 'shade'];

export const TYPE_INFO: Record<GhostType, { label: string; plural: string; card: string; definition: string }> = {
  specter: { label: 'Specter', plural: 'Specters', card: 'Specter — duplicate', definition: 'A duplicate: the same page is open in more than one tab (fragments, trailing slashes, www, http/https and tracking parameters are ignored).' },
  poltergeist: { label: 'Poltergeist', plural: 'Poltergeists', card: 'Poltergeist — noisy', definition: 'A tab that is playing audio right now.' },
  shade: { label: 'Shade', plural: 'Shades', card: 'Shade — pinned & forgotten', definition: 'A pinned tab you have not touched for more than 7 days.' },
  wraith: { label: 'Wraith', plural: 'Wraiths', card: 'Wraith', definition: 'Any other neglected tab: the default type when a tab is not a Specter, Poltergeist or Shade.' },
};
/** Precedence when a tab fits more than one type. */
export const TYPE_PRECEDENCE = 'Specter, then Poltergeist, then Shade, then Wraith.';

export const LEVEL_INFO: Record<HauntLevel, { label: string; range: string; barColour: string }> = {
  possessed: { label: 'Possessed', range: '80–100', barColour: 'red' },
  haunted: { label: 'Haunted', range: '55–79', barColour: 'orange' },
  eerie: { label: 'Eerie', range: '30–54', barColour: 'amber' },
  calm: { label: 'Calm', range: '0–29', barColour: 'green' },
};
export const LEVEL_ORDER: HauntLevel[] = ['possessed', 'haunted', 'eerie', 'calm'];
