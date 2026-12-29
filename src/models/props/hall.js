// What the trophy room is built of (src/view/hall.js). One unit is one square of the map. Walls and floors are made to measure:
// `cols` is how wide. Things that hang on the wall have it at z = 0 and their middle at the middle of everything.
import { bench } from '../bodies/tools.js';
export const HIGH = 4.9, DEEP = 5.6, PANEL = [3.05, 3.3];      // the walls, the floor from front to back, and what hangs on the walls
const OAK = 0x9a6238, DARK = 0x6b4026, PLASTER = 0x58406e, STRIPE = 0x634a7a, GOLD = 0xf0b83a, STONE = 0xb9b2bc, PAPER = 0xf2e2bf, RUG = 0xb03a48, FRINGE = 0xe8b75a;
const one = (name, make) => ({ name, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } });
const [W, H] = PANEL;
export default [
  // Boards, and a runner down the length of the hall, all of one piece of clay. The back edge is at z = 0, the top at y = 0.
  one('hall-floor', (F, { cols = 6.6 }) => {
    F.put(OAK, [F.box(0, -0.16, DEEP / 2, cols / 2 - 0.012, 0.16, DEEP / 2, 0.05)], { d: 15, lumps: 0.5, paint: (x, y, z) => {
      if (z > 2.55 && z < 4.35) return z < 2.73 || z > 4.17 ? FRINGE : RUG; const row = Math.floor(z / 0.47), joint = ((x + row * 1.37) % 2.1 + 2.1) % 2.1; return z % 0.47 < 0.05 || joint < 0.05 ? DARK : row % 2 ? 0xa86d40 : OAK;
    } });
  }),
  one('hall-wall', (F, { cols = 6.6 }) => {
    const w = cols / 2 - 0.01; F.put(PLASTER, [F.box(0, HIGH / 2, -0.14, w, HIGH / 2, 0.14, 0.05)], { d: 12, lumps: 0.6, paint: (x) => (((x % 0.6) + 0.6) % 0.6 < 0.3 ? STRIPE : PLASTER) });
    F.put(DARK, [F.box(0, 0.2, 0.03, w, 0.2, 0.07, 0.04), F.box(0, HIGH - 0.13, 0.05, w, 0.13, 0.1, 0.05)], { d: 14, lumps: 0.6 }); F.put(OAK, [F.box(0, 0.44, 0.05, w, 0.05, 0.07, 0.04)], { d: 18, lumps: 0.6 });
  }),
  one('hall-pillar', (F) => {
    F.put(STONE, [F.box(0, 0.16, 0.1, 0.27, 0.16, 0.24, 0.05), F.rod([0, 0.3, 0.1], [0, HIGH - 0.35, 0.1], 0.19, 0.165), F.ring(0, 0.4, 0.1, 0.17, 0.05), F.ring(0, HIGH - 0.52, 0.1, 0.16, 0.045), F.box(0, HIGH - 0.18, 0.1, 0.28, 0.18, 0.25, 0.05)], { k: 0.05, d: 16 });
    F.put(GOLD, [F.coil([[0, 2.35, 0.27], [0, 2.25, 0.46], [0, 2.42, 0.52]], 0.035), F.disc(0, 2.46, 0.52, 0.1, 0.03)], { k: 0.02, d: 34, shine: 0.9 }); F.put(PAPER, [F.rod([0, 2.5, 0.52], [0, 2.72, 0.52], 0.055)], { d: 40 });
    const flame = F.put(0xffc648, [F.at(F.cone(0, 0, 0, 0.065, 0.012, 0.2, 0.03), [0, 2.78, 0.52])], { d: 44 }); flame.name = 'flame'; flame.material.emissive.set(0xff9a30); flame.material.emissiveIntensity = 0.9;
  }),
  // What the hero ends up on, with the words of the gravestone on its front, at z = 0.8. The top is at 1.5.
  one('hall-plinth', (F) => {
    F.put(STONE, [F.box(0, 0.13, 0, 1.28, 0.13, 0.8, 0.06), F.box(0, 0.75, 0, 1.1, 0.62, 0.64, 0.05), F.box(0, 1.39, 0, 1.24, 0.11, 0.76, 0.06)], { k: 0.06, d: 20, lumps: 0.7 });
    F.put(GOLD, F.both((s) => [F.ball(s * 1.12, 1.39, 0.77, 0.07), F.ball(s * 1.16, 0.13, 0.8, 0.07)]), { d: 30, shine: 0.9 });
  }),
  // A slab to cut words in, with a frame, on two nails.
  one('hall-tablet', (F) => {
    F.put(PAPER, [F.box(0, 0, 0.06, W / 2 - 0.09, H / 2 - 0.09, 0.05, 0.04)], { d: 14, lumps: 0.35, k: 0.02 });
    F.put(OAK, F.both((s) => [F.rod([s * (W / 2 - 0.07), -H / 2 + 0.07, 0.08], [s * (W / 2 - 0.07), H / 2 - 0.07, 0.08], 0.075), F.rod([-W / 2 + 0.07, s * (H / 2 - 0.07), 0.08], [W / 2 - 0.07, s * (H / 2 - 0.07), 0.08], 0.075)]), { k: 0.03, d: 16 });
    F.put(GOLD, F.both((a) => F.both((b) => F.ball(a * (W / 2 - 0.07), b * (H / 2 - 0.07), 0.13, 0.075))), { d: 34, shine: 0.9 });
  }),
  // The back of a cabinet, for whatever stands or hangs in it.
  one('hall-case', (F) => {
    F.put(0x7a4a2c, [F.box(0, 0, 0.04, W / 2 - 0.05, H / 2 - 0.05, 0.04, 0.03)], { d: 14, lumps: 0.5 });
    F.put(DARK, F.both((s) => [F.box(s * (W / 2 - 0.05), 0, 0.16, 0.05, H / 2, 0.16, 0.03), F.box(0, s * (H / 2 - 0.05), 0.16, W / 2, 0.05, 0.16, 0.03)]), { k: 0.02, d: 16, lumps: 0.6 });
  }),
  one('hall-shelf', (F) => { F.put(OAK, [F.box(0, -0.035, 0.25, W / 2 - 0.12, 0.035, 0.24, 0.02)], { d: 20, lumps: 0.5 }); }),
  // A shield of wood to mount a creature on. It stands on the ledge, at y = 0, z = 0.17.
  one('hall-mount', (F) => {
    F.put(OAK, [F.sheet([[-0.3, 0.6], [0, 0.66], [0.3, 0.6], [0.3, 0.12], [0.17, -0.1], [0, -0.2], [-0.17, -0.1], [-0.3, 0.12]], 0.02, 0.02)], { d: 34, lumps: 0.6 }); F.put(DARK, [F.box(0, -0.03, 0.14, 0.24, 0.03, 0.13, 0.025)], { d: 40, lumps: 0.6 });
  }),
  one('hall-cup', (F) => {
    F.put(GOLD, [F.cut(F.cone(0, 0.02, 0, 0.055, 0.12, 0.17, 0.02), F.ball(0, 0.2, 0, 0.09, 0.09, 0.09)), F.rod([0, -0.07, 0], [0, 0.04, 0], 0.024, 0.032), F.disc(0, -0.08, 0, 0.07, 0.018, 0.01), ...F.both((s) => F.coil([[s * 0.1, 0.15, 0], [s * 0.18, 0.15, 0], [s * 0.16, 0.05, 0], [s * 0.07, 0.04, 0]], 0.018))], { k: 0.015, d: 74, shine: 1 }); F.put(DARK, [F.box(0, -0.125, 0, 0.08, 0.03, 0.08, 0.012)], { d: 60 });
  }),
  one('hall-rosette', (F) => {
    F.put(0x4f7fc4, [F.sheet([[-0.02, 0], [-0.13, -0.2], [-0.075, -0.18], [-0.05, -0.23], [0.04, -0.02]], 0.008, 0.01), F.sheet([[0.02, 0], [0.13, -0.2], [0.075, -0.18], [0.05, -0.23], [-0.04, -0.02]], 0.008, 0.01)], { k: 0.01, d: 66 });
    F.put(0x6ea0e0, F.round(9, (c, s) => F.ball(c * 0.09, 0.03 + s * 0.09, 0.03, 0.038, 0.038, 0.022)).concat(F.ball(0, 0.03, 0.03, 0.09, 0.09, 0.024)), { k: 0.012, d: 66 }); F.put(PAPER, [F.ball(0, 0.03, 0.05, 0.058, 0.058, 0.02)], { d: 74 });
  }),
  // One of six, made as tall as it deserves. It is one high.
  one('hall-column', (F) => { F.put(0xf08a5a, [F.rod([0, 0.15, 0], [0, 0.85, 0], 0.15), F.disc(0, 0.5, 0, 0.15, 0.5, 0.05)], { k: 0.03, d: 30, shine: 0.6 }); }),
];
