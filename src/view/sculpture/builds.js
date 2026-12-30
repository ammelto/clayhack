// The ways to build a part of the finished dungeon. The levels of a game are laid out as a diorama, and not one pile: a few of them make a tower, the next lie side by side as one
// deep room, or go down a hillside, or stand round a pit of fire. Which it is comes from the game's own number and from the levels themselves, so that the same game always has the same
// one. Plain numbers only.
//
//   Each gives, in its own place (u to the right, v to the front, y up from the ground it stands on):
//   { floors: [{ s, u, v, turn, F, k, open, back, stack, body }], spots: [{ u, v, turn, w, d, y }], L, R, B, D, more }
//      open: it lies under the sky as part of the land, bent by k (slabs.js), and `back` is how high what is left of a wall behind it is. Otherwise it is one of a pile: the last one before it of the same stack lies on it. spots: level ground it
//      needs besides that, w and d to each side. L, R, B, D: how far it reaches. Where one floor lies before another it is moved so that the way out of the one is over the way into the next
import { halve, wideOf } from './halves.js';
import { BACK, FRONT, HALF, HIGH, REACH } from './measures.js';

const MID = (BACK + FRONT) / 2, SIDE = HALF + REACH;
export const PITCH = 2.74, WALL = 0.42;
// least and most: how many levels it takes. body: it is a place, one body of clay (bodies/) with its levels in it.
export const BUILDS = {
  // Clay nobody dug, for a dungeon there is no map of.
  lump: { least: 1, most: 1, make: (list) => { const { high } = list[0], X = 2.3 + REACH; return { floors: [{ s: list[0], u: 0, v: 0, turn: 0, k: 0, F: 0, open: false, back: 0, stack: 0, body: 2.3 }], top: high, spots: [{ u: 0, v: MID, w: X + 0.2, d: 1.62, y: 0, turn: 0 }], L: X + 0.8, R: X + 0.8, B: 1.8, D: 1.8, more: {} }; } },
  // The places: one body of clay each (bodies/), with the levels dug out of it or lying on it as its courts. Every level is cut in two (halves.js), and no two halves are at the same height
  // one over the other like trays: they go down the place as its own stairs do.
  castle: { least: 1, most: 2, body: true, make: (list, r) => {      // a keep, a tower with winding stairs beside it, on the other side the great hall, and before that a ward with walls round it
    const s = flip(r), n = list.length, all = halved(list, r, () => [-s, s].map((c) => -c)), at = 1.69, seat = (h, side, v, F, more) => ({ s: h, u: side * (at + h.wide), v, F, turn: 0, ...more }), [a, b, c, d] = all;
    const floors = n > 1 ? [seat(a, -s, 0, 3.45), seat(b, s, -0.3, 2.05), seat(c, -s, 0, 1.6), seat(d, s, 2.85, 0.3, { yard: true })] : [seat(a, -s, 0, 1.9), seat(b, s, 2.85, 0.3, { yard: true })], ward = floors.at(-1);
    return place(floors, { stair: { u: 0, side: s, doors: floors.slice(0, -1).map((f) => ({ side: Math.sign(f.u), F: f.F })) }, pads: [{ u: -s * 0.22, v: 2.3, w: 0.9, d: 0.66, y: 0.1 }], flights: [{ a: [s * 0.3, 0.1, 2.35], b: [s * 0.8, ward.F + 0.1, 2.35], w: 0.3 }], foot: [-s * 0.5, 3.3], s, n, more: 0.95, front: 0.8, back: 1.5 });
  } },
  mountain: { least: 1, most: 2, body: true, make: (list, r) => {      // caves to both sides of a cleft, each higher and farther back than the last, and steps that go to and fro between them
    const s = flip(r), all = halved(list, r, () => [s, -s]), n = all.length, rise = 1.16, back = 1.3, e = 0.95, v0 = ((n - 1) * back) / 2, turn = 0.08, floors = all.map((h, i) => { const j = n - 1 - i, side = i % 2 ? s : -s; return beside(h, side, side * e, v0 - j * back, 0.35 + j * rise, { turn: side * turn * (0.6 + 0.8 * r()) }); }), flights = []; for (let j = 0; j < n - 1; j++) { const v = v0 - j * back, side = Math.sign(floors[n - 1 - j].u); flights.push({ a: [side * (e + 0.08), 0.45 + j * rise, v - 0.3], b: [-side * (e + 0.08), 0.45 + (j + 1) * rise, v - 0.62], w: 0.22 }); }
    const u = Math.sign(floors.at(-1).u) * (e + 0.3); return place(floors, { flights: [...flights, { a: [u, 0, v0 + 2.3], b: [u, 0.45, v0 + 1.2], w: 0.26 }], foot: [u, v0 + 2.7], s, n: list.length, more: 1.5, front: 0.7, back: 2.4 });
  } },
  monastery: { least: 1, most: 2, body: true, make: (list, r) => {      // a church on a rock, its cloister before it, and lower down the houses of the brothers to both sides
    const s = flip(r), n = list.length, all = halved(list, r, (i) => (i ? [-s, s] : [s, s])), up = n > 1 ? 1.75 : 0.95, [church, court, hall, cell] = all, e = Math.max(church.wide, court.wide) + T + PORCH, lane = e + LANE / 2, floors = [beside(church, -s, s * e, -1.75, up + 1.75), beside(court, -s, s * e, 1.15, up, { yard: true })], flights = [{ a: [s * lane, up + 0.1, 0.35], b: [s * lane, up + 1.85, -2.35], w: LANE / 2 }], pads = [{ u: s * lane, v: 0.55, w: LANE / 2, d: 0.24, y: up + 0.1 }]; let foot;
    if (n > 1) {
      const F2 = 0.85, F3 = 0.3, x2 = e + LANE, x3 = court.wide * 2 + T * 2 - e + PORCH + 0.25, v = 3.1; floors.push(beside(hall, s, s * x2, 1.55, F2), beside(cell, -s, -s * x3, 1.25, F3)); flights.push({ a: [s * lane, F2 + 0.1, 2.45], b: [s * lane, up + 0.1, 0.75], w: LANE / 2 }, { a: [-s * (x3 - 0.1), F3 + 0.1, v], b: [s * (x2 - 0.35), F2 + 0.1, v], w: 0.25 }); pads.push({ u: s * (e + 0.55), v: 2.9, w: 0.55, d: 0.46, y: F2 + 0.1 }, { u: -s * (x3 + 0.31), v: 2.75, w: 0.45, d: 0.6, y: F3 + 0.1 }); foot = [-s * (x3 + 0.31), 4.2]; flights.push({ a: [foot[0], 0, 3.85], b: [foot[0], F3 + 0.1, 3.3], w: 0.28 });
    } else { foot = [s * lane, 3.6]; flights.push({ a: [s * lane, 0, 2.85], b: [s * lane, up + 0.1, 0.75], w: LANE / 2 }); }
    return place(floors, { flights, pads, foot, s, n, more: 1.1, front: 0.9, back: 1.9 });
  } },
  city: { least: 1, most: 3, body: true, make: (list, r) => {      // squares on the side of a hill, and one steep street that goes up between them
    const s = flip(r), all = halved(list, r, () => [s, -s]), n = all.length, rise = 0.82, back = 1.62, e = 0.34, floors = all.map((h, i) => { const j = n - 1 - i, side = i % 2 ? s : -s; return beside(h, side, side * e, -j * back + 0.9 * (n - 1) * 0.5, 0.3 + j * rise, { yard: true, turn: side * (0.03 + 0.05 * r()) }); }), flights = [], pads = []; for (let j = 0; j < n; j++) { const f = floors[n - 1 - j], v = (0.9 * (n - 1)) / 2 - j * back, g = floors[n - 2 - j]; pads.push({ u: 0, v: v + 0.72, w: e + 0.1, d: 0.24, y: f.F + 0.1 }); if (g) flights.push({ a: [0, f.F + 0.1, v + 0.52], b: [0, g.F + 0.1, v - back + 0.94], w: e }); }
    const v = (0.9 * (n - 1)) / 2 + 0.94; flights.push({ a: [0, 0, v + 0.75], b: [0, 0.4, v], w: e }); return place(floors, { flights, pads, foot: [0, v + 1.7], s, n: list.length, more: 1.35, front: 0.9, back: 2.6 });
  } },
  graveyard: { least: 1, most: 2, body: true, make: (list, r) => {      // graves on a hill, and the crypts in it
    const s = flip(r), n = list.length, all = halved(list, r, (i) => (n > 1 ? [s, -s] : [s, s])), e = 0.3, up = 2.02, low = 0.3, turn = 0.13; const floors = n > 1 ? [beside(all[0], -s, -s * e, -1.75, up, { yard: true, turn: -s * turn }), beside(all[1], s, s * e, -1.65, up, { yard: true, turn: s * turn }), beside(all[2], -s, -s * e, 1.0, low, { turn: -s * turn }), beside(all[3], s, s * e, 1.15, low, { turn: s * turn })] : [beside(all[0], -s, -s * e, -1.7, up, { yard: true, turn: -s * turn }), beside(all[1], -s, -s * e, 1.0, low)];
    return place(floors, { flights: [{ a: [0, low + 0.1, 1.55], b: [0, up + 0.1, -1.0], w: e }, { a: [0, 0, 3.0], b: [0, low + 0.1, 2.35], w: e }], pads: [{ u: 0, v: 1.95, w: e + 0.12, d: 0.42, y: low + 0.1 }, { u: 0, v: -1.45, w: e + 0.1, d: 0.5, y: up + 0.1 }], foot: [0, 3.5], s, n, more: 1.5, front: 0.8, back: 2 });
  } },
  temple: { least: 1, most: 3, body: true, make: (list, r) => {      // broad steps of a pyramid with one great stair up the middle, and a shrine on top
    const all = halved(list, r, () => 0), n = list.length, rise = 1.32, back = 2.85, e = 0.45, v0 = ((n - 1) * back) / 2, floors = all.map((h, i) => { const j = n - 1 - (i >> 1), side = -h.half.cut; return beside(h, side, side * e, v0 - j * back, 0.5 + j * rise, { yard: true }); }), flights = [], pads = [], at = (j) => 0.6 + j * rise; for (let j = 0; j < n; j++) { const v = v0 - j * back; pads.push({ u: 0, v: v + 1.1, w: e + 0.05, d: 0.26, y: at(j) }); flights.push(j < n - 1 ? { a: [0, at(j), v + 0.86], b: [0, at(j + 1), v - back + 1.34], w: e } : { a: [0, at(j), v + 0.86], b: [0, at(j) + 1.3, v - 1.5], w: e }); }
    flights.push({ a: [0, 0, v0 + 2.35], b: [0, 0.6, v0 + 1.34], w: e }); return place(floors, { flights, pads, foot: [0, v0 + 2.9], s: 1, n, more: 1.0, front: 0.75, back: 3 });
  } },
  tree: { least: 1, most: 1, body: true, make: (list, r) => {      // an old hollow tree, and a garden between its roots
    const s = flip(r), [a, b] = halved(list, r, () => [s, s]), e = Math.max(a.wide, b.wide) + T + PORCH, lane = e + LANE / 2, up = 2.0, low = 0.32, floors = [beside(a, -s, s * e, -1.2, up), beside(b, -s, s * e, 1.75, low, { yard: true })];
    return place(floors, { flights: [{ a: [s * lane, low + 0.1, 1.25], b: [s * lane, up + 0.1, -1.5], w: LANE / 2 }, { a: [s * (e - 0.31), 0, 3.75], b: [s * (e - 0.31), low + 0.1, 3.0], w: 0.27 }], pads: [{ u: s * lane, v: 1.5, w: LANE / 2, d: 0.28, y: low + 0.1 }, { u: s * lane, v: -1.75, w: LANE / 2, d: 0.28, y: up + 0.1 }], foot: [s * (e - 0.31), 4.3], s, n: 1, more: 1.2, front: 1.0, back: 2.2 });
  } },
  citadel: { least: 1, most: 3, body: true, make: (list, r) => {      // black spires round a pit of fire
    const all = halved(list, r, () => 0), n = list.length, e = 0.42, rise = 1.95, back = 2.75, v0 = ((n - 1) * back) / 2, floors = all.map((h, i) => { const j = n - 1 - (i >> 1), side = -h.half.cut; return beside(h, side, side * e, v0 - j * back, 0.4 + j * rise, { yard: j !== 1, turn: side * [-0.42, -0.12, 0.1][j] }); }), at = (j) => 0.5 + j * rise, flights = [], pads = [];
    for (let j = 0; j < n; j++) { const v = v0 - j * back; pads.push({ u: 0, v: v + 0.95, w: e + 0.25, d: 0.4, y: at(j) }); if (j < n - 1) flights.push({ a: [0, at(j), v + 0.56], b: [0, at(j + 1), v - back + 1.34], w: e - 0.04 }); } flights.push({ a: [0, 0, v0 + 2.2], b: [0, 0.5, v0 + 1.34], w: e - 0.04 }); return place(floors, { flights, pads, foot: [0, v0 + 2.8], s: 1, n, more: 1.2, front: 1.3, back: 2.4 });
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
const aside = (r) => 40 + Math.round((r() - 0.5) * 16), flip = (r) => (r() < 0.5 ? -1 : 1);
// The levels of a place, each cut in two, the half with the way in first. cuts(i): on which side the cut edges of the two halves of a level are to be, or 0: each where it is.
const halved = (list, r, cuts) => list.flatMap((s, i) => halve(s.l.squares, cuts(i), aside(r)).map((half, k) => ({ ...s, half, second: k > 0, wide: wideOf(half.many) })));
// Along the cut edge of a half runs a wall with its doors in it, and then a porch, from which its stairs go. T: how thick that wall is.
export const T = 0.28, PORCH = 0.62, LANE = 0.52;
// A half to one side of a line: the outer edge of its porch is at u, and it is turned about that.
const beside = (s, side, u, v, F, { turn = 0, ...more } = {}) => { const g = side * (s.wide + T + PORCH); return { s, u: u + g * Math.cos(turn), v: v - g * Math.sin(turn), F, turn, ...more }; };
// Puts together what is known of a place. foot: where its stairs begin on the ground. From there a paved way goes to the edge of it, where every road to it ends. more, front, back: how much farther the clay goes than the floors.
function place(floors, { flights, pads = [], foot, stair = null, s, n, more, front, back }) {
  const box = { u0: 9, u1: -9, v0: 9, v1: -9 }, reach = (u, v) => { box.u0 = Math.min(box.u0, u); box.u1 = Math.max(box.u1, u); box.v0 = Math.min(box.v0, v); box.v1 = Math.max(box.v1, v); }; for (const f of floors) for (const a of [-1, 1]) for (const b of [BACK, FRONT]) { const x = a * f.s.wide; reach(f.u + x * Math.cos(f.turn) + b * Math.sin(f.turn), f.v - x * Math.sin(f.turn) + b * Math.cos(f.turn)); }
  const w = (box.u1 - box.u0) / 2 + more, d0 = box.v0 - back, d1 = Math.max(box.v1 + front, foot[1]), u = (box.u0 + box.u1) / 2, top = Math.max(...floors.map((f) => f.F + (f.yard ? 0.6 : HIGH)));
  return { floors: floors.map((f, i) => ({ k: 0, open: false, back: 0, stack: i, body: f.s.wide, ...f })), top: top + 1.6, spots: [{ u, v: (d0 + d1) / 2, w, d: (d1 - d0) / 2, y: 0, turn: 0 }], L: w - u + 0.2, R: w + u + 0.2, B: 0.2 - d0, D: d1 + 0.2, more: { place: { flights, pads, foot: [foot[0], d1 + 0.45], walk: [foot[0], foot[1] - 0.5, d1 + 0.5], s, n, box: [u - w, d0, u + w, d1] }, ...(stair && { turret: stair }) } };
}

// What suits what is on a level.
const TASTE = {
  mines: { mountain: 6, steps: 3, hall: 1, court: 1, city: 1 }, warren: { mountain: 3, tree: 3, steps: 2, hall: 1, court: 2, graveyard: 1 }, garden: { tree: 6, monastery: 3, steps: 2, court: 2, isles: 1, city: 2 }, crypt: { graveyard: 7, monastery: 2, hall: 2, steps: 1, court: 1, castle: 2 }, sokoban: { temple: 4, hall: 2, castle: 2, city: 2 },
  ludios: { hall: 1, castle: 2 }, quest: { temple: 4, monastery: 2, castle: 2, court: 2, hall: 1, steps: 1 }, gehennom: { citadel: 6, graveyard: 1, court: 3, steps: 2, hall: 1, isles: 1, mountain: 1 }, deep: { monastery: 3, mountain: 3, hall: 1, steps: 1, court: 1, isles: 2, castle: 1 },
}, PLAIN = { castle: 4, city: 4, monastery: 2, mountain: 1, hall: 2, steps: 2, court: 1 };
// Takes the next floors off the list, and says how to build them: { build, list }. Each: { theme, wet, hot }, where wet and hot say whether much of it is water or lava. last: the build before
// this one, used: how often there has been each, only: the one it has to be, most: how many floors it may be.
export function choose(rest, r, { last = null, used = {}, only = null, most = 9 } = {}) {
  const first = rest[0], taste = TASTE[first.theme.kind] || PLAIN, odds = [];
  for (const [name, b] of Object.entries(BUILDS)) { if (rest.length < b.least) continue; let w = only ? +(name === only) : taste[name] || 0; if (!only && first.wet && name === 'isles') w += 16; if (!only && first.hot && /court|isles/.test(name)) w += 6; w /= (1 + (b.body ? 2.2 : 1.4) * (used[name] || 0)); if (name === last && !only) w *= 0.12; if (w > 0) odds.push([name, w]); }
  let t = r() * odds.reduce((a, o) => a + o[1], 0), build = odds.at(-1)[0]; for (const [name, w] of odds) { t -= w; if (t <= 0) { build = name; break; } }
  const b = BUILDS[build], top = Math.min(rest.length, b.most, most); let n = top; if (build !== 'clouds' && n > 2) { const low = Math.max(b.least, 2); n = low + Math.floor(r() * (n - low + 1)); }
  if (build !== 'clouds') for (let k = Math.max(b.least, 2); k < n; k++) if (rest[k].theme.kind !== rest[k - 1].theme.kind && r() < 0.6) { n = k; break; }      // where the rock changes is a good place to stop
  if (rest.length - n === 1 && n < top) n++; return { build, list: rest.splice(0, n) };
}
