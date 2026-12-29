// What hangs on a wall. The wall is at z = 0 and its top is at y = 0.7; the room is towards +z.
// `tint`: the first piece takes the level's colour. `glow`: pieces that shine by their own light, by number.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const IRON = 0x4c4654, WOOD = 0x8a5a36, BONE = 0xf0e6d2, GOLD = 0xe8b84a;
const flame = (F, y, z, s = 1) => { F.put(0xff8a30, [F.ball(0, y, z, 0.07 * s, 0.08 * s, 0.065 * s), F.rod([0, y + 0.03 * s, z], [0.02 * s, y + 0.2 * s, z], 0.055 * s, 0.01), F.rod([-0.035 * s, y, z], [-0.06 * s, y + 0.12 * s, z], 0.035 * s, 0.008)], { k: 0.04, shine: 1 }); F.put(0xffdf70, [F.ball(0, y - 0.005, z + 0.045 * s, 0.038 * s, 0.055 * s, 0.03 * s)], { shine: 1 }); };
const torch = (lit) => (F) => { F.put(WOOD, [F.rod([0, 0.24, 0.05], [0, 0.52, 0.17], 0.035, 0.05)]); F.put(IRON, [F.box(0, 0.31, 0.02, 0.07, 0.1, 0.025, 0.02), F.at(F.ring(0, 0, 0, 0.055, 0.02), [0, 0.5, 0.16], { x: 0.4 })], { k: 0.01 }); if (lit) flame(F, 0.59, 0.18, 1.15); else F.put(0x2c2630, [F.ball(0, 0.56, 0.18, 0.055, 0.05, 0.055)], { lumps: 2 }); };
const lantern = (lit) => (F) => { F.put(IRON, [F.rod([0, 0.62, 0], [0, 0.66, 0.2], 0.024), F.rod([0, 0.66, 0.2], [0, 0.56, 0.2], 0.014), F.cone(0, 0.49, 0.2, 0.12, 0.03, 0.09, 0.015), F.disc(0, 0.24, 0.2, 0.11, 0.022)], { k: 0.008 }); F.put(lit ? 0xffcf62 : 0x5e5a62, [F.ball(0, 0.37, 0.2, 0.095, 0.125, 0.095)], { shine: 1 }); F.put(IRON, F.round(4, (c, s) => F.rod([c * 0.095, 0.25, 0.2 + s * 0.095], [c * 0.095, 0.5, 0.2 + s * 0.095], 0.014), Math.PI / 4), { k: 0.002 }); };
export default [
  one('torch', torch(true), { glow: [2, 3] }), one('torch-out', torch(false)),
  one('lantern', lantern(true), { glow: [1] }), one('lantern-out', lantern(false)),
  one('banner', (F) => {
    F.put(0xf4f0ea, [F.at(F.sheet([[-0.2, 0.62], [0.2, 0.62], [0.19, 0.14], [0.1, 0.22], [0, 0.08], [-0.1, 0.22], [-0.19, 0.14]], 0.012, 0.014), [0, 0, 0.045])]);
    F.put(GOLD, [F.rod([-0.26, 0.64, 0.05], [0.26, 0.64, 0.05], 0.026), F.ball(-0.28, 0.64, 0.05, 0.042), F.ball(0.28, 0.64, 0.05, 0.042), F.at(F.box(0, 0, 0, 0.066, 0.066, 0.012, 0.01), [0, 0.42, 0.075], { z: Math.PI / 4 })], { k: 0.006 });
  }, { tint: true }),
  one('crest', (F) => { F.put(0xf4f0ea, [F.at(F.sheet([[-0.17, 0.17], [0.17, 0.17], [0.16, -0.02], [0, -0.2], [-0.16, -0.02]], 0.02, 0.025), [0, 0.41, 0.05])]); F.put(GOLD, [F.rod([0, 0.27, 0.1], [0, 0.53, 0.1], 0.024), F.rod([-0.11, 0.45, 0.1], [0.11, 0.45, 0.1], 0.024)], { k: 0.01 }); }, { tint: true }),
  one('vines', (F) => {
    const stems = [[-0.24, 0.16], [-0.06, 0.02], [0.13, 0.22], [0.28, 0.36]]; F.put(0x4f7f3c, stems.map(([x, y], i) => F.coil([[x, 0.74, -0.02], [x + 0.03, 0.62, 0.05], [x - 0.03, (0.62 + y) / 2, 0.05], [x + 0.01 * i, y, 0.045]], 0.024, 0.014)), { k: 0.004 });
    F.put(0x7cb24e, stems.flatMap(([x, y], i) => F.many(Math.round((0.7 - y) / 0.13), (j) => F.ball(x + (j % 2 ? 0.045 : -0.045), 0.66 - j * 0.13, 0.065, 0.052, 0.034, 0.022))), { k: 0.002 }); F.put(0xf2c4d8, [F.ball(-0.06, 0.05, 0.065, 0.04, 0.036, 0.03), F.ball(0.28, 0.4, 0.075, 0.036, 0.032, 0.028)], { k: 0.002 });
  }),
  one('beam', (F) => { F.put(0x9a6a3e, [F.box(-0.36, 0.36, 0.04, 0.065, 0.4, 0.06, 0.03), F.box(0.36, 0.36, 0.04, 0.065, 0.4, 0.06, 0.03)], { k: 0.004 }); F.put(0xb07c48, [F.box(0, 0.68, 0.06, 0.5, 0.075, 0.075, 0.03)]); F.put(IRON, F.both((s) => [F.ball(s * 0.36, 0.68, 0.14, 0.028)]), { k: 0.002 }); }),
  one('skull', (F) => { F.put(BONE, [F.ball(0, 0.46, 0.07, 0.15, 0.13, 0.1), F.box(0, 0.32, 0.09, 0.075, 0.055, 0.06, 0.03)], { k: 0.05 }); F.put(0x6a4438, F.both((s) => F.coil([[s * 0.12, 0.54, 0.06], [s * 0.26, 0.6, 0.08], [s * 0.3, 0.74, 0.1]], 0.042, 0.012))); F.put(0x2a1a20, [...F.both((s) => F.ball(s * 0.06, 0.45, 0.155, 0.036, 0.04, 0.024)), F.ball(0, 0.385, 0.165, 0.016, 0.022, 0.014)], { k: 0.002 }); }),
  one('chains', (F) => F.put(0x5a525e, F.both((s) => F.many(5, (i) => F.at(F.ring(0, 0, 0, 0.046, 0.017), [s * 0.17, 0.64 - i * 0.082, 0.045], i % 2 ? { x: Math.PI / 2 } : { x: Math.PI / 2, y: Math.PI / 2 }))), { k: 0.002, shine: 0.8 })),
];
