// Things that are only there for a moment. NetHack gives their colour: orange for fire, white for cold, and so on.
// Beams run along z, one square long; the view turns them.
import { bench } from '../bodies/tools.js';
const one = (name, make) => ({ name, make(K, { color }) { const F = bench(K), i = F.group(0, 0, 0); make(F, color, (c) => light(c), i); return F.g; } });
const light = (c, k = 0.55) => [16, 8, 0].reduce((n, s) => n | (Math.round(((c >> s) & 255) + (255 - ((c >> s) & 255)) * k) << s), 0);
const star = (F, r, w, n = 5, z = 0) => F.round(n, (c, s) => F.rod([0, 0, z], [c * r, s * r, z], w, w * 0.25), Math.PI / 2), glow = { shine: 1 };
const puff = (F, r, into, color, seed) => F.put(color, F.many(7, (i) => { const a = i * 2.4 + seed, y = 0.3 + ((i * 37 + seed * 11) % 7) / 7 * r * 0.9; return F.ball(Math.cos(a) * r * 0.62, y, Math.sin(a) * r * 0.62, r * (0.42 + ((i * 13 + seed) % 4) * 0.05)); }).concat(F.ball(0, 0.34 + r * 0.2, 0, r * 0.7)), { into, k: 0.05, ...glow });

export default [
  one('beam', (F, c, l, into) => { F.put(c, [F.coil([[0.0, 0, -0.52], [0.09, 0.04, -0.26], [-0.08, -0.04, 0], [0.09, 0.04, 0.26], [0.0, 0, 0.52]], 0.095)], { into, ...glow }); F.put(l(c), [F.coil([[0, 0.06, -0.52], [-0.07, 0.11, -0.2], [0.07, 0.06, 0.1], [0, 0.07, 0.52]], 0.042), F.ball(0.17, 0.07, -0.15, 0.045), F.ball(-0.18, -0.02, 0.16, 0.055), F.ball(0.14, -0.1, 0.36, 0.036)], { into, k: 0.006, ...glow }); into.position.y = 0.45; }),
  one('burst', (F, c, l, into) => { puff(F, 0.42, into, c, 1); F.put(l(c), F.round(7, (x, z, i) => F.rod([x * 0.2, 0.42, z * 0.2], [x * 0.5, 0.55 + 0.14 * (i % 3), z * 0.5], 0.08, 0.016)), { into, k: 0.01, ...glow }); }),
  one('blast', (F, c, l, into) => { puff(F, 0.34, into, c, 3); F.put(l(c), [F.ball(0.1, 0.62, 0.16, 0.1), F.ball(-0.16, 0.5, 0.2, 0.075), F.ball(0.02, 0.36, 0.33, 0.06)], { into, k: 0.01, ...glow }); }),
  one('cloud', (F, c, l, into) => puff(F, 0.36, into, light(c, 0.25), 2)),
  one('dust', (F, c, l, into) => { F.put(0xc8a070, F.many(8, (i) => { const a = i * 2.4; return F.ball(Math.cos(a) * 0.22, 0.2 + (i % 4) * 0.13, Math.sin(a) * 0.22, 0.05 + (i % 3) * 0.024); }), { into, k: 0.004 }); F.put(0xf3cd4b, [F.coil([[0, 0.12, -0.1], [0.14, 0.3, 0], [0, 0.42, 0.12], [-0.12, 0.55, 0], [0, 0.68, -0.06]], 0.055, 0.02)], { into, ...glow }); }),
  one('flash', (F, c, l, into) => { F.put(0xfff6c8, star(F, 0.4, 0.09, 8), { into, k: 0.03, ...glow }); F.put(0xf3cd4b, [F.ball(0, 0, 0.02, 0.15)], { into, ...glow }); into.position.y = 0.5; into.rotation.x = -0.6; }),
  one('spark', (F, c, l, into) => { F.put(0x74a9ec, [F.ring(0, 0.1, 0, 0.4, 0.034)], { into, ...glow }); F.put(0xf6f0ff, F.round(4, (x, z, i) => star(F, 0.13, 0.042, 4).map((s) => F.at(s, [x * 0.4, 0.3 + (i % 2) * 0.32, z * 0.4]))), { into, k: 0.004, d: 44, ...glow }); }),
  one('spot', (F, c, l, into) => F.put(0x9ccb4f, [F.ring(0, 0.05, 0, 0.17, 0.034)], { into, ...glow })),
  // One of the eight walls around someone who has been swallowed. It stands to the north and faces the hero.
  one('gullet', (F, c, l, into) => { F.put(c, [F.box(0, 0.42, -0.12, 0.52, 0.45, 0.24, 0.16), ...F.many(3, (i) => F.rod([(i - 1) * 0.33, 0.1, 0.12], [(i - 1) * 0.33, 0.8, 0.08], 0.13))], { into, k: 0.07, lumps: 2, ...glow }); F.put(l(c), [F.rod([-0.17, 0.62, 0.16], [-0.17, 0.4, 0.2], 0.036, 0.055), F.rod([0.17, 0.72, 0.13], [0.17, 0.56, 0.18], 0.03, 0.05), F.ball(-0.4, 0.3, 0.2, 0.05)], { into, k: 0.004, ...glow }); }),
  one('writing', (F, c, l, into) => F.put(0x6e4d3a, F.many(3, (i) => F.coil([[-0.3, 0.018, i * 0.17 - 0.17], [-0.18, 0.018, i * 0.17 - 0.23], [-0.06, 0.018, i * 0.17 - 0.13], [0.08, 0.018, i * 0.17 - 0.22], [0.2 + (i % 2) * 0.1, 0.018, i * 0.17 - 0.16]], 0.022)), { into, k: 0.004, d: 58 })),
  one('heart', (F, c, l, into) => { F.put(0xf0708a, [...F.both((s) => F.rod([0, -0.08, 0], [s * 0.055, 0.035, 0], 0.03, 0.06))], { into, k: 0.03, ...glow }); }),
  // For fights: the sweep of a blade, three scratches, a snap of teeth and the star where a blow lands. They face +z.
  one('swipe', (F, c, l, into) => F.put(0xfff6e2, [F.coil(F.many(11, (i) => { const a = -1.15 + i * 0.23; return [[Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4 - 0.28]]; }), 0.008, 0.05)], { into, ...glow, lumps: 0.4 })),
  one('scratch', (F, c, l, into) => F.put(0xfff6e2, F.many(3, (i) => F.coil([[(i - 1) * 0.13 + 0.07, 0.17, 0], [(i - 1) * 0.13, 0.02, 0.08], [(i - 1) * 0.13 - 0.05, -0.16, 0.02]], 0.028, 0.009)), { into, k: 0.002, ...glow, lumps: 0.4 })),
  one('chomp', (F) => { for (const [name, s] of [['upper', 1], ['lower', -1]]) F.part(name, [0, 0, 0], () => { F.put(0xfffaf0, F.many(5, (i) => { const x = (i - 2) * 0.1; return F.rod([x, s * 0.1, 0.05 - x * x], [x, s * 0.015, 0.06 - x * x], 0.048, 0.012); }), { k: 0.002, ...glow, lumps: 0.4 }); }); }),
  one('pow', (F, c, l, into) => { F.put(0xf0893a, star(F, 0.27, 0.07, 7), { into, k: 0.03, ...glow, lumps: 0.4 }); F.put(0xffe27a, star(F, 0.17, 0.06, 7, 0.05), { into, k: 0.03, ...glow, lumps: 0.4 }); }),
];
