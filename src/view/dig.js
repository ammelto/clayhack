// The level is one slab of clay on the sculptors' table, and whatever has been found of it is dug into the top. This says how each square is cut.
// No three.js here, so it can be tested alone. slab.js makes the clay of it.
//
// Clay that nobody has dug is as high everywhere, whether the hero has looked at it or not: it never sinks to promise a way on, and never rises to
// take one back. What the player needs to see is where they have not looked yet, and that is only in how it is finished. Rock the hero has looked at
// beside a floor is a finished wall: cut clean, with courses pressed into it and a rolled rim. Where nobody has looked the clay is raw (`rawAt`): the
// skin of the slab, its rim still being pinched open by a thumb, press beside press, as a pot is. That says where to look, never what is there: NetHack shows a hidden
// passage as rock, so it is finished too. Only against the walls of a room is the slab drawn up a little, and lapped over their edge, so that the room does not look cut out of it (slab.js).
// From inside there is clay only where rock has been seen, and where nobody has looked it is dark.
import { COLS, ROWS } from '../protocol.js';
import { WELL } from '../models/form/way.js';
import { terrainFor } from '../models/registry.js';

export const TOP = 1.25, INSIDE = 1.5, BOTTOM = -0.95;      // how high the slab is, from above and from inside, and where the table is. Floors are at 0
export const EDGE = { x0: -2.2, x1: 81.2, z0: -1.8, z1: 22.6, round: 1, bevel: 0.42 };
export const COURSE = 0.7, HALF = 0.38;      // how much higher walls are than one block, so that they stand clear of the clay; and those that must not hide the floor behind them
// The clay on the near side of a floor starts low and climbs away from it, less steeply than the camera looks down: so it hides next to nothing.
export const LIP = 0.385, LOW_LIP = 0.3, CLIMB = 0.95;
export const SEAM = -0.13; const FOOT = -0.2, BED = -0.26;      // how deep the clay is dug: under floors, where it shows between the tiles, under walls and under liquids

const soft = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const blank = (t) => !t || !!t.unknown || t.sym === 'S_stone';
const raised = (t) => !blank(t) && !!terrainFor(t.sym).raised, floor = (t) => !blank(t) && !terrainFor(t.sym).raised;

// What the clay does at a square: null where it has not been touched, or { floor: whether it is dug for something to stand in, deep: how far down,
// lip: how high the clay on its near side starts, or null when it need not duck }. `at(x, y)` is the square as the player knows it, as terrain.js keeps it.
export function cutOf(x, y, at, inside = false) {
  const c = at(x, y), t = c?.terrain;
  if (blank(t)) return c?.stood || (inside && (!t || t.unknown)) ? { floor: true, deep: c?.stood ? -0.02 : SEAM, lip: inside ? null : LIP } : null;      // somebody is in the rock: it gives way around them, or they would be lost to sight
  if (raised(t)) return { floor: false, deep: FOOT, lip: !inside && lowAt(x, y, at) ? LOW_LIP : null };
  const { sunk, liquid, hole } = terrainFor(t.sym); return { floor: true, deep: hole ? WELL : sunk || liquid ? BED : SEAM, lip: inside ? null : LIP };
}
// Whether the clay of this square is raw: nobody has looked at it yet, and there is a floor beside it that may lead there. A door only leads straight on.
export function rawAt(x, y, at) {
  const c = at(x, y); if (x < 1 || y < 0 || x >= COLS || y >= ROWS || (c && !c.terrain.unknown) || c?.thing || c?.stood) return false;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = i || j ? at(x + i, y + j)?.terrain : null; if (t && floor(t) && !terrainFor(t.sym).liquid && !(i && j && /door$/.test(t.sym))) return true; }
  return false;
}
// A wall between the camera and a floor is cut low, so nobody hides behind it.
export const lowAt = (x, y, at) => floor(at(x, y - 1)?.terrain);
// When the camera goes round the hero (stage.js) other walls are in front. SIDES: the four sides of a square, as steps on the map, and nearOf(angle) is how much each of them is the near one, from 0 to 1:
// what is in front of a floor sinks as one comes round to it. With the camera where it is as a rule only the south side is near.
export const SIDES = [[0, 1], [0, -1], [1, 0], [-1, 0]], SOUTH = [1, 0, 0, 0];
export const nearOf = (angle) => SIDES.map(([i, j]) => soft((i * Math.sin(angle) + j * Math.cos(angle) - 0.3) / 0.36));
// How much a wall has to be out of the way then, from 0 to 1, and how high it is, as a part of its whole height, when it is.
export function sunkOf(x, y, at, near) { let most = 0; SIDES.forEach(([i, j], n) => { if (near[n] > most && floor(at(x - i, y - j)?.terrain)) most = near[n]; }); return most; }
export const leftOf = (x, y, at) => (floor(at(x, y - 1)?.terrain) && floor(at(x, y + 1)?.terrain)) || (floor(at(x - 1, y)?.terrain) && floor(at(x + 1, y)?.terrain)) ? 0.55 : 0.33;
export const besideFloor = (x, y, at) => SIDES.some(([i, j]) => floor(at(x + i, y + j)?.terrain));
// How much is built on top of a block of wall. One with a floor on both sides is all that parts them, so it is a little higher than others that
// are cut low. Whoever goes through a wall is not to be lost behind it.
export function courseOf(x, y, at) {
  const c = at(x, y); if (!c || !raised(c.terrain) || terrainFor(c.terrain.sym).forms !== 'walls' || c.stood) return 0;
  return !lowAt(x, y, at) ? COURSE : floor(at(x, y + 1)?.terrain) ? HALF : 0;
}

// How high the clay stands at a place, leaving out what fingers did to it. slab.js has the same in its shader, and tablet.js makes the small slabs with it.
// near: which sides are the near ones, if the camera is not where it is as a rule.
export const heightAt = (x, z, at, inside = false, near = SOUTH) => heightFrom(x, z, (a, b) => cutOf(a, b, at, inside), inside ? INSIDE : TOP, near);
// The same, where cut(x, y) is what cutOf says of a square, and `most` how high the slab is.
export function heightFrom(x, z, cut, most, near = SOUTH) {
  const X = Math.round(x), Z = Math.round(z), me = cut(X, Z); if (me) return me.deep; let top = most, k, far = 9;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const c = cut(X + i, Z + j); if (!c) continue; const a = x - X - i, b = z - Z - j, u = Math.abs(a), v = Math.abs(b);
    if (c.lip !== null) SIDES.forEach(([p, q], n) => { if (!near[n]) return; const out = p * a + q * b, along = p ? v : u, low = c.lip + CLIMB * Math.max(0, out - 0.5) + 14 * Math.max(0, 0.5 - out) + (c.floor ? 3.5 : 4.5) * Math.max(0, along - 0.5); top = Math.min(top, most + (low - most) * near[n]); });
    if (c.floor && Math.abs(j) < 3 && Math.abs(i) < 3) far = Math.min(far, Math.hypot(Math.max(0, u - 0.38), Math.max(0, v - 0.38)));
  }
  k = soft((far - 0.1) / 0.24); return SEAM + (top - SEAM) * k;
}
