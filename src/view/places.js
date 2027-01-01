// The places after the clay class: an art fair, a gallery, a museum, the hall that is the top of it all, and then the first shed again, by choice. See agents 41.02.
// What there is at which step is said once, in WALLS, FLOORS and STRUNG, and every room takes it from there: the title, the workshop round the map, the room of the finished sculpture and the corner with the kiln. A room only says where there is space for it.
// So whatever has come stays where it is until one moves on, and nobody is told. The last thing to come in a place is always the way to the next one. Sizes are those of the workshop. No three.js here, as the title needs this first (start.js).
import { kindOf } from '../game/venue.js';
import { BENCH } from './specs.js';
import { shelfWith } from './whoops.js';

const L = Math.PI / 2, poster = (head, text, more) => ({ sign: [...head.map((t) => ({ text: t, head: true })), { text }], w: 2, h: 2.5, big: 0.5, off: 0.1, ...more }), prop = (name, more) => ({ name: `place-${name}`, ...more }), banner = (of, head, ink = '#f3e4bd') => ({ make: 'banner', w: 2.5, h: 4.4, of, says: { sign: head.map((t) => ({ text: t, head: true })), bare: true, ink, w: 2.2, h: 2.8, big: 0.62 } });
// What hangs on the walls: [from which step on, what]. The first one has the best place.
export const WALLS = {
  class: [[7, poster(['ART', 'FAIR'], 'tables free', { paper: '#f2c96a' })], [8, prop('rosette')]],
  fair: [[11, { name: 'shed-sign', size: 0.7, says: { sign: [{ text: 'MINIATURES', head: true }], bare: true, ink: '#f3e4bd', w: 4.5, h: 1.2, big: 1 } }], [14, prop('rosette', { size: 1.3 })], [15, poster(['TOWN', 'GALLERY'], 'come and see us', { paper: '#f4f1ea' })]],
  gallery: [[16, prop('frame-1', { size: 1.15 })], [17, prop('frame-2', { size: 1.1 })], [20, poster(['CITY', 'MUSEUM'], 'works in clay', { paper: '#a9d8ea' })]],
  museum: [[21, prop('frame-3')], [22, prop('frame-2', { size: 1.2 })], [25, banner('velvet', ['GRAND', 'HALL'])]],
  hall: [[26, banner('velvet', ['MADE', 'OF', 'CLAY'])], [26, prop('frame-3', { size: 1.1 })], [28, prop('frame-4', { size: 1.1 })]],
  home: [[30, prop('frame-3', { size: 0.7 })], [30, prop('rosette')]],
};
// What stands about. potted: how big it is on a table. on: what it stands on, if it is too small for the floor, and how high that is. In the title such a thing is on the workbench.
export const FLOORS = {
  class: [[9, { name: 'class-cup', size: 0.8, on: ['crate', 2.9] }]],
  fair: [[11, prop('bale')], [13, prop('flowers', { on: ['crate', 2.9] })]],
  gallery: [[16, prop('seat')], [18, prop('flowers', { on: ['plinth', 3.6] })], [19, prop('palm', { size: 1.2, potted: 0.55 })]],
  museum: [[23, { make: 'column', r: 1, high: 20 }], [24, prop('palm', { size: 1.2, potted: 0.55 })]],
  hall: [[26, { make: 'column', r: 1.1, high: 20 }], [27, prop('cup', { size: 1.1, on: ['podium', 3.6] })], [29, prop('case', { on: ['bench', 2.6] })]],
  home: [[30, prop('palm')], [30, prop('cup', { on: ['crate', 2.9] })]],
};
// What is strung along the wall at the back.
export const STRUNG = { class: [[10, { make: 'bunting', sag: 0.9 }]], fair: [[11, { make: 'bunting', sag: 0.9 }], [12, { make: 'festoon', sag: 1.1, lower: 1.3 }]], gallery: [[16, { make: 'track' }]], museum: [[21, { make: 'track' }]], hall: [], home: [] };
const here = (list, step) => (list[kindOf(step)] || []).map(([from, t], i) => step >= from && [t, i]).filter(Boolean);

// What a place is built of, and the furniture that goes with it: whatever holds the tower and the work (rack), and what the finished sculpture stands on (under). paint, top: of the tiny rack of the title, and of the bench it is on (yonder.js).
const LOOK = {
  fair: { built: 'tent', rack: { make: 'planks' }, under: { make: 'trestle' }, desk: { make: 'trestle' }, paint: 'coral', top: 'worn', cards: [['ALL MADE BY HAND', 'no two alike'], 'ONE OF A KIND', 'JUST LOOK'] },
  gallery: { built: 'gallery', rack: { make: 'rack' }, under: { make: 'plinth', high: BENCH }, desk: { make: 'bench', boards: [1.15, BENCH] }, paint: 'chalk', top: 'ash', cards: [['NEW WORK', 'on show this month'], 'NOT FOR SALE', 'HANDS OFF'] },
  museum: { built: 'museum', rack: { make: 'rack', post: 'brass', board: 'oak' }, under: { make: 'podium', high: BENCH }, desk: { make: 'bench', boards: [1.15, BENCH] }, paint: 'walnut', top: 'oak', cards: [['FIGURES IN CLAY', 'lent by the potter'], 'DO NOT LEAN', 'HANDS OFF'] },
  hall: { built: 'hall', rack: { make: 'rack', post: 'brass', board: 'oak' }, under: { make: 'podium', high: BENCH }, desk: { make: 'bench', boards: [1.15, BENCH] }, paint: 'gilt', top: 'oak', cards: [['COLLECTED WORKS', 'do not dust'], 'SOLD OUT', 'HANDS OFF'] },
};
export const lookOf = (step) => LOOK[kindOf(step)] || null;
// The light of each at the title, as in shed.js: through canvas, white from everywhere, from small lamps in the dark, and high and golden.
export const LIGHT = {
  fair: { key: [0xffe2b4, 2.7], from: [-0.9, 0.75, 1], fill: [0xf3dfc6, 0xa39a6c, 1.35], rim: [0xfff0d0, 0.5], dark: 0xcdb791, torch: [0xffe6c0, 20, 18] },
  gallery: { key: [0xfff3e2, 2.6], from: [0.5, 0.9, 1], fill: [0xf0f1f4, 0xc4b29c, 1.35], rim: [0xffffff, 0.4], dark: 0xdcd6cb, torch: [0xfff0dc, 18, 18] },
  museum: { key: [0xffe4bc, 2.5], from: [0.55, 0.8, 1], fill: [0xa9bcc0, 0x76695a, 1.05], rim: [0xbfe0e0, 0.5], dark: 0x1f2b2b, torch: [0xffdca8, 34, 20] },
  hall: { key: [0xffdfa8, 2.9], from: [-0.7, 0.9, 1], fill: [0xefe2cc, 0xa08a68, 1.25], rim: [0xffe2b0, 0.6], dark: 0x8f7a5c, torch: [0xffe0b0, 24, 18] },
};

// Put all of it where a room has space for it. room: { x0, x1, y0, z0, z1 }, and put(o, ...walls) as it has it. walls: [which wall, how far along it, how high, how big]. floors: [x, z, turned, the wall it belongs to, how big], and with a height instead of a wall it is on a table there. strung: [x, y, how wide].
export function dress(step, put, room, { walls = [], floors = [], strung = null }) {
  const against = { back: (u, off) => ({ x: u, z: room.z0 + off, turn: 0 }), front: (u, off) => ({ x: u, z: room.z1 - off, turn: Math.PI }), left: (u, off) => ({ x: room.x0 + off, z: u, turn: L }), right: (u, off) => ({ x: room.x1 - off, z: u, turn: -L }) };
  for (const [{ says, off = 0, size = 1, ...t }, i] of here(WALLS, step)) { if (!walls[i]) continue; const [wall, u, y, k] = walls[i]; put({ ...t, ...against[wall](u, off * k), y, size: size * k }, wall); if (says) put({ ...says, ...against[wall](u, (t.make ? 0.29 : 0.29 * size) * k), y, size: (t.make ? 1 : size) * k }, wall); }
  for (const [{ on, size = 1, potted = size, ...t }, i] of here(FLOORS, step)) {
    if (!floors[i]) continue; const [x, z, turn, by, k = 1] = floors[i], at = { x, z, turn }; if (typeof by === 'number') { put({ ...t, ...at, y: by, size: potted * k }); continue; }
    if (on) put({ make: on[0], ...at, w: 2.6, d: 2.4, high: on[1], ...(on[0] === 'bench' && { boards: [0.9, on[1]] }), size: k }, by); put({ ...t, ...at, y: on ? on[1] * k : 0, size: t.make === 'column' ? 1 : size * k }, by);
  }
  if (strung) for (const [{ lower = 0, ...t }] of here(STRUNG, step)) put({ ...t, x: strung[0], y: strung[1] - lower, z: room.z0 + (t.make === 'track' ? 0.8 : 0.25), w: strung[2] * (t.make === 'track' ? 0.8 : 1) }, 'back');
}
const putter = (things, y0 = 0) => (o, ...walls) => things.push({ turn: 0, size: 1, walls, ...o, y: y0 + (o.y || 0) });
const tidy = (step) => kindOf(step) !== 'fair';      // whether what stands about was bought, and not knocked together

// The whoops shelf, which is in every one of them, and once somebody is known that is behind a rope as well.
export function shelved(step, put, { x, z }) { shelfWith(put, { x, z, neat: tidy(step) }); if (/museum|hall/.test(kindOf(step))) put({ make: 'rope', x, z: z + 3.45, w: 5.4 }, 'back'); }

// Round the table and the tower. What is handed in is what shackOf has.
export function hallOf(step, { rack, work, d0, d1, d3, z0, y0, y1, stand }) {
  const look = lookOf(step), things = [], put = putter(things, y0), hearth = Math.min(rack.x0 - 4.7, d0 - 4.6), x0 = hearth - 8.6, R = Math.max(rack.x1, d1), x1 = R + 26, z1 = d3 + 16, mid = (z0 + z1) / 2, room = { x0, x1, z0, z1 };
  put({ name: 'shop-kiln', x: hearth, z: z0 + 4.4, turn: 0.3, size: 1.12 }, 'back', '(left)'); put({ name: 'shop-logs', x: x0 + 0.5, z: z0 + 11.4, turn: L, size: 1.1 }, 'left'); put({ name: 'shop-apron', x: x0, y: 6, z: mid + 8, turn: L, size: 1.15 }, 'left');
  shelved(step, put, { x: R + 5.4, z: z0 }); put({ name: 'shop-bags', x: x1 - 3.2, z: z0 + 1.8, turn: -0.1 }, 'back'); put({ name: 'shop-wheel', x: x1 - 6, z: work.z + 2.6, turn: -0.5, size: 1.15 }); put({ name: 'shop-stool', x: x1 - 7.8, z: work.z + 6.3, turn: 0.5, size: 1.05 }); put({ name: 'shop-stool', x: d0 + 3.4, z: d3 + 1.9, turn: 1.3, size: 1.05, seat: true });
  dress(step, put, room, { walls: [['back', R + 14, 9.6, 1.7], ['back', R + 21, 9.6, 1.6], ['left', mid, 9.8, 1.7]], floors: [[R + 14, z0 + 3.2, 0, 'back', 1.25], [R + 18.7, z0 + 2.6, 0, 'back', 1.1], [x1 - 2.6, work.z + 9.6, -L, 'right', 1.3]], strung: [R + 14, 15.6, 20] }); if (tidy(step)) put({ name: 'shop-window', x: x1, y: 9.2, z: mid - 7, turn: -L, size: 1.35 }, 'right');
  put({ ...look.rack, x: (rack.x0 + rack.x1) / 2, z: rack.z1 + (tidy(step) ? 0.2 : 0) - stand.deep / 2, w: rack.x1 - rack.x0 + 0.7, d: stand.deep, high: BENCH - (tidy(step) ? 0.1 : 0.35), boards: [stand.board, BENCH] });
  return { ...room, y0, y1, things, built: look.built, hearth };
}

// Under the finished sculpture. w, d: the sculpture, tw, td: what it stands on, and on: what lies there.
export function showOf(step, { w, d, tw, td, on = [] }) {
  const look = lookOf(step), things = [], put = putter(things), x1 = Math.max(tw / 2 + 11, 19), x0 = -x1, z0 = -td / 2 - 13, z1 = td / 2 + 13, room = { x0, x1, z0, z1 }; put({ ...look.under, x: 0, z: 0, w: tw, d: td }); put({ make: 'board', x: 0, y: BENCH, z: 0, w: w + 0.3, d: d + 0.3 }); things.push(...on);
  put({ name: 'shop-kiln', x: x0 + 5.6, z: z0 + 4.6, turn: 0.3 }, 'back'); shelved(step, put, { x: x1 - 5.4, z: z0 }); put({ name: 'shop-bags', x: x0 + 1.8, z: 0, turn: L }, 'left'); put({ name: 'shop-apron', x: x0, y: 6, z: -9, turn: L, size: 1.15 }, 'left'); put({ name: 'shop-stool', x: x1 - 3, z: -5, turn: 0.5, size: 1.25 }, 'right');
  dress(step, put, room, { walls: [['back', -3.6, 11.6, 1.8], ['back', 4.2, 11.6, 1.6], ['right', 1, 10.6, 1.9]], floors: [[0.4, z0 + 2.9, 0, 'back', 1.2], [x0 + 3, 7, L, 'left', 1.3], [x1 - 3, 7, -L, 'right', 1.4]], strung: [0.2, 17, 24] }); if (tidy(step)) put({ name: 'shop-window', x: x0, y: 10.4, z: 2, turn: L, size: 1.35 }, 'left');
  return { ...room, y0: 0, y1: 30, things, built: look.built };
}

// The corner with the small kiln. on, by: as in shackCorner.
export function hallCorner(step, on, by) {
  const look = lookOf(step), things = [], put = putter(things), room = { x0: -26, x1: 26, z0: -4.2, z1: 30 }; put({ ...(look.under.make === 'trestle' ? look.under : look.desk), x: 0, z: 0, ...on }); things.push(...by); shelved(step, put, { x: 11.6, z: room.z0 }); put({ name: 'shop-bags', x: -20, z: room.z0 + 1.8, turn: 0.1 }, 'back'); put({ name: 'shop-apron', x: -6, y: 6.4, z: room.z0, size: 1.1 }, 'back');
  dress(step, put, room, { walls: [['back', -12.6, 9.2, 1.6], ['back', 5.2, 9.2, 1.4], ['back', 19.4, 9.2, 1.6]], floors: [[-12.6, room.z0 + 3, 0, 'back', 1.1], [18.4, room.z0 + 2.4, 0, 'back', 1.1], [23, room.z0 + 2.6, 0, 'back', 1.1]], strung: [0, 14.6, 30] });
  return { ...room, y0: 0, y1: 32, things, built: look.built };
}
