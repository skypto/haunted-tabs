// What each ghost icon looks like, as data: a type accessory plus a face by haunt level.
// GhostIcon.tsx draws it; this module is pure so the mapping is tested.
import type { GhostType } from './ghosts';
import type { HauntLevel } from './ghost-info';

export type Accessory = 'wisp' | 'twin' | 'jolt' | 'pin';
export type Face = 'smile' | 'wide' | 'hollow' | 'possessed';
export interface IconSpec { accessory: Accessory; face: Face; glow: 'none' | 'orange' | 'red'; tilt: boolean; dark: boolean }

const ACCESSORY: Record<GhostType, Accessory> = { wraith: 'wisp', specter: 'twin', poltergeist: 'jolt', shade: 'pin' };
const FACE: Record<HauntLevel, Face> = { calm: 'smile', eerie: 'wide', haunted: 'hollow', possessed: 'possessed' };

export function ghostIconSpec(type: GhostType, level: HauntLevel): IconSpec {
  return {
    accessory: ACCESSORY[type],
    face: FACE[level],
    glow: level === 'possessed' ? 'red' : level === 'haunted' ? 'orange' : 'none',
    tilt: type === 'poltergeist',
    dark: type === 'shade',
  };
}
