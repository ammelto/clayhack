// Open containers, as ui/box.js shows them: looking down into a chest whose lid swings back on its hinge, or into a bag with its
// neck pulled open. One unit is one square of what is inside. The top edge is y = 0 and the bottom of the box is z = 0. Each has
// a part of its own that moves (NAME-lid), with its hinge or the middle of its neck at the origin. Sizes follow game/loot.js.
import { boxShape } from '../../game/loot.js';
const WOOD = 0xa4683a, DARK = 0x8d5530, GOLD = 0xf2c23c, CRATE = 0xcb9a61, CRATE2 = 0xbb8850, IRON = 0x8b8e9a, ICE = 0xd3ecf6, ICE2 = 0xb4dcee, SNOW = 0xffffff, ROPE = 0xf3e2b8;
const HOLE = 0.14, Z = -0.45;

// A box with a hole for the squares, and what makes it look like itself.
const box = (name, kind, { a, b, lining, round, trim, shine = 0.2, extra }) => ({ name, make(K, { cols, rows }) {
  const { THREE, sd, op, piece } = K, g = new THREE.Group(), s = boxShape(kind, cols, rows), W = s.width / 2, H = s.height, hole = sd.box(0, -s.grid - rows / 2, 1, cols / 2 + HOLE, rows / 2 + HOLE, 1.02, 0.1);
  const bounds = [-W - 0.2, -H - 0.2, Z - 1, W + 0.2, 0.2, 0.65], planks = (y) => (Math.floor((-y + 0.2) / 1.35) % 2 ? b : a);
  const grooves = Array.from({ length: Math.floor(H / 1.35) }, (_, i) => (i + 1) * 1.35 - 0.2).map((y) => sd.capsule([-W - 0.1, -y, 0.43], [W + 0.1, -y, 0.43], 0.07));
  const body = grooves.reduce((f, h) => op.carve(0.03, f, h), op.carve(0.08, sd.box(0, -H / 2, Z, W, H / 2, 0.85, round), hole));
  g.add(piece(body, bounds, a, { detail: 11, floor: null, dents: 1, lumps: 0.7, seed: 6, material: { scale: 1.6, shine }, paint: (x, y, z) => (z < 0.2 && hole(x, y, 0.3) < 0.03 ? lining : planks(y)) }));
  if (trim) {      // caps on the corners, cut from a slightly bigger box
    const near = op.union(...[-1, 1].flatMap((x) => [0, -H].map((y) => sd.box(x * W, y, 0, 0.62, 0.62, 2, 0.2))));
    g.add(piece(op.intersect(op.carve(0.05, sd.box(0, -H / 2, Z, W + 0.07, H / 2 + 0.07, 0.94, round), hole), near), bounds, trim, { detail: 13, floor: null, dents: 0, lumps: 0.5, material: { shine: 0.8 } }));
    const stud = piece(sd.ellipsoid(0, 0, 0, 0.1, 0.1, 0.07), [-0.14, -0.14, -0.1, 0.14, 0.14, 0.1], trim, { detail: 30, floor: null, dents: 0, material: { shine: 0.9 } });
    for (const x of [-1, 1]) for (const y of [-0.3, -H + 0.3]) { const c = stud.clone(); c.position.set(x * (W - 0.3), y, 0.52); g.add(c); }
  }
  extra?.(K, g, s, W, H); return g;
} });

// The lid stands up from the hinge, hollow side to the front. Shut, it is turned right over and covers the box.
const lid = (name, kind, { a, b, lining, trim, deep, round, shine = 0.2, extra }) => ({ name, make(K, { cols, rows }) {
  const { THREE, sd, op, piece } = K, g = new THREE.Group(), s = boxShape(kind, cols, rows), W = s.width / 2 + 0.04, L = s.height, z = -deep, inside = sd.box(0, L / 2, 0.6, W - 0.32, L / 2 - 0.32, 0.6 + deep, 0.25);      // more: how much thicker, for straps on the outside
  const hollow = (more) => sd.box(0, L / 2, 0.6, W - 0.32 + more, L / 2 - 0.32 + more, 0.6 + deep + more, 0.25), shell = (more) => op.carve(0.06, sd.box(0, L / 2, z, W + more, L / 2 + more, deep + more, round), hollow(more * 2.5)), bounds = [-W - 0.2, -0.2, z - deep - 0.2, W + 0.2, L + 0.2, 0.2];
  g.add(piece(shell(0), bounds, a, { detail: 9, floor: null, dents: 1, lumps: 0.7, seed: 9, material: { scale: 1.6, shine }, paint: (x, y, zz) => (inside(x, y, zz) < 0.05 ? lining : Math.floor((y + 0.4) / 1.35) % 2 ? b : a) }));
  if (trim) g.add(piece(op.intersect(shell(0.07), op.union(...[-0.62, 0.62].map((x) => sd.box(x * W, L / 2, 0, 0.24, L, 4, 0.05)))), bounds, trim, { detail: 11, floor: null, dents: 0, lumps: 0.5, material: { shine: 0.8 } }));
  extra?.(K, g, L, W, z); return g;
} });
const lock = ({ sd, op, piece }, g, L, W, z) => {
  g.add(piece(op.blend(0.06, sd.box(0, L + 0.02, z * 0.7, 0.42, 0.5, 0.3, 0.14), sd.box(0, L - 0.3, z * 2 - 0.02, 0.42, 0.5, 0.16, 0.12)), [-0.6, L - 1, z * 2 - 0.4, 0.6, L + 0.7, 0.3], GOLD, { detail: 18, floor: null, dents: 0, material: { shine: 1 } }));
  g.add(piece(op.union(sd.ellipsoid(0, L + 0.5, z * 0.7, 0.12, 0.06, 0.12), sd.box(0, L + 0.5, z * 0.7 + 0.14, 0.05, 0.05, 0.12, 0.02)), [-0.2, L + 0.4, z - 0.2, 0.2, L + 0.6, 0.3], 0x3a2a30, { detail: 34, floor: null, dents: 0 }));
};
const icicles = ({ sd, op, piece }, g, s, W) => {      // snow on the rim, some of it run down and frozen
  const drip = (x, i) => sd.capsule([x, -0.05, 0.4], [x + 0.03, -0.3 - 0.28 * Math.abs(Math.sin(i * 2.3)), 0.47], 0.15, 0.04), n = Math.floor(W * 3.2);
  g.add(piece(op.blend(0.16, sd.box(0, 0.02, 0.05, W - 0.1, 0.13, 0.5, 0.12), ...Array.from({ length: n }, (_, i) => drip(-W + 0.4 + (i * (2 * W - 0.8)) / (n - 1), i))), [-W - 0.2, -0.8, -0.7, W + 0.2, 0.35, 0.75], SNOW, { detail: 15, floor: null, dents: 0, material: { shine: 0.7 } }));
};

// A bag, seen from the front with the cloth laid open. `patch` is a colour for mends.
const bag = (name, { cloth, lining, patch }) => ({ name, make({ THREE, sd, op, piece }, { cols, rows }) {
  const g = new THREE.Group(), s = boxShape('bag', cols, rows), W = s.width / 2, H = s.height, hole = sd.box(0, -s.grid - rows / 2, 1, cols / 2 + HOLE, rows / 2 + HOLE, 1.02, 0.16);
  const body = op.carve(0.12, op.blend(0.8, sd.box(0, -H / 2, Z, W, H / 2, 0.8, 0.7), sd.ellipsoid(0, -H + 1.5, Z, W + 0.35, 1.75, 0.95), op.move(op.scale(sd.cone(0, -0.6, 0, W * 0.72, 1.7, 1.1, 0.2), 1, 1, 0.42), 0, 0, Z)), hole);
  g.add(piece(body, [-W - 0.45, -H - 0.35, Z - 0.95, W + 0.45, 0.6, 0.62], cloth, { detail: 9, floor: null, dents: 1, lumps: 0.8, seed: 12, material: { scale: 1.6, shine: 0.15 }, paint: (x, y, z) => (z < 0.22 && hole(x, y, 0.3) < 0.02 ? lining : cloth) }));
  const stitch = piece(sd.capsule([-0.13, 0, 0], [0.13, 0, 0], 0.05), [-0.2, -0.07, -0.07, 0.2, 0.07, 0.07], ROPE, { detail: 34, floor: null, dents: 0, lumps: 0.3 }), put = (x, y, turn) => { const c = stitch.clone(); c.position.set(x, y, 0.37); c.rotation.z = turn + Math.sin(x * 7 + y * 5) * 0.12; g.add(c); };
  for (const d of [-1, 1]) for (let y = 0.3; y < rows; y += 0.55) put(d * (cols / 2 + 0.34), -s.grid - y, Math.PI / 2);
  if (patch) for (const [x, y, turn] of [[-W + 0.35, -H + 1.1, 0.3], [W - 0.4, -H + 0.7, -0.25]]) {
    const p = piece(sd.box(0, 0, 0, 0.42, 0.38, 0.08, 0.07), [-0.5, -0.46, -0.14, 0.5, 0.46, 0.14], patch, { detail: 20, floor: null }); p.position.set(x, y, 0.34); p.rotation.z = turn; g.add(p);
    for (const [dx, dy, t] of [[0, 0.34, 1.5], [0, -0.34, 1.6], [0.38, 0, 0.1], [-0.38, 0, 0]]) { const c = stitch.clone(); c.position.set(x + dx * Math.cos(turn) - dy * Math.sin(turn), y + dx * Math.sin(turn) + dy * Math.cos(turn), 0.42); c.rotation.z = turn + t; c.scale.setScalar(0.8); g.add(c); }
  }
  return g;
} });
// Its neck: a wide frill round a dark mouth, and the cord that lets it go.
const neck = (name, { cloth, lining }) => ({ name, make({ THREE, sd, op, piece }, { cols }) {
  const g = new THREE.Group(), R = Math.min(3, cols * 0.33), n = 22, flat = 0.75 / R, frill = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), out = 1.12 + 0.05 * Math.sin(i * 2.4); return sd.capsule([c * R * 0.9, 0.7, k * 0.6], [c * R * out, 1.2 + 0.1 * Math.cos(i * 2.6), k * 0.8], 0.24, 0.27); });
  const mouth = op.scale(sd.cylinder(0, 1.35, 0, R * 0.94, 0.45, 0.1), 1, 1, 0.6 / R);
  g.add(piece(op.move(op.carve(0.1, op.blend(0.2, op.scale(sd.cone(0, 0, 0, R * 1.08, R * 0.95, 0.95, 0.2), 1, 1, flat), ...frill), mouth), 0, 0, Z), [-R * 1.3 - 0.3, -0.1, Z - 1.35, R * 1.3 + 0.3, 1.75, Z + 1.35], cloth, { detail: 11, floor: null, dents: 0, material: { scale: 1.6, shine: 0.15 }, paint: (x, y, z) => (mouth(x, y, z - Z) < 0.06 ? lining : cloth) }));
  // The cord, slack round the neck, with its two ends hanging to one side.
  const tail = (x, y) => sd.coil([[R * 0.62, 0.6, 0.34], [x, 0.5, 0.5], [x + 0.08, y, 0.5]], 0.085), ends = [[R * 0.7, 0.1], [R * 0.52, 0.2]];
  g.add(piece(op.blend(0.05, op.move(op.scale(sd.torus(0, 0.62, 0, R * 1.0, 0.13), 1, 1, 0.84 / R), 0, 0, Z), sd.sphere(R * 0.62, 0.61, 0.36, 0.17), ...ends.map(([x, y]) => tail(x, y)), ...ends.map(([x, y]) => sd.sphere(x + 0.08, y - 0.04, 0.5, 0.14))), [-R - 0.4, -0.2, Z - 1.2, R + 0.4, 0.9, 0.85], ROPE, { detail: 18, floor: null, dents: 0, lumps: 0.4 }));
  return g;
} });

const CHEST = { a: WOOD, b: DARK, lining: 0x6b2f38, trim: GOLD, round: 0.24 }, PLAIN = { a: CRATE, b: CRATE2, lining: 0x7a5636, trim: IRON, round: 0.12 }, COLD = { a: ICE, b: ICE2, lining: 0x7eb4cf, trim: null, round: 0.4, shine: 0.7 };
const BAG = { cloth: 0x7a9f8f, lining: 0x47615a, patch: 0xe3a857 }, SACK = { cloth: 0xc48f55, lining: 0x744c40 };
const POUCH = { cloth: 0x8a5a42, lining: 0x35231d };      // the pouch on the belt, in its leather
export default [
  box('open-chest', 'chest', CHEST), lid('open-chest-lid', 'chest', { ...CHEST, deep: 0.62, round: 0.55, extra: lock }),
  box('open-box', 'box', PLAIN), lid('open-box-lid', 'box', { ...PLAIN, deep: 0.3 }),
  box('open-ice-box', 'ice-box', { ...COLD, extra: icicles }), lid('open-ice-box-lid', 'ice-box', { ...COLD, deep: 0.42 }),
  bag('open-bag', BAG), neck('open-bag-lid', BAG), bag('open-sack', SACK), neck('open-sack-lid', SACK), bag('open-pouch', POUCH), neck('open-pouch-lid', POUCH),
  // One square of the bottom, as in the sack, for what is not made of cloth.
  ...[['pocket-ice', 0x9fcde0], ['pocket-wood', 0x9c6a45]].map(([name, color]) => ({ name, make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.carve(0.08, sd.box(0, 0, 0.02, 0.475, 0.475, 0.09, 0.08), sd.ellipsoid(0, 0, 0.2, 0.42, 0.42, 0.15)), [-0.5, -0.5, -0.08, 0.5, 0.5, 0.14], color, { detail: 26, floor: null, material: { shine: 0.12 } })); return g; } })),
];
