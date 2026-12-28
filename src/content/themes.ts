import type { CallCatId } from './callIt';

/** Today's theme steers which CALL IT facts come up. Everyone gets the same one. */
export type ThemeId = string;
export type ItemTag = string;

export interface ThemePool {
  cat: CallCatId;
  /** Only items with one of these tags (all items if omitted). */
  tags?: ItemTag[];
}

export interface Theme {
  id: ThemeId;
  name: string;
  pools: ThemePool[] | null; // null = everything
}

/** Daily order: neighbours never share a feel (nature, culture, tech, ...). */
export const THEMES: Theme[] = [
  { id: 'mixed', name: 'Mixed', pools: null },
  { id: 'gaming', name: 'Gaming', pools: [{ cat: 'released', tags: ['game', 'console'] }] },
  { id: 'earth', name: 'Planet Earth', pools: [{ cat: 'area' }, { cat: 'people' }, { cat: 'peaks' }, { cat: 'rivers' }, { cat: 'islands' }, { cat: 'depth' }] },
  { id: 'screen', name: 'Screen & Sound', pools: [{ cat: 'movies' }, { cat: 'music' }] },
  { id: 'wild', name: 'The Wild', pools: [{ cat: 'faster' }, { cat: 'heavier' }, { cat: 'lifespan' }] },
  { id: 'internet', name: 'The Internet', pools: [{ cat: 'released', tags: ['app', 'device'] }, { cat: 'founded', tags: ['tech'] }] },
  { id: 'skylines', name: 'Skylines', pools: [{ cat: 'taller', tags: ['building'] }, { cat: 'built' }, { cat: 'stadiums' }] },
  { id: 'space', name: 'Space', pools: [{ cat: 'space' }, { cat: 'diameter' }] },
  { id: 'brands', name: 'Brands', pools: [{ cat: 'founded' }] },
  { id: 'science', name: 'Science', pools: [{ cat: 'elements' }, { cat: 'melting' }, { cat: 'invented' }] },
  { id: 'speed', name: 'Top Speed', pools: [{ cat: 'vehicles' }, { cat: 'faster' }] },
];

export function themeById(id: string | null | undefined): Theme | undefined {
  return THEMES.find((t) => t.id === id);
}

/** Deterministic daily rotation: consecutive days never share a theme. */
export function themeFor(day: number): Theme {
  const n = THEMES.length;
  return THEMES[((Math.floor(day) % n) + n) % n];
}
