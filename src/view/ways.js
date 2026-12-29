// Where the hero can go from a hallway or a doorway, for the arrows pressed into the floor there. In a room the floor says it already.
// No three.js here, so it can be tested alone. It goes by what the player has seen, never by what the engine knows: `at(x, y)` is the square as
// terrain.js keeps it.
import { blank } from './dig.js';
import { terrainFor } from '../models/registry.js';

const NARROW = /corr$|door$/, SHUT = /pool|water|lava|tree|bars|cdbridge$/, DOOR = /^S_[vh][oc]door$/;      // nobody goes through a real door at a slant; an empty doorway is not one
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const open = (c) => !!c && !blank(c.terrain) && !terrainFor(c.terrain.sym).raised && !SHUT.test(c.terrain.sym) && c.thing?.name !== 'boulder';
// Returns [[dx, dy]]. `straight`: this one cannot go at a slant at all.
export function waysFrom(x, y, at, straight = false) {
  const here = at(x, y); if (!here || !NARROW.test(here.terrain.sym)) return []; const door = DOOR.test(here.terrain.sym);
  return RING.filter(([dx, dy]) => { const c = at(x + dx, y + dy); return open(c) && !(dx && dy && (straight || door || DOOR.test(c.terrain.sym))); });
}
// The arrows as marks for worked.js, `k` of the way pressed in.
// The one straight up the map lies further off, or the hero would stand in front of it.
export const arrows = (x, y, ways, k = 1) => ways.map(([dx, dy]) => ({ kind: 'way', x: x + dx * 0.8, z: y + dy * (!dx && dy < 0 ? 1.22 : 0.8), turn: Math.atan2(dx, dy), w: 0.17, l: 0.15, deep: 0.036 * k, color: 0xf3dfc0, mix: 0.55 * k, seed: 0 }));
