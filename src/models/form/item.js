// How things are made that can be picked up. The outline says what kind of thing it is, and one feature says which. Who made it shows in the clay, as it does in NetHack before anybody knows
// the thing's name: orcish work is heavy, dark and notched, and held together with bone ("crude"); elven work is slim and has signs pressed into it ("runed"); dwarvish work is
// broad and has bronze bands; silver is nearly white. What cannot be told apart yet is one model, and is made no finer than the worst of what it could be.
//
//   one(names, (P, spec) => …, { flat })     stands, or with `flat` lies, on the floor. '.weapon' instead of a name is the whole class
//   lay(names, (P, spec) => …)               something long: made with its point at +z at any height, and then turned a little and set down
import * as THREE from 'three';
import { ball, bit, less, many, outline, pair, point, put, rod, sheet, slab, string, wound } from './bits.js';
import { figure } from './figure.js';
import { line, sm } from './shapes.js';

export const STEEL = 0xcfd6e0, CRUDE = 0x7d7a86, RUNED = 0xdcecd6, SILVER = 0xf4f8ff, BRONZE = 0xc88a44, IRON = 0x7a7e8a, GOLD = 0xf0bd40, WOOD = 0xa4693a, PALE = 0xd8b07a, HIDE = 0x7a4c2e, BONE = 0xf2e6cc, INK = 0x3a3440, WHITE = 0xf8f2e6, RED = 0xd1483f, METAL = { shine: 0.55, detail: 56 };
const YAW = 0.8, called = (names) => (typeof names === 'string' && names[0] === '.' ? { cls: names.slice(1).split('.') } : { name: names });
export const one = (names, make, o) => ({ ...called(names), ...o, make: (K, spec) => figure((P) => make(P, spec), { play: spec.play }) });
export const flat = (names, make) => one(names, make, { flat: true });
export const lay = (names, make) => ({ ...called(names), flat: true, yaw: YAW, make(K, spec) { const o = new THREE.Group(), g = figure((P) => make(P, spec), { play: spec.play }); g.rotation.y = YAW; o.add(g); const low = new THREE.Box3().setFromObject(g).min.y; if (Number.isFinite(low)) g.position.y = 0.004 - low; return o; } });

export const MAKERS = {
  plain: { metal: STEEL, grip: HIDE, wood: WOOD }, orc: { metal: CRUDE, grip: 0xb8946a, wood: 0x6f4d38, trim: BONE }, elf: { metal: RUNED, grip: 0x4f8a62, wood: PALE, trim: GOLD, rune: 0x3f9a72 },
  dwarf: { metal: 0xbcc4d0, grip: HIDE, wood: 0x8a5a34, trim: BRONZE }, silver: { metal: SILVER, grip: 0x4a68a8, wood: 0x6d7690, trim: SILVER },
};
const Y = 0.065;

// How wide a blade is along its length, 0 at the hilt and 1 at the point.
const EDGE = {
  plain: (t) => (t < 0.72 ? 1 - 0.12 * t : 0.914 * Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 1.7))), silver: (t) => (t < 0.62 ? 0.86 : 0.86 * (1 - ((t - 0.62) / 0.38) ** 1.5)),
  orc: (t) => (0.86 + 0.42 * t) * (t < 0.8 ? 1 : 1 - 0.85 * ((t - 0.8) / 0.2) ** 1.4), elf: (t) => 0.62 + 0.62 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 1.2 - (t > 0.6 ? 0.6 * ((t - 0.6) / 0.4) ** 1.3 : 0), dwarf: (t) => (t < 0.8 ? 1.3 : 1.3 * (1 - ((t - 0.8) / 0.2) ** 1.15)),
};
// A sign: a short stroke with a branch, in rows down the middle.
export const signs = (P, color, n, from, to, x = () => 0, y = Y + 0.03) => put(P, color, many(n, (i) => { const z = from + ((i + 0.5) / n) * (to - from), q = x(z), h = Math.min(0.026, ((to - from) / n) * 0.3); return i % 2 ? [rod([q - 0.022, y, z - h], [q, y, z + h * 0.6], 0.0135), rod([q + 0.022, y, z - h], [q, y, z + h * 0.6], 0.0135)] : [rod([q, y, z - h], [q, y, z + h], 0.0135), rod([q, y, z], [q + 0.026, y, z + h * 0.8], 0.0125)]; }), { k: 0.004, melt: 0, detail: 64 });
export function blade(P, who, from, to, w, { bend = 0, t = 0.028, color, runes } = {}) {
  const m = MAKERS[who], L = to - from, x = (z) => bend * Math.max(0, (z - from) / L) ** 2, edge = EDGE[who]; let f = sheet(outline((q) => [x(from + q * L), from + q * L, Math.max(0.004, w * edge(q))], 14), { y: Y, t, rim: 0.016, bevel: w * 0.95 });
  // An orc's has been used on something harder than it was. The rest have one long groove down the middle.
  if (who === 'orc') f = less(0.01, f, ball(w * 1.12, Y, from + L * 0.36, 0.034, 0.08, 0.03), ball(-w * 1.3, Y, from + L * 0.64, 0.036, 0.08, 0.028));
  else if (who !== 'elf') { const g = f.f; f = bit((a, b, c) => { const d = g(a, b, c); return Math.abs(d) > 0.03 ? d : d + 0.011 * line(a - x(c), w * 0.34) * sm(from + 0.03, from + 0.07, c) * sm(from + L * 0.74, from + L * 0.62, c); }, ...f.b); }
  put(P, color ?? m.metal, f, METAL); if (m.rune) signs(P, m.rune, runes ?? Math.round(L / 0.12), from + 0.05, from + L * 0.76, x);
}
// What a hand holds is wound with cord or hide, and each turn shows.
export const grip = (P, color, from, to, r = 0.036, y = Y, x = 0) => put(P, color, wound(rod([x, y, from], [x, y, to], r), (a, b, c) => c + 0.35 * (a - x), 0.05, 0.011, 0.3), { detail: 56 });
export function hilt(P, who, color, { z = -0.1, wide = 0.1, long = 0.14 } = {}) {
  const m = MAKERS[who], end = z - long, y = Y; grip(P, m.grip, z, end);
  const [guard, knob] = {
    plain: [[rod([-wide, y, z], [wide, y, z], 0.03), pair((s) => ball(s * wide, y, z, 0.036))], ball(0, y, end - 0.02, 0.046)], silver: [rod([-wide * 0.8, y, z], [wide * 0.8, y, z], 0.034, 0.034), ball(0, y, end - 0.018, 0.044, 0.038, 0.034)],
    orc: [string([[-wide * 1.05, y + 0.01, z + 0.05, 0.02], [-wide * 0.4, y, z - 0.005, 0.036], [wide * 0.4, y, z + 0.005, 0.034], [wide, y + 0.01, z - 0.045, 0.024]]), rod([-0.036, y, end - 0.015], [0.036, y, end - 0.02], 0.032)],
    elf: [string([[-wide, y, z + 0.075, 0.016], [-wide * 0.62, y, z + 0.012, 0.027], [0, y, z - 0.004, 0.034], [wide * 0.62, y, z + 0.012, 0.027], [wide, y, z + 0.075, 0.016]]), point([0, y, end + 0.01], [0, y, end - 0.07], 0.036, { flat: 0.8, tip: 0.35 })], dwarf: [slab(0, y, z, wide, 0.042, 0.036, 0.016), slab(0, y, end - 0.015, 0.046, 0.042, 0.034, 0.016)],
  }[who]; put(P, m.trim ?? color, [guard, knob], { ...METAL, k: 0.012 });
}
// A shaft, and the band in NetHack's colour that holds the head on it.
export function haft(P, { who = 'plain', from = -0.46, to = 0.22, r = 0.034, band = to - 0.06, color, wrap } = {}) {
  const m = MAKERS[who], shaft = string([[0, 0.06, from, r * 1.1], [0.004, 0.06, from + (to - from) * 0.35, r * 0.95], [-0.004, 0.06, from + (to - from) * 0.7, r], [0, 0.06, to, r * 0.95]]); put(P, m.wood, shaft, { detail: 48 });
  if (color !== undefined && band !== null) put(P, m.trim ?? color, wound(rod([0, 0.06, band - 0.045], [0, 0.06, band + 0.045], r + 0.015), (x, y, z) => z - band + 0.0225, 0.045, 0.01, 0.26), { detail: 54, ...(who === 'dwarf' || who === 'elf' ? { shine: 0.5 } : {}) });
  if (wrap) grip(P, m.grip, wrap[0], wrap[1], r + 0.009, 0.06);
}
// A string pulled tight, or a cord, never thinner than can be rolled between two fingers.
export const cord = (P, color, pts, r = 0.014) => put(P, color, string(pts.map((p) => [...p, r])), { detail: 58, melt: 0.01 });
