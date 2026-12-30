// The belt that Fire opens (src/view/belt.js): a strap with a quiver on it for what is readied, and a tongue of leather or a pouch for each other thing.
// Seen from the front like the spell book: x goes right, y goes up, and what hangs there is in front of z = 0. Its size follows game/belt.js.
import { bench } from '../bodies/tools.js';
import { LOOP, beltShape, sag } from '../../game/belt.js';
const LEATHER = 0x8a5a42, DARK = 0x5e4036, INSIDE = 0x35231d, SUEDE = 0xc9a57c, THREAD = 0xf3e2b8, GOLD = 0xf0b83a, STEEL = 0xd9dde4, WOOD = 0xb98048, CREAM = 0xf6ead0;
const one = (name, make) => ({ name, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } });
// Big stitches along a line: one sculpt, copied.
function sew(F, lines, { gap = 0.24, z = 0.1, long = 0.065, r = 0.03, color = THREAD } = {}) {
  const st = F.put(color, [F.rod([-long, 0, 0], [long, 0, 0], r)], { d: 40, lumps: 0.3 }); F.g.remove(st);
  for (const [[ax, ay], [bx, by]] of lines) { const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / gap)), a = Math.atan2(by - ay, bx - ax); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, c = st.clone(); c.position.set(ax + (bx - ax) * t, ay + (by - ay) * t, z); c.rotation.z = a + Math.sin(i * 5.1 + ax * 3) * 0.1; F.g.add(c); } }
}
const strapOf = ({ cols = 5 }) => beltShape(cols, 1).strap;

// Arrows by their looks: shaft, head and feathers.
const ARROWS = { arrow: [WOOD, STEEL, 0xd1483f], 'elven arrow': [0xd9b98a, STEEL, 0x5fa553], 'orcish arrow': [0x6b4a38, 0x77707f, 0x565d80], 'silver arrow': [0xb9b3aa, 0xf4f6fa, 0x74a9ec], ya: [0xe0bd74, STEEL, CREAM] };

export default [
  one('belt-strap', (F, spec) => {
    const n = 22, W = strapOf(spec), at = (i) => (i / n) * W, h = 0.36, up = Array.from({ length: n + 1 }, (_, i) => [at(i), sag(W, at(i)) + h]), down = up.map(([x, y]) => [x, y - 2 * h]).reverse();
    F.put(LEATHER, [F.sheet([...up, ...down], 0.07, 0.06)], { d: 13, lumps: 0.9, shine: 0.25 });
    const line = (o) => Array.from({ length: n }, (_, i) => [[at(i), sag(W, at(i)) + o], [at(i + 1), sag(W, at(i + 1)) + o]]); sew(F, [...line(0.26), ...line(-0.26)], { gap: 0.25, z: 0.125 });
  }),
  // The buckle, and the end of the belt pulled through it.
  one('belt-buckle', (F) => {
    F.put(GOLD, [F.cut(F.box(0, 0, 0.12, 0.44, 0.56, 0.1, 0.1), F.box(0, 0, 0.12, 0.25, 0.36, 0.5, 0.08), 0.05)], { d: 30, shine: 0.9, lumps: 0.6 }); F.put(GOLD, [F.rod([-0.34, 0, 0.24], [0.36, 0, 0.24], 0.055, 0.04)], { d: 40, shine: 0.9 });
  }),
  // The quiver: the mouth is at y = 0 and it hangs down from there.
  one('belt-quiver', (F) => {
    const H = 3.5, body = F.cone(0, -H, 0, 0.56, 0.82, H, 0.12), hole = F.cone(0, -0.9, 0, 0.62, 0.7, 1.4, 0.05);
    F.put(LEATHER, [F.cut(body, hole, 0.04)], { d: 14, lumps: 0.9, shine: 0.25, paint: (x, y, z) => (y > -0.88 && Math.hypot(x, z) < 0.705 ? INSIDE : LEATHER) });
    F.put(DARK, [F.cut(F.cone(0, -0.42, 0, 0.84, 0.88, 0.44, 0.1), F.cone(0, -0.7, 0, 0.68, 0.7, 1.4, 0.05), 0.04)], { d: 18, lumps: 0.8, shine: 0.3, paint: (x, y, z) => (Math.hypot(x, z) < 0.71 ? INSIDE : DARK) });
    F.put(DARK, [F.cone(0, -H - 0.06, 0, 0.56, 0.64, 0.5, 0.14), F.ball(0, -H - 0.06, 0, 0.5, 0.2, 0.5)], { d: 18, lumps: 0.8, shine: 0.3 }); F.put(GOLD, [F.ball(0, -H - 0.26, 0, 0.17)], { d: 36, shine: 0.9 });
    F.put(GOLD, [F.ring(0, -2.05, 0, 0.7, 0.055), F.ring(0, -0.52, 0, 0.81, 0.045)], { k: 0.01, d: 20, shine: 0.9 });
    // A star pressed on to its front, and a seam down either side of it.
    F.put(GOLD, F.round(5, (c, s) => F.rod([0, -1.32, 0.75], [c * 0.3, -1.32 + s * 0.3, 0.73], 0.1, 0.035), Math.PI / 2), { k: 0.04, d: 32, shine: 0.8 });
    const st = F.put(THREAD, [F.rod([0, -0.07, 0], [0, 0.07, 0], 0.03)], { d: 40, lumps: 0.3 }); F.g.remove(st); for (const a of [-0.62, 0.62]) for (let y = -0.75; y > -2.95; y -= 0.25) { if (Math.abs(y + 2.05) < 0.12) continue; const r = 0.82 + (y / H) * 0.26 + 0.0, c = st.clone(); c.position.set(Math.sin(a) * r, y, Math.cos(a) * r); F.g.add(c); }
  }),
  // What each thing hangs on: a tongue of leather over the belt, and a band that holds the thing on.
  one('belt-tab', (F) => {
    F.put(DARK, [F.box(0, -1.02, 0.06, 0.48, 1.42, 0.07, 0.07)], { d: 18, lumps: 0.9, shine: 0.25 }); F.put(GOLD, [F.ball(0, 0.17, 0.15, 0.09, 0.09, 0.07)], { d: 50, shine: 0.9 });
    sew(F, [[[-0.39, 0.2], [-0.39, -2.3]], [[0.39, 0.2], [0.39, -2.3]], [[-0.34, -2.34], [0.34, -2.34]]], { gap: 0.22, z: 0.135 });
  }),
  one('belt-band', (F) => { F.put(LEATHER, [F.coil([[-0.47, 0, 0.1], [-0.36, 0, 0.36], [0, 0, 0.44], [0.36, 0, 0.36], [0.47, 0, 0.1]], 0.1)], { d: 34, shine: 0.3, lumps: 0.6 }); for (const s of [-1, 1]) F.put(GOLD, [F.ball(s * 0.44, 0, 0.2, 0.07)], { d: 50, shine: 0.9 }); }),
  // A pouch for what is slung: stones and gems. It stands open.
  one('belt-pouch', (F) => {
    const body = F.melt(0.35, F.ball(0, -1.5, 0.12, 0.92, 0.78, 0.55), F.box(0, -0.85, 0.1, 0.62, 0.5, 0.36, 0.3)), hole = F.ball(0, -0.42, 0.16, 0.56, 0.42, 0.34);
    F.put(LEATHER, [F.cut(body, hole, 0.08)], { d: 16, lumps: 1, shine: 0.25, paint: (x, y, z) => (y > -0.85 && Math.abs(x) < 0.56 && hole.f(x, y, z) < 0.035 ? INSIDE : LEATHER) });
    F.put(THREAD, [F.coil([[-0.66, -0.92, 0.42], [-0.3, -1.0, 0.56], [0.3, -1.0, 0.56], [0.66, -0.92, 0.42]], 0.06), F.ball(0.16, -1.02, 0.6, 0.11), F.coil([[0.16, -1.02, 0.6], [0.05, -1.25, 0.68], [0.1, -1.5, 0.7]], 0.05), F.coil([[0.16, -1.02, 0.6], [0.34, -1.22, 0.68], [0.32, -1.44, 0.68]], 0.05), F.ball(0.1, -1.54, 0.7, 0.085), F.ball(0.32, -1.48, 0.68, 0.085)], { d: 28, lumps: 0.4 });
    F.put(DARK, [F.box(-0.36, -0.14, 0.08, 0.13, 0.6, 0.1, 0.09), F.box(0.36, -0.14, 0.08, 0.13, 0.6, 0.1, 0.09)], { d: 24, shine: 0.25 });
  }),

  // A slip of clay for a few words, on two cords that come down between the tongues.
  one('belt-sign', (F, { cols = 5 }) => { const x = LOOP * (cols % 2 ? 1.5 : 2); for (const s of [-1, 1]) F.put(THREAD, [F.rod([s * x, 2.75, -0.08], [s * x, -0.1, 0.05], 0.045)], { d: 34, lumps: 0.4 }); F.put(SUEDE, [F.box(0, -0.52, 0.05, 2.75, 0.54, 0.1, 0.1)], { d: 18, lumps: 0.8, shine: 0.15 }); for (const s of [-1, 1]) F.put(GOLD, [F.ball(s * x, -0.1, 0.17, 0.07)], { d: 50, shine: 0.9 }); }),
  // The last place: a pouch for everything else the hero carries, tied up, with some of it sticking out.
  one('belt-else', (F) => {
    F.put(DARK, [F.box(0, -0.12, 0.04, 0.2, 0.52, 0.07, 0.07)], { d: 28, lumps: 0.8, shine: 0.25 }); F.put(GOLD, [F.ball(0, 0.17, 0.13, 0.09, 0.09, 0.07)], { d: 50, shine: 0.9 });
    F.put(0xd1483f, [F.ball(-0.17, -0.56, 0.24, 0.17)], { d: 40, shine: 0.6 }); F.put(DARK, [F.rod([-0.17, -0.42, 0.25], [-0.13, -0.3, 0.27], 0.025)], { d: 60 });      // an apple
    F.put(CREAM, [F.rod([0.13, -0.8, 0.2], [0.27, -0.3, 0.24], 0.1)], { d: 40, lumps: 0.4 }); F.put(0x4a72c4, [F.at(F.ring(0, 0, 0, 0.1, 0.035), [0.225, -0.46, 0.226], { z: -0.27 })], { d: 50 });
    F.put(LEATHER, [F.melt(0.2, F.ball(0, -1.6, 0.2, 0.55, 0.56, 0.42), F.cone(0, -1.25, 0.2, 0.42, 0.2, 0.45, 0.08)), ...F.round(9, (c, s) => F.rod([c * 0.2, -0.88, 0.2 + s * 0.16], [c * 0.36, -0.66, 0.2 + s * 0.24], 0.085, 0.1))], { k: 0.09, d: 26, lumps: 0.9, shine: 0.25 });
    F.put(THREAD, [F.at(F.ring(0, 0, 0, 0.27, 0.055), [0, -0.9, 0.2]), F.ball(0.1, -0.92, 0.47, 0.085), F.coil([[0.1, -0.92, 0.47], [0.0, -1.1, 0.58], [0.04, -1.28, 0.63]], 0.04), F.coil([[0.1, -0.92, 0.47], [0.24, -1.08, 0.56], [0.22, -1.22, 0.6]], 0.04), F.ball(0.04, -1.31, 0.63, 0.065), F.ball(0.22, -1.25, 0.6, 0.065)], { d: 34, lumps: 0.4 });
  }),

  // Missiles one at a time, standing up, with the middle at 0. Arrows, bolts and darts have their feathers at the top.
  ...Object.entries(ARROWS).map(([name, [shaft, head, feathers]]) => one(`shot-${name}`, (F) => { F.put(shaft, [F.rod([0, -1.3, 0], [0, 1.25, 0], 0.045)], { d: 30, lumps: 0.4 }); F.put(head, [F.rod([0, -1.28, 0], [0, -1.56, 0], 0.11, 0.015)], { d: 44, shine: 0.9 }); vanes(F, feathers, 0.62, 1.22, 0.2); F.put(CREAM, [F.ball(0, 1.28, 0, 0.065)], { d: 50 }); F.put(CREAM, [F.ring(0, 0.52, 0, 0.045, 0.028)], { d: 60 }); })),
  one('shot-crossbow bolt', (F) => { F.put(0x7d5232, [F.rod([0, -0.62, 0], [0, 0.72, 0], 0.075)], { d: 34, lumps: 0.4 }); F.put(STEEL, [F.cone(0, -0.8, 0, 0.05, 0.13, 0.22, 0.03), F.rod([0, -0.8, 0], [0, -1.0, 0], 0.07, 0.012)], { d: 44, shine: 0.9 }); vanes(F, 0x4a72c4, 0.3, 0.74, 0.17); }),
  one('shot-dart', (F) => { F.put(STEEL, [F.rod([0, -0.3, 0], [0, -0.85, 0], 0.05, 0.012)], { d: 50, shine: 0.9 }); F.put(GOLD, [F.rod([0, -0.3, 0], [0, 0.12, 0], 0.11, 0.08)], { d: 40, shine: 0.9 }); F.put(WOOD, [F.rod([0, 0.1, 0], [0, 0.42, 0], 0.045)], { d: 46 }); F.put(0x5fa553, F.round(4, (c, s) => F.at(F.ball(0, 0, 0, 0.13, 0.26, 0.045), [c * 0.12, 0.6, s * 0.12], { y: -Math.atan2(s, c) }), 0.4), { k: 0.03, d: 36 }); }),
  one('shot-boomerang', (F) => { const p = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.0; return [Math.cos(a) * 0.95 - 0.62 - Math.abs(a) * 0.12, Math.sin(a) * 1.0, 0.1]; }); F.put(WOOD, [F.coil(p, 0.17, 0.12)], { d: 26, shine: 0.3, paint: (x, y) => (Math.abs(Math.abs(y) - 0.52) < 0.07 ? 0xd1483f : Math.abs(Math.abs(y) - 0.34) < 0.05 ? CREAM : WOOD) }); }),
  one('shot-stones', (F) => { F.put(0x9a98a4, [F.ball(-0.3, 0, 0, 0.24, 0.2, 0.2)], { d: 34 }); F.put(0x77707f, [F.ball(0.12, 0.03, 0.12, 0.25, 0.19, 0.19)], { d: 34, seed: 4 }); F.put(0xb9b3aa, [F.ball(-0.06, 0.2, -0.02, 0.21, 0.18, 0.18)], { d: 34, seed: 7 }); F.put(0x45a9a6, [F.at(F.box(0.4, 0, 0, 0.12, 0.12, 0.12, 0.03), [0, 0.12, 0.05], { z: 0.5 })], { d: 44, shine: 1 }); }),
];
function vanes(F, color, from, to, wide) {
  const m = (from + to) / 2; for (const a of [0.35, 0.35 + 2.094, 0.35 + 4.189]) F.put(color, [F.at(F.sheet([[0.03, from], [wide, from + (to - from) * 0.3], [wide, to], [0.03, to - 0.06]], 0.012, 0.022), [0, 0, 0], { y: a })], { d: 34, lumps: 0.4, seed: Math.round(m * 9 + a * 3) });
}
