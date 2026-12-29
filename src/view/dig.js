// The level is one slab of clay on the sculptors' table, and whatever has been found of it is dug into the top. This says how each square is cut.
// No three.js here, so it can be tested alone. slab.js makes the clay of it.
//
// From above, clay that nobody has dug is the same everywhere, whether the hero has looked at that rock or never been near: so it says nothing
// about what is still to be found. From inside there is clay only where rock has been seen, and where nobody has looked it is dark.
import { terrainFor } from '../models/registry.js';

export const TOP = 1.25, INSIDE = 1.5, BOTTOM = -0.95;      // how high the slab is, from above and from inside, and where the table is. Floors are at 0
export const EDGE = { x0: -2.2, x1: 81.2, z0: -1.8, z1: 22.6, round: 1, bevel: 0.42 };
export const COURSE = 0.7, HALF = 0.38;      // how much higher walls are than one block, so that they stand clear of the clay; and those that must not hide the floor behind them
// The clay on the near side of a floor starts low and climbs away from it, less steeply than the camera looks down: so it hides next to nothing.
export const LIP = 0.42, LOW_LIP = 0.2, CLIMB = 0.95;
export const SEAM = -0.13; const FOOT = -0.2, BED = -0.26;      // how deep the clay is dug: under floors, where it shows between the tiles, under walls and under liquids

export const blank = (t) => !t || !!t.unknown || t.sym === 'S_stone';
const raised = (t) => !blank(t) && !!terrainFor(t.sym).raised, floor = (t) => !blank(t) && !terrainFor(t.sym).raised;

// What the clay does at a square: null where it has not been touched, or { floor: whether it is dug for something to stand in, deep: how far down,
// lip: how high the clay on its near side starts, or null when it need not duck }. `at(x, y)` is the square as the player knows it, as terrain.js keeps it.
export function cutOf(x, y, at, inside = false) {
  const c = at(x, y), t = c?.terrain;
  if (blank(t)) return c?.stood || (inside && (!t || t.unknown)) ? { floor: true, deep: c?.stood ? -0.02 : SEAM, lip: inside ? null : LIP } : null;      // somebody is in the rock: it gives way around them, or they would be lost to sight
  if (raised(t)) return { floor: false, deep: FOOT, lip: !inside && lowAt(x, y, at) ? LOW_LIP : null };
  const { sunk, liquid } = terrainFor(t.sym); return { floor: true, deep: sunk || liquid ? BED : SEAM, lip: inside ? null : LIP };
}
// A wall between the camera and a floor is cut low, so nobody hides behind it.
export const lowAt = (x, y, at) => floor(at(x, y - 1)?.terrain);
// How much is built on top of a block of wall. One with a floor on both sides is all that parts them, so it is a little higher than others that
// are cut low. Whoever goes through a wall is not to be lost behind it.
export function courseOf(x, y, at) {
  const c = at(x, y); if (!c || !raised(c.terrain) || terrainFor(c.terrain.sym).forms !== 'walls' || c.stood) return 0;
  return !lowAt(x, y, at) ? COURSE : floor(at(x, y + 1)?.terrain) ? HALF : 0;
}

// How high the clay stands at a place, leaving out what fingers did to it. slab.js has the same in its shader, and tablet.js makes the map in the corner with it.
const soft = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const heightAt = (x, z, at, inside = false) => heightFrom(x, z, (a, b) => cutOf(a, b, at, inside), inside ? INSIDE : TOP);
// The same, where cut(x, y) is what cutOf says of a square and `most` how high the slab is.
export function heightFrom(x, z, cut, most) {
  const X = Math.round(x), Z = Math.round(z), me = cut(X, Z); if (me) return me.deep; let top = most, k = 1;
  for (let j = -3; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const c = cut(X + i, Z + j); if (!c) continue; const u = Math.abs(x - X - i), v = z - Z - j;
    if (c.lip !== null) top = Math.min(top, c.lip + CLIMB * Math.max(0, v - 0.5) + 14 * Math.max(0, 0.5 - v) + (c.floor ? 3.5 : 14) * Math.max(0, u - 0.5));
    if (c.floor && j > -3) k = Math.min(k, soft((Math.hypot(Math.max(0, u - 0.38), Math.max(0, Math.abs(v) - 0.38)) - 0.1) / 0.24));
  }
  return SEAM + (top - SEAM) * k;
}
