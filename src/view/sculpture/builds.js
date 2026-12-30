// The ways to build a part of the finished dungeon. The levels of a game are laid out as a diorama, and not one pile: a few of them make a tower, the next lie side by side as one
// deep room, or go down a hillside, or stand round a pit of fire. Which it is comes from the game's own number and from the levels themselves, so that the same game always has the same
// one. Plain numbers only.
//
//   Each gives, in its own place (u to the right, v to the front, y up from the ground it stands on):
//   { floors: [{ s, u, v, turn, F, k, open, back, stack, body }], spots: [{ u, v, turn, w, d, y }], L, R, B, D, more }
//      open: it lies under the sky as part of the land, bent by k (slabs.js), and `back` is how high what is left of a wall behind it is. Otherwise it is one of a pile: the last one before it of the same stack lies on it. spots: level ground it
//      needs besides that, w and d to each side. L, R, B, D: how far it reaches. Where one floor lies before another it is moved so that the way out of the one is over the way into the next
import { halve, wideOf } from './halves.js';
import { BACK, FRONT, HALF, HIGH, REACH, TURRET_AT } from './measures.js';

const MID = (BACK + FRONT) / 2, SIDE = HALF + REACH;
export const PITCH = 2.74, WALL = 0.42;
// least and most: how many levels it takes. floors: how many floors each of them makes, if not one: in a pile every level is cut in two (halves.js).
export const BUILDS = {
  // Half on half, with a round turret whose stairs go up to the topmost.
  tower: { least: 1, most: 2, floors: 2, make: (list, r) => { const p = pile(list, r), back = 0.25 + 0.4 * r(); return { ...p, B: 4.4, more: { ...p.more, mesa: { u: (r() - 0.5) * 2, v: -3.3, w: 2.8 + 1.6 * r(), d: 1.5, y: p.top * back } } }; } },
  // The same, dug into a hill: only its front is to be seen.
  cliff: { least: 1, most: 2, floors: 2, make: (list, r) => { const p = pile(list, r); return { ...p, more: { ...p.more, mesa: { u: p.more.side * 0.5, v: -2.6, w: p.body + REACH + 1.9 + r() * 1.4, d: 3.3, y: p.top + 0.05 } }, L: p.L + 1.6, R: p.R + 1.6, B: 6.2 }; } },
  // The turret in the middle, and the halves of every level to both sides of it, as two wings that are swept back: the map of each is folded where it was cut.
  wings: { least: 1, most: 3, make: (list, r) => {
    const n = list.length, t = 0.16 + 0.3 * r(), floors = list.flatMap((s, i) => halve(s.l.squares, 0, aside(r)).map((half, k) => ({ s: { ...s, half, second: k > 0, wide: wideOf(half.many) }, F: (n - 1 - i) * HIGH, k: 0, open: false, back: 0, stack: half.side }))), reach = {}, spots = [{ u: 0, v: MID, w: 1.2, d: 1.65, y: 0, turn: 0 }];
    for (const e of [-1, 1]) { const mine = floors.filter((f) => f.stack === e), body = Math.max(2, ...mine.map((f) => f.s.wide)), far = body + TURRET_AT - HALF, at = { u: e * far * Math.cos(t), v: -far * Math.sin(t), turn: e * t }; for (const f of mine) Object.assign(f, at, { body }); spots.push({ ...at, w: body + REACH + 0.2, d: 1.62, y: 0 }); reach[e] = far + body + REACH; }
    const most = Math.max(reach[-1], reach[1]); return { floors, top: n * HIGH, spots, L: reach[-1] * Math.cos(t) + 1, R: reach[1] * Math.cos(t) + 1, B: most * Math.sin(t) + 1.6, D: 1.9, more: { turret: { u: 0, side: 1 }, side: 1 } };
  } },
  // Side by side, one behind the other, with walls round them: one deep room without a roof.
  hall: { least: 1, most: 4, make: (list, r) => {
    const n = list.length, k = (r() - 0.5) * 0.07, down = r() < 0.5 ? 0.04 : 0.14 + 0.14 * r(), at = (i) => (i - (n - 1) / 2) * PITCH, floors = list.map((s, i) => ({ s, u: 0, v: at(i) - MID, turn: 0, k, F: 0.1 + (n - 1 - i) * down, open: true, back: 0 })), v0 = at(0) - 1.36 - WALL, v1 = at(n - 1) + 1.36, fort = list.some((s) => s.theme.kind === 'ludios'), bow = 8.7 * k;
    return { floors, spots: [], L: 5.2, R: 5.2, B: -v0 + Math.max(0, -bow), D: v1 + Math.max(0, bow), more: { walls: { v0, v1, k, high: fort ? 1.7 : 2 + 1.1 * r(), fort, thick: WALL, gates: [], gaps: floors.slice(1).map((f) => f.v + MID - PITCH / 2) } } };
  } },
  // Down a hillside, each under the edge of the last.
  steps: { least: 1, most: 5, make: (list, r) => {
    const n = list.length, drop = 0.6 + 0.45 * r(), lean = (r() < 0.5 ? -1 : 1) * (0.02 + 0.05 * r()), pitch = 3.55, k = (r() < 0.5 ? -1 : 1) * (0.04 + 0.05 * r()), us = under(list, 1.9), floors = list.map((s, i) => ({ s, u: us[i], v: (i - (n - 1) / 2) * pitch, turn: n > 1 ? lean * (i % 2 ? 1 : -1) : 0, k, F: 0.05 + (n - 1 - i) * drop, open: true, back: i ? 0 : 0.7 + 0.6 * r() })), wide = HALF + 0.7 + Math.max(...us.map(Math.abs)), bow = 8.7 * k;
    return { floors, spots: [], L: wide, R: wide, B: (n * pitch) / 2 + 0.2 + Math.max(0, -bow), D: (n * pitch) / 2 + 0.2 + Math.max(0, bow), more: {} };
  } },
  // Round a court that is open to the front: a pool, a pit of fire or a paved ring in the middle.
  court: { least: 3, most: 4, make: (list, r) => {
    const n = list.length, flip = r() < 0.5 ? 1 : -1, t = 1.15 + 0.25 * r(), k = 0.07 + 0.04 * r(), seats = [{ u: -6.2 * flip, v: 1.1, turn: t * flip }, { u: 0, v: -4.9, turn: 0 }, ...(n > 3 ? [{ u: 0, v: -8.5, turn: 0 }] : []), { u: 6.2 * flip, v: 1.1, turn: -t * flip }], up = n > 3 ? [0.1, 0.55, 1.5, 0.1] : [0.6, 0.35, 0.05];
    const order = n > 3 ? [2, 1, 0, 3] : [0, 1, 2], floors = list.map((s, i) => ({ s, ...seats[order[i]], k, F: n > 3 ? up[order[i]] : up[i], open: true, back: 0.75 + 0.6 * r() })), kinds = list.map((s) => s.theme.kind), hot = kinds.some((q) => /gehennom|Fire/.test(q)), wet = kinds.some((q) => /garden|deep|Water/.test(q));
    return { floors, spots: [], L: 8.4, R: 8.4, B: n > 3 ? 10.1 : 6.5, D: 5.5, more: { ring: { u: 0, v: 0.75, r: 2.6, kind: hot ? 'lava' : wet ? 'water' : 'plaza' } } };
  } },
  // Each on an island of its own in one lake.
  isles: { least: 1, most: 3, make: (list, r) => {
    const n = list.length, pitch = 4.9, us = under(list, 2.3), flip = r() < 0.5 ? 1 : -1, floors = list.map((s, i) => ({ s, u: us[i], v: (i - (n - 1) / 2) * pitch, turn: 0.07 * (i % 2 ? 1 : -1) * flip, k: (r() < 0.5 ? -1 : 1) * (0.03 + 0.06 * r()), F: 0.15, open: true, back: 0.3 + 0.4 * r() })), hot = list.some((s) => /gehennom|Fire/.test(s.theme.kind)), rx = SIDE + Math.max(...us.map(Math.abs)) + 2, rz = (n * pitch) / 2 + 1.4;
    return { floors, spots: [], L: rx + 0.4, R: rx + 0.4, B: rz + 0.3, D: rz + 0.3, more: { lake: { u: 0, v: 0, rx, rz, y: -0.12, kind: hot ? 'lava' : 'water' } } };
  } },
  // The Planes, on a stair of clouds that goes from side to side.
  clouds: { least: 1, most: 9, make: (list, r) => { const n = list.length, drop = 0.7, pitch = 3.9, flip = r() < 0.5 ? 1 : -1, us = list.map((_, i) => flip * (i % 2 ? 1 : -1) * (1.7 + 0.5 * r())), k = (r() < 0.5 ? -1 : 1) * (0.05 + 0.04 * r()), floors = list.map((s, i) => ({ s, u: us[i], v: (i - (n - 1) / 2) * pitch, turn: 0.15 * flip * (i % 2 ? -1 : 1), k, F: 1.1 + (n - 1 - i) * drop, open: true, back: i ? 0 : 0.6 })); return { floors, spots: floors.map((f) => ({ u: f.u, v: f.v + MID, w: HALF + 0.5, d: 1.6, y: 0, turn: f.turn })), L: SIDE + 2.3, R: SIDE + 2.3, B: (n * pitch) / 2 + 0.9, D: (n * pitch) / 2 + 2.2, more: {} }; } },
};
// Each floor to the side by so much that its way in is under the way out of the one before, as far as `most` allows.
function under(list, most) { const us = [0]; list.slice(1).forEach((s, i) => us.push(us[i] + (list[i].dn ?? 0) - (s.up ?? 0))); const mid = (Math.max(...us) + Math.min(...us)) / 2; for (let i = 0; i < us.length; i++) us[i] = Math.max(-most, Math.min(most, us[i] - mid)); return us; }
const aside = (r) => 40 + Math.round((r() - 0.5) * 16);
// Every level in it is two floors, and the turret stands where they were cut. body: how far the widest of them goes to each side.
function pile(list, r) {
  const side = r() < 0.5 ? -1 : 1, cut = list.flatMap((s) => (s.raw ? [s] : halve(s.l.squares, side, aside(r)).map((half, k) => ({ ...s, half, second: k > 0, wide: wideOf(half.many) })))), body = Math.max(2.3, ...cut.map((s) => s.wide || 0)), high = cut.reduce((a, s) => a + (s.raw ? s.high : HIGH), 0); let y = high; const floors = cut.map((s) => { y -= s.raw ? s.high : HIGH; return { s, u: 0, v: 0, turn: 0, k: 0, F: y, open: false, back: 0, stack: 0, body }; });
  const uT = side * (body + TURRET_AT - HALF), X = body + REACH, far = X + 0.7, near = X + 2.3; return { floors, top: high, body, spots: [{ u: 0, v: MID, w: X + 0.2, d: 1.62, y: 0, turn: 0 }, { u: uT, v: MID, w: 1.15, d: 1.65, y: 0, turn: 0 }], L: side < 0 ? near : far, R: side > 0 ? near : far, B: 1.8, D: 1.8, more: { turret: { u: uT, side }, side } };
}

// What suits what is on a level.
const TASTE = { mines: { cliff: 3, steps: 4, hall: 1, court: 1, wings: 1 }, warren: { cliff: 2, steps: 3, tower: 1, hall: 2, court: 2, wings: 1 }, garden: { steps: 4, cliff: 1, hall: 2, tower: 1, court: 2, isles: 1, wings: 2 }, crypt: { hall: 5, tower: 1, cliff: 1, steps: 2, court: 2, wings: 2 }, sokoban: { tower: 2, hall: 4, steps: 2, wings: 3 }, ludios: { hall: 1 }, quest: { court: 4, hall: 3, steps: 3, tower: 1, wings: 2 }, gehennom: { court: 4, cliff: 2, steps: 3, tower: 2, hall: 2, isles: 1, wings: 3 }, deep: { cliff: 2, hall: 3, tower: 1, steps: 2, court: 2, isles: 2, wings: 2 } }, PLAIN = { tower: 2, cliff: 1, hall: 3, steps: 3, court: 2, wings: 3 };
// Takes the next floors off the list, and says how to build them: { build, list }. Each: { theme, wet, hot }, where wet and hot say whether much of it is water or lava. last: the build before
// this one, used: how often there has been each, only: the one it has to be, most: how many floors it may be.
export function choose(rest, r, { last = null, used = {}, only = null, most = 9 } = {}) {
  const first = rest[0], taste = TASTE[first.theme.kind] || PLAIN, odds = [];
  for (const [name, b] of Object.entries(BUILDS)) { if (rest.length < b.least) continue; let w = only ? +(name === only) : taste[name] || 0; if (!only && first.wet && name === 'isles') w += 16; if (!only && first.hot && /court|isles/.test(name)) w += 6; w /= 1 + 1.4 * (used[name] || 0); if (name === last && !only) w *= 0.12; if (w > 0) odds.push([name, w]); }
  let t = r() * odds.reduce((a, o) => a + o[1], 0), build = odds.at(-1)[0]; for (const [name, w] of odds) { t -= w; if (t <= 0) { build = name; break; } }
  const b = BUILDS[build], top = Math.min(rest.length, b.most, b.floors ? Math.max(1, Math.floor(most / b.floors)) : most); let n = top; if (build !== 'clouds' && n > 2) { const low = Math.max(b.least, 2); n = low + Math.floor(r() * (n - low + 1)); }
  if (build !== 'clouds') for (let k = Math.max(b.least, 2); k < n; k++) if (rest[k].theme.kind !== rest[k - 1].theme.kind && r() < 0.6) { n = k; break; }      // where the rock changes is a good place to stop
  if (rest.length - n === 1 && n < top) n++; return { build, list: rest.splice(0, n) };
}
