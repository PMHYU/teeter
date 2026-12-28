/** Every fact category. Add a file in this folder and list it here. */
import type { FactCategory } from '../facts';
import area from './area';
import built from './built';
import depth from './depth';
import diameter from './diameter';
import elements from './elements';
import faster from './faster';
import founded from './founded';
import heavier from './heavier';
import invented from './invented';
import islands from './islands';
import lifespan from './lifespan';
import melting from './melting';
import movies from './movies';
import music from './music';
import peaks from './peaks';
import people from './people';
import released from './released';
import rivers from './rivers';
import space from './space';
import stadiums from './stadiums';
import taller from './taller';
import vehicles from './vehicles';

export const CATEGORIES: FactCategory[] = [
  released, taller, area, people, faster, heavier, lifespan, founded, invented, movies, built,
  elements, space, music, peaks, rivers, islands, depth, melting, diameter, vehicles, stadiums,
];
