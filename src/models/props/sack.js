// The hero's sack: burlap, gathered at the neck with a rope, with the front cut open to show the lining. One unit is
// one square of the sack. The top of the cloth is y = 0 and the lining is at z = 0. Its size follows game/pack.js.
import { HERO_ROWS, shape } from '../../game/pack.js';
const BURLAP = 0xc48f55, LINING = 0x744c40, ROPE = 0xf3e2b8;

export default [
  { name: 'sack', make({ THREE, sd, op, piece, eye }, { cols, rows }) {
    const g = new THREE.Group(), s = shape(cols, rows), W = s.width / 2, H = s.height, z = -0.45;
    const holes = [[s.hero, HERO_ROWS], [s.grid, rows]].map(([top, tall]) => sd.box(0, -top - tall / 2, 1, cols / 2 + 0.14, tall / 2 + 0.14, 1.02, 0.12));
    const cloth = op.blend(0.7, sd.box(0, -H / 2, z, W, H / 2, 0.8, 0.62), sd.ellipsoid(0, -H + 1.7, z, W + 0.4, 2, 0.95), op.move(op.scale(sd.cone(0, -0.7, 0, W * 0.66, 0.95, 1.5, 0.2), 1, 1, 0.5), 0, 0, z));
    const body = holes.reduce((f, h) => op.carve(0.12, f, h), cloth), box = [-W - 0.45, -H - 0.35, z - 0.95, W + 0.45, 0.72, 0.62];
    g.add(piece(body, box, BURLAP, { detail: 8, floor: null, dents: 1, lumps: 0.8, seed: 4, material: { scale: 1.6, shine: 0.15 }, paint: (x, y, z2) => (z2 < 0.22 && holes.some((h) => h(x, y, 0.3) < 0.02) ? LINING : BURLAP) }));
    const ruffle = op.blend(0.22, op.scale(sd.cone(0, 0.6, 0, 0.85, 1.35, 0.75, 0.2), 1, 1, 0.45), ...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) / 4, x = a * 1.5; return sd.capsule([a * 0.8, 0.72, 0.36 * Math.cos(a * 1.4)], [x, 1.32 + 0.1 * Math.cos(i * 2.6), 0.62 * Math.cos(a * 1.4)], 0.13, 0.24); }));
    g.add(piece(op.move(ruffle, 0, 0, z), [-2, 0.5, z - 1, 2, 1.75, z + 1], BURLAP, { detail: 13, floor: null, dents: 0, material: { scale: 1.6, shine: 0.15 } }));
    const tail = (d) => sd.coil([[0, 0.74, 0.3], [d * 0.35, 0.62, 0.42], [d * 0.62, 0.3, 0.52], [d * 0.74, 0, 0.56]], 0.085), loop = (d) => sd.coil([[0, 0.76, 0.3], [d * 0.42, 1, 0.42], [d * 0.76, 0.88, 0.42], [d * 0.55, 0.68, 0.42], [0, 0.74, 0.3]], 0.08);
    g.add(piece(op.blend(0.05, op.move(op.scale(sd.torus(0, 0.76, 0, 0.98, 0.13), 1, 1, 0.52), 0, 0, z), loop(-1), loop(1), tail(-1), tail(1), sd.sphere(0, 0.75, 0.32, 0.16), sd.sphere(-0.75, -0.02, 0.56, 0.14), sd.sphere(0.75, -0.02, 0.56, 0.14)), [-1.25, -0.25, z - 0.7, 1.25, 1.2, 0.85], ROPE, { detail: 20, floor: null, dents: 0, lumps: 0.4 }));
    // Big stitches round both openings: one sculpt, copied.
    const stitch = piece(sd.capsule([-0.13, 0, 0], [0.13, 0, 0], 0.05), [-0.2, -0.07, -0.07, 0.2, 0.07, 0.07], ROPE, { detail: 34, floor: null, dents: 0, lumps: 0.3 }), put = (x, y, turn) => { const c = stitch.clone(); c.position.set(x, y, 0.37); c.rotation.z = turn + Math.sin(x * 7 + y * 5) * 0.12; g.add(c); };
    for (const [top, tall] of [[s.hero, HERO_ROWS], [s.grid, rows]]) for (const d of [-1, 1]) for (let y = 0.3; y < tall; y += 0.55) put(d * (cols / 2 + 0.36), -top - y, Math.PI / 2);
    for (let x = -cols / 2 + 0.3; x < cols / 2; x += 0.55) put(x, -s.grid + 0.25, 0);
    return g;
  } },
  // One square of the lining, with a dip pressed into it.
  { name: 'pocket', make({ THREE, sd, op, piece }) {
    const g = new THREE.Group(); g.add(piece(op.carve(0.08, sd.box(0, 0, 0.02, 0.475, 0.475, 0.09, 0.08), sd.ellipsoid(0, 0, 0.2, 0.42, 0.42, 0.15)), [-0.5, -0.5, -0.08, 0.5, 0.5, 0.14], 0xb08268, { detail: 26, floor: null, material: { shine: 0.12 } })); return g;
  } },
];
