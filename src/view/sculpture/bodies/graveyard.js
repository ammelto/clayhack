// A hill of graves: the crypts are in it, behind fronts with columns, and on top among the stones stands what is left of a chapel.
import { board, drum, fuse, gate, lapped, less, slab, stones, times, torn } from '../../../models/form/solid.js';
import { LIT, broken, lights, tint } from '../halls/bits.js';
import { BACK, FRONT, G, HIGH, T, arcade, at, bare, bedded, clad, doorwall, gabled, layers, stoneOf, wall, ways } from './tools.js';

const { max, min, sin } = Math;
export default (k) => {
  const { put, floors, s, r, free, place, rock: earth, top, seed } = k, yards = floors.filter((f) => f.yard), crypts = floors.filter((f) => !f.yard), up = yards[0].F, bone = (f) => tint(tint(f.wall, 0x9a96a0, 0.45), 0xe8e0d0, 0.25), old = bone(yards[0]), blocks = stones(0.28, 0.56), rock = tint(earth, yards[0].wall, 0.3), [bx0, , bx1] = place.box;
  // The hill, round and bare in places.
  const lone = crypts.length < 2 ? drum(s * 1.9, 0.6, [[2.5, G], [2.2, up * 0.55], [1.2, up * 0.98]], { flat: 0.9 }) : null, hill = torn(fuse(0.8, yards.map((f) => bedded(f, [T + 0.25, 1.0, 1.1, 0.5], { y: 0.14, r: 0.45, top: [0.94, 0.92] })), yards.map((f) => bedded(f, [0, 1.6, 1.6, 0.4], { y: -0.75, r: 0.5, top: [0.86, 0.86] })), crypts.map((f) => bedded(f, [T, 0.8, 0.4, 0.3], { y: HIGH + 0.4, r: 0.45, top: [0.94, 0.94] })), crypts.map((f) => bedded(f, [0, 1.3, 0.3, 0.24], { y: 0.75, r: 0.4, top: [0.88, 0.95] })), lone), 0.09, 0.9, 4);
  put(clad(hill, rock, top, { from: 0.5 }), less(0.05, hill, free, crypts.map((f) => arcade(f, 1, { out: 1.2, side: -0.04, top: 1.5, kind: 'flat' }))), { fine: layers({ deep: 0.05 }), soil: 0.4, grows: true });
  // The crypts: a front like a temple, steps before it, and a lamp over every door.
  for (const f of crypts) {
    const w = f.wide, own = bone(f), a = f.cut * (w + T), b = -f.cut * (w + 0.4), x0 = min(a, b), x1 = max(a, b), m = (x0 + x1) / 2, y = HIGH + 0.02, z0 = FRONT - 0.1, z1 = FRONT + 0.46; put(own, less(0.03, at(f, fuse(0.02, slab(x0, x1, G, y, z0, z1 - 0.12, { r: 0.04 }), slab(x0 - 0.05, x1 + 0.05, y - 0.04, y + 0.2, z0, z1, { r: 0.04 }), board([[x0 - 0.02, y + 0.2], [x1 + 0.02, y + 0.2], [m, y + 1.0]], z0, z1 - 0.05, { r: 0.04 }), slab(x0 - 0.1, x1 + 0.1, G, 0.1, z0, z1 + 0.16))), free, arcade(f, 3, { kind: seed % 2 ? 'round' : 'flat', thick: 0.4, top: 1.34 })), { fine: blocks });
    const W = f.wide - 0.1, d = (2 * W + 0.4) / 3; put(tint(own, 0xf4ecdc, 0.4), at(f, fuse(0.02, [1, 2].map((i) => drum(-W + d * i - 0.2, z1 - 0.1, [[0.2, 0.08], [0.17, 0.22], [0.14, 0.34], [0.125, y - 0.3], [0.2, y - 0.12], [0.22, y]])))), { rub: 0.05 }); put(tint(own, 0x4a4048, 0.5), at(f, skull(m, y + 0.5, z1 - 0.04)), { soil: 0 });
  }
  // On top: stones in rows round each court, a wall with posts, a bare tree, and the chapel.
  yards.forEach((f, i) => {
    const own = bone(f), w = f.wide, out = -f.cut, list = []; put(own, bedded(f, [T, 0.14, 0.12, 0.14]), { fine: blocks }); put(own, doorwall(f, 0.7)); for (let j = 0; j < 8; j++) list.push(stoneOf([-w + 0.2 + ((2 * w - 0.4) * j) / 7, 0.2, BACK - 0.45 - 0.22 * (j % 2)], j + i * 3 + seed, 1.05 + 0.25 * r())); for (let j = 0; j < 5; j++) list.push(stoneOf([out * (w + 0.45 + 0.2 * (j % 2)), 0.18, BACK + 0.4 + j * 0.52], j + i * 5 + 2, 1 + 0.25 * r())); put(tint(own, 0xb8b4b0, 0.4), at(f, fuse(0.01, list)), { soil: 0, rub: 0.04 });
    put(own, at(f, fuse(0.02, slab(-w, w, 0.1, 0.3, FRONT + 0.05, FRONT + 0.2), times(9, (j) => slab(-w + (2 * w * j) / 8 - 0.06, -w + (2 * w * j) / 8 + 0.06, 0.1, 0.5, FRONT + 0.05, FRONT + 0.2, { top: [0.5, 0.5] })))), { fine: null, soil: 0 });
  });
  const f = yards[0], cx = crypts.length < 2 ? s * 1.5 : 0, cz = f.v + BACK - 0.95, y = up + 0.1, H = 2.0, own = tint(old, 0xe8dcc8, 0.2), high = (x, z) => y + H + 1.2 - 1.15 * max(0, (x - cx) * s + 0.2) - 0.7 * max(0, cz + 0.6 - z) + 0.12 * sin(x * 7 + z * 3);
  if (seed % 2) {      // the chapel still stands, with a bell in its gable
    put(own, less(0.03, fuse(0.02, slab(cx - 0.95, cx + 0.95, G, y + 1.5, cz - 0.85, cz + 0.75, { r: 0.04 }), board([[cx - 0.95, y + 1.4], [cx + 0.95, y + 1.4], [cx, y + 2.6]], cz + 0.5, cz + 0.75, { r: 0.03 }), slab(cx - 0.36, cx + 0.36, y + 1.9, y + 3.2, cz + 0.45, cz + 0.79, { r: 0.04 })), board(gate(cx, y + 2.5, 0.2, 0.5), cz, cz + 2), board(gate(cx, y, 0.32, 1.1, 'point'), cz + 0.55, cz + 2)), { fine: blocks });
    put(tint(0x55606e, own, 0.25), gabled(cx - 0.95, cx + 0.95, cz - 0.85, cz + 0.66, y + 1.5, y + 2.75, { over: 0.14 }), { fine: lapped(0.24, 0.26), rub: 0.04 }); put(LIT, board(gate(cx, y, 0.3, 1.06, 'point'), cz + 0.45, cz + 0.58), { soil: 0 }); put(0xc89a3c, drum(cx, cz + 0.62, [[0.14, y + 2.52], [0.11, y + 2.6], [0.07, y + 2.8], [0.03, y + 2.95]]), { soil: 0 });
  } else put(own, broken(less(0.03, fuse(0.02, slab(cx - 1.05, cx + 1.05, G, y + H, cz - 0.85, cz + 0.75, { r: 0.04 }), board([[cx - 1.05, y + H - 0.1], [cx + 1.05, y + H - 0.1], [cx, y + H + 1.15]], cz + 0.45, cz + 0.75, { r: 0.03 })), slab(cx - 0.8, cx + 0.8, y, y + 5, cz - 0.6, cz + 0.45), board(gate(cx, y, 0.32, 1.1, 'point'), cz, cz + 2), board(gate(cx, y + 1.45, 0.26, 0.75, 'point'), cz, cz + 2), [-1, 1].map((e) => board(gate(cz - 0.1, y + 0.6, 0.18, 0.9, 'point'), cx + (e < 0 ? -2 : 0.6), cx + (e < 0 ? -0.6 : 2), { along: 'x' }))), high, 0.28), { fine: blocks });
  const tx = f.u - f.cut * (f.wide + 0.7); put(tint(0x5a4a44, f.wall, 0.2), bare([tx, up - 0.1, f.v + BACK - 0.5], 2.2, seed), { soil: 0, rub: 0.05 }); if (yards[1]) put(tint(0x5a4a44, f.wall, 0.2), bare([yards[1].u - yards[1].cut * (yards[1].wide + 0.8), up - 0.4, yards[1].v + 0.6], 1.6, seed + 2), { soil: 0, rub: 0.05 });
  if (lone) { put(old, fuse(0.01, times(9, (i) => stoneOf([s * (1.0 + (i % 3) * 0.75 + 0.2 * r()), up * (0.96 - 0.17 * Math.floor(i / 3)) - 0.08, 0.35 + 0.72 * Math.floor(i / 3)], i + seed, 1.1))), { soil: 0 }); }
  // The gate, and the wall it is in.
  const [u] = place.foot, v = place.walk[1] + 0.75; put(old, less(0.02, fuse(0.02, [-1, 1].map((e) => slab(u + e * 0.55 - 0.17, u + e * 0.55 + 0.17, G, 1.3, v - 0.17, v + 0.17)), board([[u - 0.8, 1.2], [u + 0.8, 1.2], [u, 1.85]], v - 0.17, v + 0.17, { r: 0.03 })), board(gate(u, 0, 0.36, 1.12), v - 1, v + 1)), { fine: blocks });
  put(old, fuse(0.02, [-1, 1].map((e) => wall([u + e * 0.7, v], [e < 0 ? bx0 + 0.9 : bx1 - 0.9, v - 0.25], G, 0.42, 0.2, { teeth: 0.16 }))), { fine: null }); put(LIT, lights([[u, 1.36, 0.06, 0.2]], v + 0.17), { soil: 0 }); ways(k, tint(old, rock, 0.3), { fine: blocks });
};
// A head of bone, as one pinches it out of a ball.
const skull = (x, y, z) => less(0.03, fuse(0.06, drum(x, z, [[0.1, y - 0.2], [0.12, y - 0.1], [0.2, y], [0.19, y + 0.12], [0.08, y + 0.2]])), [-1, 1].map((e) => board(gate(x + e * 0.085, y - 0.02, 0.05, 0.11), z + 0.08, z + 0.4)));
