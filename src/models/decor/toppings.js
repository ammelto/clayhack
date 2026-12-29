// What stands on top of a wall, or on the corner of a room. Small enough not to hide what is behind.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const IRON = 0x4c4654, BONE = 0xf0e6d2;
const cap = (F, x, z, h, r, color) => { F.put(0xf2e6d0, [F.rod([x, 0, z], [x * 1.15, h, z], r * 0.42, r * 0.34)]); F.put(color, [F.keep(F.ball(x * 1.15, h - 0.01, z, r, r * 0.85, r), F.box(x * 1.15, h + r / 2, z, r * 1.2, r / 2 + 0.01, r * 1.2, 0.01))]); F.put(0xfaf2e4, F.round(3, (c, s, i) => F.ball(x * 1.15 + c * r * 0.55, h + r * (0.55 + 0.04 * i), z + s * r * 0.55, r * 0.2, r * 0.13, r * 0.2), h * 9), { k: 0.002 }); };
const spire = (F, color, list, shine) => F.put(color, list.map(([x, z, r, h, l = 0]) => F.rod([x, r * 0.5, z], [x + l, h, z], r, 0.018)), { k: 0.04, lumps: 1.4, shine });
export default [
  one('mushrooms', (F) => { cap(F, -0.12, 0.02, 0.13, 0.11, 0xd8564a); cap(F, 0.13, -0.06, 0.09, 0.08, 0xe89a4a); }),
  one('toadstool', (F) => cap(F, 0, 0, 0.24, 0.27, 0xd8564a)),
  one('urn', (F) => { F.put(0xc89a78, [F.ball(0, 0.13, 0, 0.12, 0.12, 0.12), F.disc(0, 0.25, 0, 0.06, 0.035), F.ring(0, 0.285, 0, 0.066, 0.02), F.disc(0, 0.02, 0, 0.075, 0.02)], { k: 0.02 }); F.put(0x6a7fb8, [F.ring(0, 0.145, 0, 0.12, 0.015)]); }),
  one('crystals', (F) => { F.put(0x9fe4e6, [[0, 0, 0.075, 0.32, 0.02], [-0.12, 0.04, 0.055, 0.2, -0.08], [0.12, 0.02, 0.05, 0.17, 0.08]].map(([x, z, r, h, l]) => F.rod([x, 0.02, z], [x + l, h, z], r, r * 0.35)), { k: 0.006, shine: 1 }); }),
  one('stalagmite', (F) => spire(F, 0xb09070, [[0, 0, 0.17, 0.42], [-0.17, 0.08, 0.1, 0.2], [0.17, -0.05, 0.11, 0.25]])),
  one('pillar', (F) => { F.put(0xc9bfd4, [F.box(0, 0.05, 0, 0.3, 0.05, 0.3, 0.04), F.disc(0, 0.16, 0, 0.19, 0.08), F.box(0, 0.26, 0, 0.25, 0.04, 0.25, 0.03)], { k: 0.012 }); F.put(0xe8b84a, [F.ball(0, 0.39, 0, 0.12)]); }),
  one('ball', (F) => { F.put(0xf3e6d0, [F.ball(0, 0.15, 0, 0.15)], { paint: (x, y, z) => (Math.abs(y - 0.15 + x * 0.35) < 0.045 ? 0xd8604c : 0xf3e6d0) }); }),
  one('blocks', (F) => { F.put(0xe0a83a, [F.at(F.box(0, 0, 0, 0.1, 0.1, 0.1, 0.03), [-0.1, 0.1, 0.02], { y: 0.3 })]); F.put(0xd8604c, [F.at(F.box(0, 0, 0, 0.085, 0.085, 0.085, 0.03), [0.12, 0.085, -0.02], { y: -0.4 })]); F.put(0x6aa85a, [F.at(F.box(0, 0, 0, 0.075, 0.075, 0.075, 0.03), [-0.02, 0.275, 0.01], { y: 0.7 })]); }),
  one('spikes', (F) => spire(F, 0x6a3a38, [[-0.2, 0, 0.07, 0.22, -0.03], [0, 0.03, 0.09, 0.32], [0.2, -0.02, 0.07, 0.2, 0.04]])),
  one('horns', (F) => { F.put(0x4a2c30, [F.box(0, 0.06, 0, 0.26, 0.06, 0.26, 0.04), F.ball(0, 0.14, 0, 0.17, 0.12, 0.15)], { k: 0.04 }); F.put(BONE, F.both((s) => F.coil([[s * 0.1, 0.18, 0], [s * 0.26, 0.28, 0.02], [s * 0.24, 0.48, 0.05], [s * 0.15, 0.55, 0.07]], 0.06, 0.012))); }),
  // At the side of a hallway: a post with a small flame.
  one('stake', (F) => { F.put(IRON, [F.rod([0, 0, 0], [0, 0.5, 0], 0.035, 0.03), F.cone(0, 0.47, 0, 0.04, 0.1, 0.1, 0.015)], { k: 0.01 }); F.put(0xff9a3a, [F.ball(0, 0.62, 0, 0.075, 0.075, 0.075), F.rod([0, 0.62, 0], [0.015, 0.8, 0], 0.055, 0.01)], { k: 0.04, shine: 1 }); }, { glow: [1] }),
];
