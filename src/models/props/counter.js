// The counter in a shop, seen from above where the customer stands: oak round a dark speckled top, as in the shop of a clay center.
// The top edge is y = 0. Its size follows game/bill.js.
import { counterShape } from '../../game/bill.js';
const OAK = 0xc68a4a, DARK = 0xa86f38, TOP = 0x858796, FLECK = 0xaaacb8, SPOT = 0x676978;
const speck = (x, y) => { const v = Math.sin(Math.round(x * 11) * 127.1 + Math.round(y * 11) * 311.7) * 43758.5453, r = v - Math.floor(v); return r > 0.84 ? FLECK : r < 0.14 ? SPOT : TOP; };
export default [
  { name: 'shop-counter', make({ THREE, sd, op, piece }, { cols, rows }) {
    const g = new THREE.Group(), s = counterShape(cols, rows), W = s.width / 2, H = s.height, b = [-W - 0.25, -H - 0.25, -1, W + 0.25, 0.25, 0.4], hole = sd.box(0, -H / 2, 0.5, W - 0.42, H / 2 - 0.36, 0.52, 0.16);
    const board = op.carve(0.07, sd.box(0, -H / 2, -0.3, W, H / 2, 0.5, 0.26), hole), rings = Array.from({ length: 4 }, (_, i) => sd.capsule([-W, -H * (0.2 + i * 0.2), 0.22], [W, -H * (0.2 + i * 0.2) + 0.05, 0.22], 0.045));
    g.add(piece(rings.reduce((f, r) => op.carve(0.03, f, r), board), b, OAK, { detail: 11, floor: null, dents: 1, lumps: 0.7, seed: 5, material: { scale: 1.6, shine: 0.45 }, paint: (x, y, z) => (z < 0.12 && hole(x, y, 0.2) < 0.03 ? speck(x, y) : Math.abs(x) > W - 0.12 || y > -0.12 || y < -H + 0.12 ? DARK : OAK) }));
    const near = op.union(...[-1, 1].flatMap((x) => [0, -H].map((y) => sd.box(x * W, y, 0, 0.5, 0.5, 2, 0.24))));
    g.add(piece(op.intersect(op.carve(0.05, sd.box(0, -H / 2, -0.3, W + 0.06, H / 2 + 0.06, 0.57, 0.28), hole), near), b, DARK, { detail: 14, floor: null, dents: 0, lumps: 0.5, material: { scale: 1.6, shine: 0.45 } })); return g;
  } },
];
