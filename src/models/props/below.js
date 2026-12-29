// What lives on the hills far below the dungeon, and the tools left lying about at the edges of the world (view/below.js). Tiny, and nothing like
// what NetHack has: nobody can go there. The hill is at y = 0, and each fits a circle about 0.8 across its middle; the tools are bigger.
//
// `life(part, t, luck)` moves the parts by name, twelve times a second. Whatever lives here keeps still, but for a blink or a sudden start.
// Pieces with userData.glow shine by their own light, and a flame comes in several takes (bodies/flame.js).
import { bench } from '../bodies/tools.js';
import { flame } from '../bodies/flame.js';
import { fidget } from '../bodies/squashed.js';

const one = (name, make, life) => ({ name: `below-${name}`, life, make(K) { const F = bench(K); make(F, (m) => { m.userData.glow = true; return m; }); return F.g; } });
const CREAM = 0xf6e8d0, RED = 0xc8503c, WOOD = 0x8a5a36, STONE = 0xa9a3b4, LIGHT = 0xffcf62, DARK = 0x241a26, SKIN = 0xb9a08c;
const hut = (x, z, s, h = 0.2) => ({ x, z, s, h }), huts = (F, glow, list, roof) => {
  F.put(CREAM, list.map(({ x, z, s, h }) => F.disc(x, h * s * 0.5 - 0.07, z, 0.13 * s, h * s * 0.5 + 0.07, 0.03)), { k: 0.004, d: 40 }); F.put(roof, list.map(({ x, z, s, h }) => F.cone(x, h * s - 0.01, z, 0.185 * s, 0.012, 0.21 * s, 0.02)), { k: 0.004, d: 40 });
  glow(F.put(LIGHT, list.flatMap(({ x, z, s, h }) => [-0.055, 0.055].map((d) => F.ball(x + d * s, h * s * 0.58, z + 0.122 * s, 0.024 * s, 0.032 * s, 0.018))), { k: 0.002, d: 60, shine: 1 }));
};
// Eyes that look out of the dark. Now and then they are gone for a moment.
const peep = (part, t, luck) => { const o = part('eyes'); if (!o) return; const u = (t + luck * 40) % (9 + luck * 5), lid = fidget(t + luck * 30).lid, gone = u < 1.6; o.scale.set(1, gone ? 0.001 : Math.max(0.08, lid), 1); };

export default [
  one('hamlet', (F, glow) => { huts(F, glow, [hut(-0.34, 0.12, 1.05), hut(0.04, -0.2, 1.35, 0.26), hut(0.4, 0.06, 0.95), hut(0.08, 0.34, 0.8)], RED); F.put(0x6d9a52, [F.ball(-0.12, 0.02, 0.4, 0.09, 0.11, 0.09), F.ball(0.44, 0.01, 0.34, 0.075, 0.1, 0.075), F.ball(-0.42, 0.02, -0.2, 0.1, 0.12, 0.1)], { k: 0.02 }); }),
  one('well', (F, glow) => { huts(F, glow, [hut(-0.38, -0.12, 1.1)], 0x4a72c4); F.put(STONE, [F.cut(F.disc(0.2, 0.1, 0.12, 0.17, 0.1, 0.03), F.disc(0.2, 0.2, 0.12, 0.11, 0.14, 0.02))]); F.put(WOOD, [F.rod([0.04, 0.1, 0.12], [0.04, 0.42, 0.12], 0.022), F.rod([0.36, 0.1, 0.12], [0.36, 0.42, 0.12], 0.022), F.rod([0.02, 0.36, 0.12], [0.38, 0.36, 0.12], 0.018)], { k: 0.004 }); F.put(RED, [F.at(F.box(0, 0, 0, 0.23, 0.016, 0.1, 0.012), [0.2, 0.46, 0.18], { x: 0.6 }), F.at(F.box(0, 0, 0, 0.23, 0.016, 0.1, 0.012), [0.2, 0.46, 0.06], { x: -0.6 })], { k: 0.004 }); }),
  one('pond', (F) => {
    F.put(0x8a7a58, [F.ring(0, 0.03, 0, 0.55, 0.075)], { lumps: 1.6 }); F.put(0x5aa6c8, [F.disc(0, 0.035, 0, 0.54, 0.03, 0.02)], { shine: 1 }); F.put(0x6fae4c, [F.disc(-0.2, 0.075, 0.18, 0.12, 0.012, 0.01), F.disc(0.28, 0.075, -0.1, 0.09, 0.012, 0.01), F.ball(0.02, 0.07, -0.24, 0.1, 0.05, 0.08)], { k: 0.002 }); F.put(0xf2b4d0, F.round(5, (c, s) => F.ball(-0.2 + c * 0.035, 0.11, 0.18 + s * 0.035, 0.026, 0.034, 0.026)), { k: 0.006 });
    F.put(0x9a7c48, [F.rod([0.48, 0.05, 0.2], [0.5, 0.42, 0.2], 0.014), F.rod([0.56, 0.05, 0.1], [0.6, 0.34, 0.08], 0.014), F.rod([0.5, 0.33, 0.2], [0.5, 0.42, 0.2], 0.032), F.rod([0.595, 0.26, 0.08], [0.6, 0.34, 0.08], 0.03)], { k: 0.004 });
    F.part('eyes', [0.02, 0.1, -0.24], () => F.eyes(0.05, 0.125, -0.2, 0.034, { up: 0.5 }));
  }, peep),
  one('snail', (F) => {
    F.put(0xe6c49a, [F.rod([-0.38, 0.06, 0], [0.3, 0.075, 0], 0.07, 0.09), F.rod([0.3, 0.09, 0], [0.4, 0.2, 0], 0.085, 0.08)], { k: 0.06, shine: 0.8 }); F.put(0xc8703f, [F.ball(-0.06, 0.29, 0, 0.27, 0.27, 0.15), F.coil(F.many(15, (i) => { const a = i * 0.62, r = 0.255 - i * 0.0155; return [[-0.06 + Math.cos(a) * r, 0.29 + Math.sin(a) * r, 0.1 + i * 0.006]]; }), 0.05, 0.03)], { k: 0.014, paint: (x, y, z) => (z > 0.1 ? 0xf0b070 : 0xc8703f) });
    F.part('stalks', [0.42, 0.22, 0], () => { F.put(0xe6c49a, F.both((s) => F.rod([0.42, 0.22, s * 0.04], [0.47, 0.42, s * 0.09], 0.02, 0.017)), { k: 0.004 }); for (const s of [-1, 1]) F.eye(0.475, 0.44, s * 0.095, 0.036, { out: Math.PI / 4 }); });
  }, (part, t, luck) => { const o = part('stalks'), u = (t + luck * 40) % (8 + luck * 5); if (o) o.scale.setScalar(u < 0.17 ? 0.6 : u < 0.9 ? 0.22 : u < 1.1 ? 0.7 : 1); }),
  one('ruins', (F, glow) => {
    F.put(STONE, [F.box(0, 0.04, 0, 0.6, 0.04, 0.4, 0.03), F.disc(-0.42, 0.32, -0.18, 0.07, 0.26), F.disc(-0.05, 0.32, -0.18, 0.07, 0.26), F.disc(0.38, 0.2, -0.16, 0.07, 0.13), F.box(-0.235, 0.62, -0.18, 0.31, 0.05, 0.1, 0.02), F.at(F.disc(0, 0, 0, 0.068, 0.2), [0.3, 0.14, 0.2], { z: Math.PI / 2, y: 0.5 }), F.disc(-0.44, 0.13, 0.22, 0.07, 0.07)], { k: 0.012 });
    F.put(0x5a5468, [F.box(-0.235, 0.18, -0.14, 0.13, 0.13, 0.05, 0.02)]); glow(F.put(LIGHT, [F.ball(-0.235, 0.17, -0.085, 0.07, 0.09, 0.02)], { shine: 1 }));
  }),
  one('burrow', (F) => { F.put(0x9a7a62, [F.ball(0, 0.1, -0.06, 0.5, 0.34, 0.4), F.ball(0.32, 0.05, 0.16, 0.2, 0.13, 0.18), F.ball(-0.34, 0.05, 0.12, 0.18, 0.12, 0.16)], { k: 0.12, lumps: 2.4 }); F.put(DARK, [F.ball(0, 0.16, 0.24, 0.21, 0.17, 0.1)]); F.part('eyes', [0, 0.17, 0.33], () => F.eyes(0.075, 0.18, 0.32, 0.052, { out: 0.1, up: 0.2 })); }, peep),
  // Somebody huge, asleep up to the ears in the hill. Once in a long while one eye opens, looks, and shuts again.
  one('giant', (F) => {
    F.put(SKIN, [F.ball(0, 0.1, -0.1, 0.58, 0.44, 0.5), F.ball(0, 0.24, 0.4, 0.13, 0.12, 0.13), F.ball(-0.55, 0.14, -0.06, 0.09, 0.15, 0.08), F.ball(0.55, 0.14, -0.06, 0.09, 0.15, 0.08), F.rod([-0.38, 0.4, 0.27], [-0.12, 0.47, 0.32], 0.045), F.rod([0.12, 0.47, 0.32], [0.38, 0.4, 0.27], 0.045)], { k: 0.07, lumps: 1.8 }); F.put(0x5e7a4a, [F.ball(-0.2, 0.5, -0.12, 0.2, 0.09, 0.17), F.ball(0.14, 0.52, -0.16, 0.24, 0.09, 0.2), F.ball(0.02, 0.5, 0.06, 0.12, 0.06, 0.1)], { k: 0.05, lumps: 2 });
    for (const s of [-1, 1]) { F.eye(s * 0.22, 0.31, 0.3, 0.095, { up: 0.55 }); F.part(s > 0 ? 'lid' : 'shut', [s * 0.22, 0.31, 0.3], () => { F.put(0xa58c78, [F.ball(s * 0.22, 0.315, 0.315, 0.128)], { lumps: 0.6 }); F.put(0x6a5548, [F.coil([[s * 0.22 - 0.085, 0.29, 0.405], [s * 0.22, 0.262, 0.44], [s * 0.22 + 0.085, 0.29, 0.405]], 0.014)], { k: 0.002, d: 60 }); }); }
  }, (part, t, luck) => { const o = part('lid'), u = (t + luck * 60) % (17 + luck * 9), k = u < 0.17 ? 0.5 : u < 1.9 ? 1 : u < 2.05 ? 0 : u < 2.9 ? 1 : 0; if (o) { o.position.y = o.rest.y + 0.1 * k; o.position.z = o.rest.z - 0.13 * k; } }),
  one('digs', (F, glow) => {
    F.put(WOOD, [F.rod([-0.36, 0, 0.1], [-0.12, 0.66, 0], 0.03), F.rod([0.12, 0, 0.1], [-0.12, 0.66, 0], 0.03), F.rod([-0.12, 0, -0.26], [-0.12, 0.66, 0], 0.03), F.rod([-0.27, 0.24, 0.06], [0.03, 0.24, 0.06], 0.02), F.rod([0.18, 0.035, 0.36], [0.72, 0.035, 0.1], 0.02), F.rod([0.1, 0.035, 0.22], [0.64, 0.035, -0.04], 0.02)], { k: 0.004 });
    F.put(0x6a6474, [F.at(F.box(0, 0, 0, 0.13, 0.075, 0.095, 0.03), [0.42, 0.15, 0.16], { y: 0.45 }), F.at(F.disc(0, 0, 0, 0.042, 0.115), [0.36, 0.07, 0.2], { x: Math.PI / 2, y: 0.45 })], { k: 0.006 }); F.put(0xf0a83c, [F.ball(0.39, 0.24, 0.17, 0.055), F.ball(0.47, 0.235, 0.13, 0.048)], { k: 0.01, shine: 1 }); glow(F.put(LIGHT, [F.ball(-0.12, 0.44, 0.03, 0.055, 0.07, 0.055)], { shine: 1 })); F.put(0x4c4654, [F.rod([-0.12, 0.5, 0.03], [-0.12, 0.64, 0], 0.01), F.disc(-0.12, 0.52, 0.03, 0.045, 0.012)], { k: 0.003 });
  }),
  // Toy bricks, put up with care.
  one('castle', (F, glow) => {
    const brick = (x, y, z, hx, hy, turn = 0) => F.at(F.box(0, 0, 0, hx, hy, hx, 0.03), [x, y, z], { y: turn }); F.put(0xe0a83a, [brick(-0.36, 0.14, 0, 0.14, 0.14, 0.1), brick(0.36, 0.42, -0.02, 0.12, 0.12, -0.12)], { k: 0.004 }); F.put(0x5c94ba, [brick(0.36, 0.15, 0, 0.15, 0.15, 0.06), brick(-0.36, 0.4, 0, 0.12, 0.12, -0.08)], { k: 0.004 }); F.put(CREAM, [F.box(0, 0.11, 0, 0.23, 0.11, 0.1, 0.03), F.box(0, 0.3, -0.02, 0.13, 0.08, 0.09, 0.03)], { k: 0.004 });
    F.put(RED, [F.cone(-0.36, 0.52, 0, 0.15, 0.012, 0.2, 0.02), F.cone(0.36, 0.54, -0.02, 0.15, 0.012, 0.2, 0.02)], { k: 0.004 }); glow(F.put(LIGHT, [F.ball(0, 0.085, 0.1, 0.06, 0.075, 0.018), F.ball(-0.36, 0.4, 0.12, 0.03, 0.04, 0.014), F.ball(0.36, 0.42, 0.105, 0.03, 0.04, 0.014)], { shine: 1, k: 0.002 }));
  }),
  one('vent', (F, glow) => { F.put(0x5a3436, [F.cut(F.cone(0, 0, 0, 0.55, 0.2, 0.42, 0.06), F.ball(0, 0.46, 0, 0.16, 0.16, 0.16)), F.cone(0.46, 0, 0.26, 0.2, 0.07, 0.17, 0.03)], { lumps: 2.4 }); glow(F.put(0xff7a2a, [F.ball(0, 0.35, 0, 0.13, 0.05, 0.13), F.coil([[0.05, 0.4, 0.14], [0.1, 0.27, 0.27], [0.04, 0.12, 0.42]], 0.035, 0.022), F.ball(0.46, 0.16, 0.26, 0.05, 0.02, 0.05)], { k: 0.02, shine: 1 })); flame(F, 0.42, 0, 1.3); }),
  one('camp', (F, glow) => {
    const tent = (x, z, turn, color) => F.put(color, [F.at(F.cone(0, 0, 0, 0.24, 0.02, 0.36, 0.02), [x, 0, z])], { paint: (px, _, pz) => (Math.sin(Math.atan2(px - x, pz - z) * 8) > 0 ? color : CREAM) }); tent(-0.36, -0.08, 0, 0x4a72c4); tent(0.34, -0.2, 0, RED); F.put(DARK, [F.ball(-0.33, 0.1, 0.1, 0.055, 0.1, 0.03), F.ball(0.32, 0.1, -0.02, 0.055, 0.1, 0.03)], { k: 0.002 });
    F.put(WOOD, [F.rod([-0.1, 0.03, 0.34], [0.12, 0.04, 0.26], 0.026), F.rod([-0.08, 0.03, 0.24], [0.1, 0.04, 0.36], 0.026)], { k: 0.004 }); flame(F, 0.12, 0.3, 0.9);
  }),
  // The workshop.
  one('loop-tool', (F) => { F.put(0xb8844e, [F.rod([-1.5, 0.2, 0], [0.4, 0.2, 0], 0.15, 0.19), F.ball(-1.5, 0.2, 0, 0.17)], { k: 0.05, d: 18, lumps: 0.4, paint: (x) => (Math.abs(x + 1.1) < 0.07 || Math.abs(x + 0.9) < 0.04 ? RED : 0xb8844e) }); F.put(0x9a98a6, [F.rod([0.38, 0.2, 0], [0.72, 0.2, 0], 0.2, 0.15), F.coil([[0.7, 0.2, 0.05], [1.05, 0.2, 0.34], [1.5, 0.2, 0.26], [1.66, 0.2, 0], [1.5, 0.2, -0.26], [1.05, 0.2, -0.34], [0.7, 0.2, -0.05]], 0.045)], { k: 0.03, d: 24, shine: 1, lumps: 0.3 }); }),
  one('water-bowl', (F) => { F.put(0x4f86b8, [F.cut(F.ball(0, 0.5, 0, 1.15, 0.62, 1.15), F.ball(0, 0.92, 0, 1.0, 0.62, 1.0)), F.ring(0, 0.66, 0, 1.06, 0.09), F.disc(0, 0.04, 0, 0.6, 0.06)], { k: 0.05, d: 18, shine: 1, paint: (x, y) => (Math.abs(y - 0.4) < 0.06 ? CREAM : 0x4f86b8) }); F.put(0x9cc8d8, [F.disc(0, 0.5, 0, 0.97, 0.03, 0.02)], { d: 18, shine: 1 }); F.put(0xf0c860, [F.box(0.95, 0.78, 0.5, 0.36, 0.17, 0.26, 0.1)], { d: 26, lumps: 2.4 }); }),
  one('clay-lump', (F) => F.put(0xc8866a, [F.ball(0, 0.3, 0, 1.0, 0.6, 0.8), F.ball(0.6, 0.2, 0.4, 0.5, 0.36, 0.45), F.cut(F.ball(-0.45, 0.5, 0.25, 0.5, 0.42, 0.45), F.ball(-0.5, 0.96, 0.45, 0.2, 0.2, 0.26), 0.06)], { k: 0.14, d: 16, lumps: 2 })),
  one('rolling-pin', (F) => { F.put(0xd8a468, [F.rod([-1.05, 0.34, 0], [1.05, 0.34, 0], 0.33)], { d: 16, lumps: 0.4 }); F.put(RED, F.both((s) => [F.rod([s * 1.3, 0.34, 0], [s * 1.75, 0.34, 0], 0.13, 0.16)]), { d: 18, k: 0.01 }); }),
  one('rib', (F) => F.put(0xa8703f, [F.at(F.cut(F.ball(0, 0, 0, 1.1, 0.17, 0.62), F.disc(-0.35, 0, 0.02, 0.16, 0.3)), [0, 0.14, 0])], { d: 24, lumps: 0.4, shine: 0.8 })),
];
