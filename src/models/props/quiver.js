// The quiver that stands on the bench for the Fire button (src/ui/bench): what is readied sticks out of it, of its own kind, and the less there is left the fewer of them. How many there are to the last one is cut into
// a slip of clay on its belly (etch.js), as the hero's health is into the heart. It is the very quiver of the belt that it opens ('belt-quiver' in belt.js), of the same leather and gold, as bold as what stands beside it (carried.js): without its stitches.
// Here it is upright. The bench hangs it aslant, as on a back (LEAN).
//
//   { name: 'carried-quiver', by, cols, rows }      by: what is in it (kindOf); cols: how many of them show (stageOf), 0 when nothing is readied; rows: 2 while the belt it belongs to is open: its mouth is pulled wide, and they are fanned out
import { sized } from '../form/prop.js';
import { HIDE } from './belt.js';
const { LEATHER, DARK, INSIDE, GOLD } = HIDE, WOOD = 0xc58a4e, STEEL = 0xcfd6e0, GRIP = 0x4b3a5e, CREAM = 0xf6ead0, RED = 0xd1483f, FOOT = -2.32, MOUTH = -0.68, STAR = -1.35, MID = 0.24, FLAT = 0.66;
export const LEAN = { z: -0.2, y: -1.5 };      // how far, and round which point of it

// What is in it, by what NetHack calls it: [how it looks, the colour that it is known by]. They have the colours that they have on the belt (belt.js).
export const KINDS = {
  arrow: ['arrow', RED], 'elven arrow': ['arrow', 0x5fae7a], 'orcish arrow': ['arrow', 0x6d78a8], 'silver arrow': ['arrow', 0x8fc0f4], ya: ['arrow', CREAM], 'crossbow bolt': ['bolt', 0x4a72c4], dart: ['dart', 0x5fa553],
  blade: ['blade', GRIP], spear: ['spear', STEEL], shuriken: ['star', STEEL], boomerang: ['bent', 0xd08a3c], stones: ['stone', 0xa5a2ae], else: ['knob', RED],
};
const ALIKE = [[/dagger|knife|athame|stiletto|scalpel|tooth|sword/, 'blade'], [/spear|javelin|trident|lance/, 'spear']];
export const kindOf = ({ name = '', cls }) => (KINDS[name] && !/^(blade|stones|else)$/.test(name) ? name : /^(gem|rock)$/.test(cls) ? 'stones' : ALIKE.find(([re]) => re.test(name))?.[1] || 'else');
// How many stand in it for so many: up to three each of them does, and after that it is only more or fewer.
export const MOST = 6, stageOf = (n) => (n <= 3 ? Math.max(0, n) : n < 10 ? 4 : n < 20 ? 5 : MOST);
// Where the number goes: on a slip of pale clay across its belly, as on the belt.
const SLIP = { y: -1.36, z: MID + 0.31, w: 0.44, h: 0.27 };
export const BELLY = { x0: -0.4, x1: 0.4, y: SLIP.y, z: SLIP.z + 0.11, h: 0.6, size: 0.6 };

// Each stands on 0 in the mouth and goes up from there: what of it there is in which colour.
const LOOKS = {
  arrow: (F, c) => [[WOOD, F.rod([0, -0.4, 0], [0, 0.56, 0], 0.062)], [c, F.sheet([[0, 0.2], [0.15, 0.32], [0.15, 0.66], [0, 0.56], [-0.15, 0.66], [-0.15, 0.32]], { t: 0.09, rim: 0.06, bevel: 0.05 })]],
  bolt: (F, c) => [[0x8a5a38, F.rod([0, -0.4, 0], [0, 0.4, 0], 0.085)], [c, F.box(0, 0.36, 0, 0.14, 0.13, 0.1, 0.04)]],
  dart: (F, c) => [[GOLD, F.rod([0, -0.4, 0], [0, 0.3, 0], 0.07)], [c, F.sheet([[0, 0.16], [0.24, 0.5], [0, 0.42], [-0.24, 0.5]], { t: 0.09, rim: 0.06, bevel: 0.05 })]],
  blade: (F, c) => [[c, F.rod([0, 0.08, 0], [0, 0.44, 0], 0.095)], [GOLD, [F.ball(0, 0.5, 0, 0.125), F.box(0, 0.06, 0, 0.2, 0.06, 0.09, 0.05)]], [STEEL, F.box(0, -0.2, 0, 0.1, 0.24, 0.05, 0.03)]],
  spear: (F, c) => [[WOOD, F.rod([0, -0.4, 0], [0, 0.36, 0], 0.07)], [c, F.sheet([[0, 0.68], [0.17, 0.36], [0, 0.2], [-0.17, 0.36]], { t: 0.1, rim: 0.05, bevel: 0.08 })]],
  star: (F, c) => [[c, F.sheet(F.many(8, (i) => { const a = (i * Math.PI) / 4, r = i % 2 ? 0.12 : 0.3; return [[r * Math.sin(a), 0.08 + r * Math.cos(a)]]; }), { t: 0.08, rim: 0.05, bevel: 0.06 })]],
  bent: (F, c) => [[c, F.coil([[0.16, -0.2, 0], [0.13, 0.28, 0], [0.02, 0.5, 0], [-0.2, 0.56, 0]], 0.095)]],
  stone: (F, c, i) => [[i % 3 === 1 ? 0x77707f : c, F.ball(0, 0.02, 0, 0.21, 0.17, 0.18)]],
  knob: (F, c) => [[WOOD, F.rod([0, -0.4, 0], [0, 0.3, 0], 0.085)], [c, F.ball(0, 0.4, 0, 0.17)]],
};
// Where each of n stands: [x, how much higher than the rest, z, how far it leans out].
const places = (n, out, heap) => Array.from({ length: n }, (_, i) => {
  if (heap) return [[[-0.02, 0, 0.14], [-0.22, 0, 0.02], [0.21, 0, 0.04], [0.1, 0.22, -0.02], [-0.14, 0.24, 0.02], [0, 0.43, 0]][i]].map(([x, up, z]) => (out ? [x * 1.3, up + 0.1, z + 0.1, 0] : [x, up, z, 0]))[0];
  const wide = n > 1 ? Math.min(0.3, 0.1 + 0.07 * n) : 0, x = n > 1 ? -wide + (2 * wide * i) / (n - 1) : 0, up = [0.02, 0.1, -0.04, 0.12, -0.02, 0.07][i]; return out ? [x * 1.05, up + 0.05, i % 2 ? -0.06 : 0.1, n > 1 ? x * 1.5 : 0.3] : [x, up, i % 2 ? -0.1 : 0.08, n > 1 ? x * 0.3 : 0.07];
});

export default [
  sized(2.4)('carried-quiver', (F, { by = 'arrow', cols = 0, rows = 1 }) => {
    const out = rows > 1, [look, colour] = KINDS[by] || KINDS.else, z = MID, sz = FLAT, hole = F.ball(0, MOUTH + 0.04, z + 0.28, 0.45, 0.2, 0.38), dark = (c) => (x, y, q) => (Math.hypot(x / 0.45, (y - MOUTH - 0.04) / 0.2, (q - z - 0.28) / 0.38) < 1.12 ? INSIDE : c), open = (f) => (out ? F.cut(f, hole, 0.05) : f);
    F.put(LEATHER, open(F.lathe([[FOOT + 0.3, 0.28], [-1.7, 0.36], [-1.2, 0.415], [MOUTH, out ? 0.5 : 0.455]], { z, sz, k: 0.05 })), { d: 20, shine: 0.3, ...(out && { paint: dark(LEATHER) }) });
    // The collar, folded over and pressed down with a thumb all the way round, and the cap at its foot.
    const r = out ? 0.61 : 0.55, top = MOUTH + 0.07; F.put(DARK, [open(F.thumbs(F.lathe([[top - 0.34, r - 0.08], [top - 0.28, r - 0.01], [top - 0.08, r], [top, r - 0.07]], { z, sz, k: 0.06 }), F.round(9, (c, s) => [[c * r, top - 0.18, z + s * r * sz, 0.17, 0.035]], Math.PI / 2))), F.lathe([[FOOT + 0.08, 0.16], [FOOT + 0.17, 0.25], [FOOT + 0.46, 0.33]], { z, sz, k: 0.06 })], { k: 0.002, d: 22, shine: 0.35, ...(out && { paint: dark(DARK) }) });
    // A ring and a tip of gold, and the star on its front. Where there is a number to be cut, that takes the place of the star.
    F.put(GOLD, [F.lathe([[FOOT + 0.42, 0.33], [FOOT + 0.48, 0.385], [FOOT + 0.54, 0.33]], { z, sz, k: 0.04 }), F.ball(0, FOOT + 0.1, z, 0.12), ...(cols ? [] : [F.melt(0.04, ...F.round(5, (c, s) => F.point([0, STAR, z + 0.32], [c * 0.34, STAR + s * 0.34, z + 0.31], 0.15, { flat: 0.6, tip: 0.35, side: [0, 0, 1] }), Math.PI / 2))])], { k: 0.002, d: 26, shine: 0.55 });
    if (cols) F.put(CREAM, F.box(0, SLIP.y, SLIP.z, SLIP.w, SLIP.h, 0.06, 0.05), { d: 24, shine: 0.1 });
    const all = new Map(); places(Math.min(cols, MOST), out, look === 'stone').forEach(([x, up, q, lean], i) => { for (const [c, forms] of LOOKS[look](F, colour, i)) for (const f of [forms].flat()) { if (!all.has(c)) all.set(c, []); all.get(c).push(F.at(f, [x, MOUTH + (/star|stone/.test(look) ? 0.06 : 0) + up, z + q * 0.8], { z: -lean })); } });
    for (const [c, forms] of all) F.put(c, forms, { k: 0.002, d: 30, shine: c === STEEL || c === GOLD ? 0.5 : 0.15 });
  }, { hung: true }),
];
