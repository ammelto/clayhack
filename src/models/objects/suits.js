// Body armor, standing up like a little headless guard, and the hats that have their own shape.
// Cornuthaums and dunce caps are both 'conical hats' until they are on your head, so they share a model.
import { BELT, HIDE, SUITS, dark, scales } from '../bodies/outfit.js';
import { bench, paint } from '../bodies/tools.js';
const one = (name, make, o) => ({ name, ...o, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } });
const GOLD = 0xf2c23c;

const suit = (name, { mark, shine, plates, coat, belt, gem, long }) => one(name, (F, { color: c }) => {
  const color = coat ?? c, body = [F.box(0, 0.25, 0, 0.165, 0.2, 0.09, 0.07), ...F.both((s) => F.rod([s * 0.14, 0.39, 0], [s * 0.27, 0.29, 0.03], 0.077)), long && F.cone(0, 0, 0, 0.24, 0.14, 0.24, 0.04)];
  F.put(color, [F.cut(F.melt(0.05, ...body.filter(Boolean)), F.ball(0, 0.48, 0, 0.09))], { shine, paint: mark && mark(color), d: 44 });
  if (plates) F.put(plates === true ? color : plates, [F.ball(-0.075, 0.34, 0.07, 0.085, 0.085, 0.05), F.ball(0.075, 0.34, 0.07, 0.085, 0.085, 0.05), ...F.both((s) => F.ball(s * 0.2, 0.39, 0, 0.1, 0.07, 0.095))], { shine, k: 0.015 });
  F.put(belt ?? BELT, [F.ring(0, 0.14, 0, 0.145, 0.034)]); if (gem) F.put(gem, [F.ball(0, 0.14, 0.17, 0.04)], { shine: 1 });
});

const dragons = Object.entries(HIDE).flatMap(([c, hide]) => [
  one(`${c} dragon scale mail`, (F) => { const p = scales(hide); F.put(hide, [F.cut(F.melt(0.05, F.box(0, 0.25, 0, 0.17, 0.21, 0.095, 0.07), ...F.both((s) => F.rod([s * 0.14, 0.4, 0], [s * 0.27, 0.3, 0.03], 0.08))), F.ball(0, 0.49, 0, 0.09))], { paint: p, shine: 0.9, d: 46 }); F.put(0xf6ecd6, F.both((s) => [0, 1].map((i) => F.rod([s * (0.17 + i * 0.075), 0.44 - i * 0.05, 0], [s * (0.21 + i * 0.11), 0.57 - i * 0.08, -0.02], 0.034, 0.008))), { k: 0.004 }); F.put(GOLD, [F.ring(0, 0.13, 0, 0.15, 0.03), F.ball(0, 0.13, 0.175, 0.042)], { shine: 1, k: 0.01 }); }),
  one(`${c} dragon scales`, (F) => F.put(hide, F.many(7, (i) => { const a = i * 2.4, r = i ? 0.15 + (i % 2) * 0.06 : 0; return F.at(F.ball(0, 0, 0, 0.12, 0.026, 0.145), [Math.cos(a) * r, 0.035 + (i % 3) * 0.035, Math.sin(a) * r], { y: a, x: 0.12 }); }), { k: 0.004, shine: 0.9, paint: (x, y, z) => (Math.sin(Math.hypot(x, z) * 48) > 0.62 ? dark(hide, 0.8) : hide) }), { flat: true }),
]);

export default [
  ...dragons,
  ...Object.entries(SUITS).map(([name, o]) => suit(name, o)),
  one('leather jacket', (F) => { F.put(0x3a3038, [F.cut(F.melt(0.05, F.box(0, 0.23, 0, 0.16, 0.18, 0.09, 0.07), ...F.both((s) => F.rod([s * 0.14, 0.36, 0], [s * 0.28, 0.17, 0.03], 0.072))), F.ball(0, 0.45, 0, 0.09))], { shine: 0.8 }); F.put(0xd9dde4, [F.rod([0, 0.08, 0.1], [0, 0.34, 0.095], 0.016)], { shine: 1 }); F.put(0x4a3f48, F.both((s) => F.rod([s * 0.04, 0.3, 0.09], [s * 0.11, 0.39, 0.06], 0.036, 0.024))); }),
  one('Hawaiian shirt', (F) => { F.put(0x3aa0d0, [F.cut(F.melt(0.05, F.box(0, 0.21, 0, 0.165, 0.17, 0.085, 0.07), ...F.both((s) => F.rod([s * 0.14, 0.33, 0], [s * 0.25, 0.26, 0.03], 0.078))), F.ball(0, 0.42, 0, 0.09))]); for (const [c, x, y] of [[0xffe04a, -0.09, 0.27], [0xf06a9a, 0.08, 0.31], [0xffffff, 0.09, 0.14], [0xf0822c, -0.07, 0.12], [0x7fdc6a, 0.0, 0.21]]) F.put(c, F.round(5, (cs, s) => F.ball(x + cs * 0.026, y + s * 0.026, 0.09, 0.02, 0.02, 0.013)), { k: 0.004, d: 66 }); }),
  one('T-shirt', (F) => { F.put(0xf6f4f0, [F.cut(F.melt(0.05, F.box(0, 0.21, 0, 0.165, 0.17, 0.085, 0.07), ...F.both((s) => F.rod([s * 0.14, 0.33, 0], [s * 0.25, 0.26, 0.03], 0.078))), F.ball(0, 0.42, 0, 0.09))]); F.put(0xd1483f, F.both((s) => F.ball(s * 0.03, 0.24, 0.09, 0.042, 0.042, 0.018)).concat(F.rod([0, 0.17, 0.09], [0, 0.23, 0.09], 0.018, 0.045)), { k: 0.015, d: 60 }); }),

  one(['cornuthaum', 'dunce cap'], (F) => { F.put(0x4a72c4, [F.cone(0, 0, 0, 0.21, 0.02, 0.56, 0.02)]); F.put(GOLD, [F.ring(0, 0.035, 0, 0.205, 0.034), ...[[0, 0.18, 0.15], [0.09, 0.28, 0.07], [-0.08, 0.27, 0.08], [0.02, 0.38, 0.075]].map(([x, y, z]) => F.ball(x, y, z, 0.026))], { k: 0.002, shine: 1 }); }),
  one('fedora', (F) => { F.put(0x8a5a3a, [F.disc(0, 0.04, 0, 0.32, 0.026), F.cut(F.cone(0, 0.03, 0, 0.19, 0.15, 0.21, 0.05), F.rod([0, 0.29, -0.13], [0, 0.29, 0.13], 0.06))], { k: 0.04 }); F.put(0x3a2a24, [F.ring(0, 0.09, 0, 0.18, 0.026)]); }),
  one('dented pot', (F) => { F.put(0x5a5a68, [F.cut(F.cut(F.cone(0, 0, 0, 0.24, 0.2, 0.25, 0.04), F.ball(0.13, 0.24, 0.17, 0.09)), F.ball(-0.2, 0.12, 0.14, 0.07))], { shine: 0.8 }); F.put(0x3a3a46, [F.rod([0.2, 0.06, 0], [0.44, 0.06, 0], 0.034), F.ring(0, 0.03, 0, 0.235, 0.028)]); }),
  one('dwarvish iron helm', (F) => { F.put(0xe8b03a, [F.keep(F.ball(0, 0.05, 0, 0.23, 0.27, 0.25), F.box(0, 0.25, 0, 0.4, 0.23, 0.4, 0.02)), F.disc(0, 0.045, 0.04, 0.27, 0.026), F.rod([0, 0.25, 0.19], [0, 0.31, -0.12], 0.036)], { k: 0.02, shine: 0.9 }); F.put(0xfff4c0, [F.ball(0, 0.2, 0.225, 0.052, 0.052, 0.034)], { shine: 1 }); }),
  one('elven leather helm', (F) => { F.put(0x6a8a4a, [F.cone(0, 0.01, 0, 0.22, 0.05, 0.28, 0.04), F.rod([0, 0.06, 0.15], [0, 0.06, 0.32], 0.07, 0.024)], { k: 0.05 }); F.put(0xd1483f, [F.rod([0.16, 0.1, -0.03], [0.24, 0.36, -0.16], 0.036, 0.012)]); }), one('orcish helm', (F) => { F.put(0x6a6870, [F.keep(F.ball(0, 0.04, 0, 0.22, 0.23, 0.22), F.box(0, 0.23, 0, 0.4, 0.22, 0.4, 0.02)), F.ring(0, 0.04, 0, 0.215, 0.034)], { k: 0.01, shine: 0.7 }); F.put(0xf6ecd6, F.both((s) => F.coil([[s * 0.2, 0.13, 0], [s * 0.31, 0.16, 0], [s * 0.35, 0.29, 0]], 0.045, 0.012))); }),
  one('mummy wrapping', (F) => F.put(0xf0e6cc, [F.coil(F.many(22, (i, t) => [[Math.cos(i * 0.9) * (0.2 - t * 0.09), 0.06 + t * 0.2, Math.sin(i * 0.9) * (0.2 - t * 0.09)]]), 0.052), F.coil([[0.18, 0.06, 0.05], [0.3, 0.035, 0.14], [0.38, 0.035, 0.06]], 0.036, 0.03)], { k: 0.006, paint: paint.bands(0xf0e6cc, 0xc8b890, 70, 0.2, 0.75) })),
  one('alchemy smock', (F) => { F.put(0xf6f4f0, [F.box(0, 0.24, 0, 0.17, 0.23, 0.03, 0.03), F.coil([[-0.11, 0.46, 0], [-0.08, 0.57, 0], [0.08, 0.57, 0], [0.11, 0.46, 0]], 0.022)], { k: 0.02 }); F.put(0x9ccb4f, [F.ball(-0.06, 0.3, 0.035, 0.045, 0.045, 0.014), F.ball(0.08, 0.13, 0.035, 0.036, 0.036, 0.014)], { k: 0.004 }); F.put(0xe4ddd2, [F.box(0, 0.19, 0.036, 0.08, 0.055, 0.014, 0.012)]); }),
];
