// The Wizard's tower: round and far too high, with steps that wind up it on the outside, a room for every deed, and a hat for a roof. With nothing won only the stump stands, and the hat lies beside it.
import { ball, board, boards, disc, drum, fuse, gate, lapped, less, rod, round, set, slab, star, stones, twice } from '../../../models/form/solid.js';
import { GOLD, LIT, arc, broken, cone, lights, rubble, winding } from './bits.js';

const WALL = 0x918aa6, PALE = 0xd6cddd, ROOF = 0x5f4c94, DEEP = 0x433a6c, INK = 0x4b4468;
export default {
  title: "The Wizard's tower", ruin: "The stump of a wizard's tower", wall: WALL, trim: PALE, metal: GOLD, statue: 0xcbbfe0, glow: 0xffdca0, floor: { ground: 'stars', tones: [0x5b5588, 0x4a4676], metal: GOLD },
  land: { name: "the wizard's heath", rock: 0x77738c, top: 0x7f719c, cover: 1.05, crack: null, leaves: [0x7a62a8, 0x9a7cc0, 0x5f6cae], crown: 'round', grow: { flower: 12, tree: 7, crystals: 3, toadstool: 2 } },
  make({ s, up, hue, put, court, hero, ledge, shelf, sign, vine, lamp, fall }) {
    const x = 0, z = -1.7, r = 2.05, taper = 0.045, w = 0.62, high = s ? 2.1 + 1.12 * s : 2.0, R = (y) => r - taper * y, course = stones(0.36, 0.66, { round: [x, z, r] });
    court({ x: 0, z: 2.35, r: 2.85 }); hero(0, 2.15); sign(0, 5.5, 4.6);
    const steps = winding(x, z, r, w, 0.42, s ? high - 0.5 : 1.75, { t0: 0.75, pitch: 2.24, taper }); ledge(...cut(steps.line, z)); vine(steps.line.map(([a, b, c]) => [a, b + 0.02, c]));
    const body = drum(x, z, [[r + 0.34, -0.3], [r + 0.1, 0.5], [R(1.4), 1.4], [R(high), high]]);
    if (!s) { put(WALL, less(0.05, broken(body, (a, b) => 1.55 + 0.42 * Math.sin(a * 1.3 + 0.6) + 0.25 * Math.sin(b * 2.1)), drum(x, z, [[r - 0.42, 0.5], [r - 0.42, 4]])), { fine: course }); put(PALE, steps.form); put(ROOF, set(cone(0, 0, 0, 0.95, 2.5, { bend: 0.6 }), [4.3, 0.3, 1.1], { lean: -1.2, turn: 0.5 }), { fine: null, soil: 0 }); put(PALE, rubble([[-3.6, 0.9, 1.4], [-4.1, 1.7], [3, -0.6, 1.2], [-3.3, 0.2, 0.8]], 0)); shelf(arc(0, 2.35, 2.5, 0.42, 1.75, 4.5)); ledge([[-4.0, 0.0, 0.6], [-3.3, 0.0, 0.6]]); return; }
    // A room for every deed, one over the other, each open to the front between two turns of the stairs.
    const rooms = Array.from({ length: s }, (_, i) => 0.62 + 1.12 * i + (i % 2 ? 0.1 : 0)).map((y, i) => [i % 2 ? 0.62 : -0.62, y + (i % 2 ? 0.02 : 0.0)]), cuts = rooms.map(([a, y]) => set(board(gate(0, 0, 0.42, 0.86), 0.9, 3, { r: 0.02 }), [x, y, z], { turn: a * 0.7 }));
    put(WALL, less(0.04, body, cuts), { fine: course }); put(PALE, steps.form); put(PALE, fuse(0.03, rooms.map(([a, y]) => set(less(0.02, board(gate(0, -0.12, 0.53, 1.09), 1.6, R(y) + 0.05, { r: 0.04 }), board(gate(0, 0, 0.42, 0.86), 1, 3, { r: 0.02 })), [x, y, z], { turn: a * 0.7 }))));
    put((a, b) => (Math.sin(b * 9) > 0.3 ? 0xe9b95a : LIT), fuse(0.01, rooms.map(([a, y]) => set(board(gate(0, 0.03, 0.4, 0.8), 0.8, 0.98, { r: 0.02 }), [x, y, z], { turn: a * 0.7 }))), { rub: 0.02 });
    for (const [a, y] of rooms) { const t = a * 0.7, q = 1.5, c = Math.cos(t), e = Math.sin(t); shelf([[x + e * q - c * 0.3, y, z + c * q + e * 0.3], [x + e * q + c * 0.3, y, z + c * q - e * 0.3]]); } shelf(arc(0, 2.35, 2.5, 0.42, 1.85, 4.43)); lamp(0, 1.4, 1.2); if (s > 4) lamp(0, high * 0.7, 1.4);
    // The hat.
    const R1 = R(high), hat = 2.2 + 0.24 * s, y = high; put(PALE, drum(x, z, [[R1 - 0.1, y - 0.5], [R1 + 0.34, y - 0.12], [R1 + 0.34, y + 0.06]])); put(hue(0, ROOF), cone(x, y + 0.05, z, R1 + 0.18, hat, { bend: 1.1, eave: 0.42 }), { fine: lapped(0.3, 0.42, { round: [x, z, 1.4] }) }); put(GOLD, set(board(star(5, 0.42, 0.19), -0.08, 0.08), [x + 0.1, y + hat * 0.26, z + R1 * 0.86], { tip: -0.55 }));
    // Turrets that grow out of it on the way up, each with a hat of its own.
    const bud = (t, y1, q, h, i, bend) => { const u = x + Math.sin(t) * (R(y1) + q * 0.72), v = z + Math.cos(t) * (R(y1) + q * 0.72); put(WALL, drum(u, v, [[0.1, y1 - 1.5], [q * 0.7, y1 - 0.7], [q, y1 - 0.1], [q * 0.96, y1 + h - 0.12], [q * 1.16, y1 + h], [q * 1.16, y1 + h + 0.08]]), { fine: stones(0.3, 0.46, { round: [u, v, q] }) }); put(hue(i, ROOF), cone(u, y1 + h + 0.06, v, q * 1.18, q * 3, { bend }), { fine: lapped(0.22, 0.32, { round: [u, v, q] }) }); put(LIT, lights([[u, y1 + h * 0.3, 0.13, 0.42]], v + q * 0.97)); };
    if (up(3)) bud(1.45, 2.9, 0.72, 1.2, 2, 0.5); if (up(5)) bud(-1.5, 5.0, 0.8, 1.35, 4, -0.55); if (up(7)) bud(1.5, 7.4, 0.66, 1.1, 5, 0.45);
    // From where the stars are looked at: a dome beside the tower, on a tower of its own.
    if (up(2)) { const u = -3.75, v = -1.1, h = 1.5 + 0.2 * s; put(WALL, drum(u, v, [[1.15, -0.3], [0.95, 0.4], [0.86, h], [1.04, h + 0.14], [1.04, h + 0.26]]), { fine: stones(0.34, 0.56, { round: [u, v, 0.95] }) }); put(hue(1, DEEP), less(0.03, ball(u, h + 0.2, v, 0.95, 1), slab(u - 0.2, u + 0.2, h + 0.4, h + 2, v, v + 1.6)), { fine: boards(0.42, { round: [u, v, 0.9] }) }); put(GOLD, fuse(0.03, rod([[u, h + 0.5, v + 0.2, 0.16], [u + 0.05, h + 1.45, v + 1.1, 0.18]]), rod([[u + 0.045, h + 1.35, v + 1, 0.23], [u + 0.06, h + 1.5, v + 1.14, 0.23]]))); put(INK, board(gate(u, 0.02, 0.26, 0.8), v + 0.3, v + 1.02, { r: 0.02 }));
      if (up(4)) put(PALE, less(0.05, slab(-3.4, -1.2, h - 0.55, h + 0.02, v - 0.35, v + 0.2, { r: 0.05 }), board(disc(0.72, -2.4, h - 0.75), v - 1, v + 1)), { fine: stones(0.26, 0.42) }); ledge([[-3.2, h, v - 0.05], [-1.9, h, v - 0.05]]); }
    // The orrery: the sun with what goes round it.
    if (up(6)) { const u = 3.75, v = -0.9; put(PALE, drum(u, v, [[0.85, -0.3], [0.8, 0.5], [0.45, 0.62], [0.26, 0.9], [0.2, 1.7], [0.3, 1.8]])); put(hue(3, GOLD), ball(u, 2.25, v, 0.5)); put(GOLD, set(less(0.02, drum(0, 0, [[1.05, -0.06], [1.05, 0.06]]), drum(0, 0, [[0.92, -0.5], [0.92, 0.5]])), [u, 2.25, v], { lean: 0.35, tip: 0.3 })); twice((q) => put(q < 0 ? hue(6, 0x7f9ac4) : hue(2, 0xb4694c), ball(u + q * 0.94, 2.25 + q * 0.31, v + 0.1, 0.2), { rub: 0.04 })); ledge([[u - 0.6, 0.5, v + 0.62], [u + 0.6, 0.5, v + 0.62]]); }
    if (up(8)) { const u = x + 1.32, y1 = y + 0.05 + hat * 0.94; put(GOLD, fuse(0.03, rod([[u - 0.02, y1 - 0.15, z + 0.08, 0.09], [u, y1 + 0.4, z + 0.08, 0.08]]), board(star(5, 0.55, 0.23, u, y1 + 0.78), z - 0.02, z + 0.18))); }
    fall(steps.line);
  },
};
// The part of a line round a tower that is in front of it.
const cut = (line, z) => { const out = []; let on = null; for (const p of line) { if (p[2] > z - 0.1) { if (!on) out.push((on = [])); on.push(p); } else on = null; } return out.filter((l) => l.length > 1); };
export { cut };
