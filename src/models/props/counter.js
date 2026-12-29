// The counter in a shop, seen from above where the customer stands: a thick board with a felt cloth let into it, and brass on its corners.
// The top edge is y = 0. Its size follows game/bill.js.
import { counterShape } from '../../game/bill.js';
const WOOD = 0x9a5f3c, DARK = 0x84492e, FELT = 0x3f7f72, BRASS = 0xe6b542;
export default [
  { name: 'shop-counter', make({ THREE, sd, op, piece }, { cols, rows }) {
    const g = new THREE.Group(), s = counterShape(cols, rows), W = s.width / 2, H = s.height, b = [-W - 0.25, -H - 0.25, -1, W + 0.25, 0.25, 0.4], hole = sd.box(0, -H / 2, 0.5, W - 0.42, H / 2 - 0.36, 0.52, 0.16);
    const board = op.carve(0.07, sd.box(0, -H / 2, -0.3, W, H / 2, 0.5, 0.26), hole), rings = Array.from({ length: 4 }, (_, i) => sd.capsule([-W, -H * (0.2 + i * 0.2), 0.22], [W, -H * (0.2 + i * 0.2) + 0.05, 0.22], 0.045));
    g.add(piece(rings.reduce((f, r) => op.carve(0.03, f, r), board), b, WOOD, { detail: 11, floor: null, dents: 1, lumps: 0.7, seed: 5, material: { scale: 1.6, shine: 0.45 }, paint: (x, y, z) => (z < 0.12 && hole(x, y, 0.2) < 0.03 ? FELT : Math.abs(x) > W - 0.12 || y > -0.12 || y < -H + 0.12 ? DARK : WOOD) }));
    const near = op.union(...[-1, 1].flatMap((x) => [0, -H].map((y) => sd.box(x * W, y, 0, 0.5, 0.5, 2, 0.24))));
    g.add(piece(op.intersect(op.carve(0.05, sd.box(0, -H / 2, -0.3, W + 0.06, H / 2 + 0.06, 0.57, 0.28), hole), near), b, BRASS, { detail: 14, floor: null, dents: 0, lumps: 0.5, material: { shine: 0.9 } })); return g;
  } },
];
