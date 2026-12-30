// A stronghold in the pit: terraces of burnt rock that lean over each other, horns and spires all round, and a gate like a mouth at the head of the stairs.
import { ball, board, drum, fuse, gate, less, rod, slab, stones, times, torn } from '../../../models/form/solid.js';
import { BONE, tint } from '../halls/bits.js';
import { BACK, FRONT, G, HIGH, T, at, bedded, cave, doorwall, layers, ways } from './tools.js';

const { sin } = Math, FIRE = 0xff8a2c;
export default (k) => {
  const { put, floors, place, r, free, seed } = k, burnt = (f, t = 0.35) => tint(f.wall, 0x2e2428, t), rock = burnt(floors[0], 0.5), cracks = layers({ deep: 0.08, every: 1.1, lean: 0.35 }), rooms = floors.filter((f) => !f.yard);
  const horn = (x, y, z, h, w, lean) => rod([[x, y - 0.3, z, w], [x + lean * 0.12 * h, y + h * 0.4, z - 0.05 * h, w * 0.72], [x + lean * 0.12 * h, y + h * 0.75, z - 0.02 * h, w * 0.4], [x - lean * 0.04 * h, y + h, z + 0.05 * h, w * 0.14]]), crag = torn(fuse(0.4, floors.map((f) => bedded(f, [T + 0.2, 0.75, 1.1, 0.5], { y: f.yard ? 0.1 : HIGH + 0.4, r: 0.35, top: f.yard ? [1, 0.98] : [0.86, 0.72] })), rooms.map((f) => at(f, slab(-f.wide - 0.35, f.wide + 0.35, -0.7, HIGH + 0.35, 0, FRONT + 0.6, { r: 0.35, top: [0.95, 0.9] }))), floors.map((f) => bedded(f, [0, 1.15, 1.4, 0.75], { y: -f.F * 0.4 - 0.1, r: 0.35, top: [0.8, 0.86] }))), 0.15, 1.0, 6);
  put((x, y, z) => (y < 0.35 + 0.25 * sin(x * 3 + z * 2) ? tint(rock, FIRE, 0.28) : rock), less(0.05, crag, free, rooms.map((f) => cave(f, { seed, out: 1.5 }))), { fine: cracks, soil: 0.2 });
  // Each court has teeth before it and spires behind it.
  floors.forEach((f, i) => {
    const own = burnt(f, 0.2), out = -f.cut, w = f.wide; if (f.yard) { put(own, bedded(f, [T, 0.18, 0.16, 0.2]), { fine: stones(0.3, 0.6) }); put(own, doorwall(f, 0.85)); put(rock, at(f, fuse(0.05, times(9, (j) => { const x = -w + (2 * w * j) / 8; return drum(x, FRONT + 0.2, [[0.15, -0.2], [0.11, 0.25], [0.03, 0.42 + 0.14 * (j % 2)]], { sides: 4, turn: j }); }))), { rub: 0.05, soil: 0 }); }
    const base = f.yard ? 0 : HIGH + 0.3; put(burnt(f, 0.45), less(0.05, at(f, fuse(0.08, times(4, (j) => horn(out * (w + 0.5 - 0.1 * j), base * (j > 2 ? 0.8 : 1), BACK - 0.35 + j * 0.78, (f.yard ? 2.2 : 1.5) - 0.42 * j + 0.3 * r(), 0.3 - 0.03 * j, out * (f.yard ? 1.2 : -1.2))))), free), { fine: null, soil: 0 }); if (f.yard && i < 2) put(burnt(f, 0.45), less(0.05, at(f, fuse(0.08, times(3, (j) => horn(out * (w * 0.75 - j * 1.15), 0, BACK - 0.5, 1.6 + 0.7 * r(), 0.27, out * (j - 1))))), free), { fine: null, soil: 0 });
  });
  // The gate, with fire behind it, and two towers.
  const top = floors[0], y = top.F + 0.1, z = top.v + BACK - 0.55, own = burnt(top, 0.3); put(own, less(0.04, torn(fuse(0.06, slab(-1.15, 1.15, G, y + 2.0, z - 0.7, z + 0.45, { r: 0.08, top: [0.9, 0.9] }), board([[-1.1, y + 1.9], [1.1, y + 1.9], [0, y + 3.0]], z - 0.5, z + 0.3, { r: 0.05 })), 0.04, 1.6, 3), board(gate(0, y, 0.55, 1.6, 'point'), z - 0.1, z + 2)), { fine: stones(0.32, 0.6), soil: 0 }); put(FIRE, board(gate(0, y, 0.52, 1.5, 'point'), z - 0.3, z - 0.05), { soil: 0 });
  put(BONE, fuse(0.02, [-0.42, -0.15, 0.15, 0.42].map((x) => { const c = Math.sqrt(1 - (x / 0.6) ** 2) * 0.8; return drum(x, z + 0.36, [[0.025, y + 0.55 + c * 0.35], [0.09, y + 0.85 + c * 0.75]]); })), { soil: 0, rub: 0.03 });
  for (const e of [-1, 1]) { const x = e * 1.5, h = 3.0 + (e > 0 ? 0.9 : 0.3) + 0.4 * r(); put(own, less(0.04, drum(x, z - 0.1, [[0.75, G], [0.62, y], [0.5, y + h * 0.55], [0.62, y + h * 0.72], [0.62, y + h * 0.8]], { sides: 7 }), free), { fine: stones(0.32, 0.5, { round: [x, z, 0.6] }) }); put(rock, fuse(0.05, drum(x, z, [[0.5, y + h * 0.76], [0.34, y + h * 0.95], [0.07, y + h * 1.5]], { sides: 7 }), times(5, (i) => { const t = (i * 2 * Math.PI) / 5; return drum(x + sin(t) * 0.55, z + Math.cos(t) * 0.55, [[0.1, y + h * 0.74], [0.035, y + h * 0.98]]); })), { soil: 0 }); put(FIRE, fuse(0.01, [0.3, 0.62].map((t) => board(gate(x, y + h * t, 0.08, 0.36, 'point'), z + 0.3, z + 0.64, { r: 0.02 }))), { soil: 0 }); }
  // Two bowls of fire at the foot of the stairs.
  const v = place.walk[1] + 0.8; for (const e of [-1, 1]) { put(own, drum(e * 0.95, v, [[0.4, G], [0.3, 0.12], [0.16, 0.35], [0.2, 0.62], [0.42, 0.86]], { sides: 6 }), {}); put(FIRE, fuse(0.1, ball(e * 0.95, 0.9, v, 0.3, 0.16, 0.3), rod([[e * 0.95, 0.9, v, 0.18], [e * 0.9, 1.18, v, 0.12], [e * 0.98, 1.4, v, 0.06]])), { soil: 0 }); }
  ways(k, burnt(top, 0.1), { soil: 0, fine: cracks });
};
