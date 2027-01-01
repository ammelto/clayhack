// What the hero carries about, small enough to stand on the bench along the bottom of the window (src/ui/bench). They are small on the screen and are there all the time, so
// each is one bold shape in one colour, with one mark on it at most: no stitches, no studs, no buckles. No two have the same outline or the same colour.
// Each is seen from the front, x going right and y up, and reaches from about y = -0.45 down to FOOT. One unit is one square of the bench.
import { sized } from '../form/prop.js';
const DARK = 0x5e4036, MAT = 0x57403a, LIP = 0x6b4e44, EDGE = 0xb98a62, SACK = 0xe2b06a, BOOK = 0x8557c2, GOLD = 0xf0b83e, PAPER = 0xf6ead0, STEEL = 0xc3cbd8, SUEDE = 0xc9a57c, RED = 0xd1483f, INSIDE = 0x3d2618;
const FOOT = -2.3, made = sized(2.4), one = (name, make) => made(name, make, { hung: true });

// How full the sack is: NetHack's words for what the hero carries, from nothing that hinders them on.
export const HEAVY = ['', 'burdened', 'stressed', 'strained', 'overtaxed', 'overloaded'], heavy = (burden) => Math.max(0, HEAVY.indexOf((burden || '').trim().toLowerCase()));
const POKES = [[-0.42, -1.72, 0.56, 0.2], [0.4, -1.5, 0.54, 0.19], [0.1, -1.98, 0.66, 0.19]];
const filled = (F, cols) => { const n = Math.min(cols, HEAVY.length - 1), t = n / (HEAVY.length - 1); return { w: 0.64 + 0.12 * t, h: 0.6 + 0.17 * t, sag: n ? [F.ball(0, FOOT + 0.3, 0.22, 0.58 + 0.24 * t, 0.3, 0.42 + 0.12 * t)] : [], pokes: POKES.slice(0, Math.max(0, n - 2)).map(([x, y, z, r]) => F.ball(x * (0.8 + 0.3 * t), y, z, r, r, r)) }; };

export default [
  // A sack: a ball with a neck. cols: how much the hero is burdened (HEAVY), from hanging slack to sagging over its foot, with what is in it showing through.
  one('carried-sack', (F, { cols = 0 }) => { const { w, h, sag, pokes } = filled(F, cols); F.put(SACK, F.melt(0.2, F.ball(0, FOOT + h, 0.2, w, h, 0.42 + 0.12 * w), ...sag, ...pokes, F.lathe([[-1.3, 0.4 + 0.14 * w], [-0.92, 0.26], [-0.76, 0.27], [-0.42, 0.5]], { z: 0.2, sz: 0.8 })), { d: 18, shine: 0.12 }); F.put(DARK, F.ring(0, -0.84, 0.2, 0.28, 0.1), { d: 24 }); }),
  // The spell book, shut: a slab, its pages, and one round of gold.
  one('carried-book', (F) => { F.put(PAPER, F.box(0.09, -1.45, 0.2, 0.58, 0.72, 0.13, 0.05), { d: 18, shine: 0.1 }); F.put(BOOK, [F.box(0, -1.45, 0.35, 0.62, 0.84, 0.09, 0.08), F.box(0, -1.45, 0.05, 0.62, 0.84, 0.08, 0.07), F.rod([-0.54, -2.12, 0.2], [-0.54, -0.78, 0.2], 0.17)], { k: 0.04, d: 18, shine: 0.25 }); F.put(GOLD, F.coin(0.06, -1.45, 0.45, 0.27, 0.07, 0.05), { d: 26, shine: 0.5 }); }),
  // The same two while what they open is open (the quiver is in quiver.js). The sack: its neck is undone, its cord lies loose about its shoulders, and one looks into it.
  one('carried-sack-open', (F, { cols = 0 }) => { const { w, h, sag, pokes } = filled(F, cols), hole = F.ball(0, -0.86, 0.5, 0.5, 0.27, 0.42), r = w - 0.07; F.put(SACK, F.cut(F.melt(0.18, F.ball(0, FOOT + h * 0.95, 0.2, w, h * 0.95, 0.42 + 0.12 * w), ...sag, ...pokes, F.ball(0, -0.94, 0.24, 0.66, 0.44, 0.4)), hole, 0.06), { d: 18, shine: 0.12, paint: (x, y, z) => (Math.hypot(x / 0.5, (y + 0.86) / 0.27, (z - 0.5) / 0.42) < 1.1 ? INSIDE : SACK) }); F.put(DARK, F.coil(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.max(0.62, r) * Math.sin(a), -1.26 - 0.07 * Math.cos(a), 0.2 + 0.49 * Math.cos(a)]; }), 0.085), { d: 24 }); }),
  // The book lies open, with the round of gold on a page.
  one('carried-book-open', (F) => { F.put(PAPER, F.both((s) => F.at(F.box(0, 0, 0, 0.3, 0.66, 0.09, 0.07), [s * 0.33, -1.45, 0.24], { y: -s * 0.24 })), { k: 0.02, d: 20, shine: 0.1 }); F.put(BOOK, F.both((s) => F.at(F.box(0, 0, 0, 0.37, 0.8, 0.07, 0.06), [s * 0.36, -1.45, 0.1], { y: -s * 0.24 })), { k: 0.05, d: 18, shine: 0.25 }); F.put(GOLD, F.coin(0.36, -1.4, 0.38, 0.2, 0.06, 0.04), { d: 28, shine: 0.5 }); }),
  // A reading glass: a ring and a handle.
  one('carried-lens', (F) => { F.put(0xa9dbe4, F.ball(0, -1.02, 0.2, 0.48, 0.48, 0.1), { d: 24, shine: 0.9 }); F.put(GOLD, F.hoop(0, -1.02, 0.2, 0.5, 0.13), { d: 22, shine: 0.5 }); F.put(DARK, F.rod([0, -1.62, 0.2], [0, FOOT + 0.17, 0.2], 0.15, 0.17), { d: 20, shine: 0.3 }); }),
  // The map: a sheet hanging out of its roll, and a cross on it.
  one('carried-map', (F) => { F.put(PAPER, [F.box(0, -1.45, 0.14, 0.52, 0.78, 0.07, 0.05), F.rod([-0.56, -0.68, 0.24], [0.56, -0.68, 0.24], 0.2), F.rod([-0.56, FOOT + 0.14, 0.22], [0.56, FOOT + 0.14, 0.22], 0.14)], { k: 0.03, d: 18, shine: 0.1 }); F.put(RED, [F.rod([-0.24, -1.72, 0.24], [0.24, -1.24, 0.24], 0.085), F.rod([-0.24, -1.24, 0.24], [0.24, -1.72, 0.24], 0.085)], { k: 0.03, d: 28, shine: 0.3 }); }),
  // An old key.
  one('carried-key', (F) => { F.put(STEEL, [F.hoop(0, -0.86, 0.2, 0.32, 0.14), F.rod([0, -1.25, 0.2], [0, FOOT + 0.13, 0.2], 0.13), F.box(0.24, -2.08, 0.2, 0.24, 0.13, 0.11, 0.06), F.box(0.2, -1.68, 0.2, 0.2, 0.12, 0.11, 0.06)], { k: 0.05, d: 20, shine: 0.5 }); }),
  // It knows where south is, and so where the eye was to begin with. It is pinned on: its middle is at 0.
  one('carried-compass', (F) => { F.put(GOLD, F.coin(0, 0, 0.12, 0.52, 0.13, 0.08), { d: 20, shine: 0.5 }); F.put(PAPER, F.coin(0, 0, 0.2, 0.37, 0.09, 0.04), { d: 22 }); F.put(RED, F.point([0, 0.12, 0.31], [0, -0.32, 0.31], 0.17, { flat: 0.5, tip: 0.15, side: [0, 0, 1] }), { d: 30 }); }),
  // ---- a kit roll ---- one place in it: plain dark leather 1.5 wide, y from 0 down to -3, with a flat edge of paler clay along the bottom, that things stand on and a name can be cut into (src/ui/bench/etch.js). It goes on into the next one.
  one('kit-pocket', (F) => { F.put(MAT, F.box(0, -1.5, 0, 0.9, 1.5, 0.09, 0.06), { d: 16, shine: 0.12 }); F.put(EDGE, F.box(0, -2.62, 0.2, 0.9, 0.38, 0.2, 0.09), { d: 16, shine: 0.15 }); }),
  // The rest of it, still rolled up, standing on its end, with one strap round it.
  one('kit-roll', (F) => { const r = 0.6; F.put(LIP, F.rod([0, -r, 0.4], [0, -3 + r, 0.4], r), { d: 14, shine: 0.2 }); F.put(DARK, F.ring(0, -1.5, 0.4, r, 0.12), { d: 20, shine: 0.2 }); }),

  // A slip of clay, `cols` wide, for what can be done just here. Its middle is at 0.
  one('kit-slip', (F, { cols = 4 }) => F.put(SUEDE, F.box(0, 0, 0, cols / 2, 0.36, 0.12, 0.09), { d: 20 })),
];
