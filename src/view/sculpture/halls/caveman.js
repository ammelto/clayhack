// The Caveman's cave: a hill of rock that lies in ledges, a mouth in it with a mammoth's skull over it, and on top whatever they had learnt to build. With nothing won it is a ledge with a cold fire.
import { ball, board, cl, drum, fuse, less, noise3, rod, round, set, slab, torn, twice } from '../../../models/form/solid.js';
import { BONE, DARK, WOOD, arc, rubble, tint } from './bits.js';

const ROCK = 0xa08262, DEEP = 0x7f644c, HIDE = 0xb98a58, RED = 0xa8472e, BED = 0.78;
const cracks = (x, y, z) => 0.06 * Math.max(0, 1 - Math.abs(noise3(x * 0.8, y * 0.35, z * 0.8, 6)) * 8);
export default {
  title: 'The cave', ruin: 'A ledge of rock', wall: DEEP, trim: 0xc9ab82, metal: BONE, statue: 0xd9b48c, glow: 0xffb870, floor: { ground: 'earth', tones: [0xb08f69, 0x9a7a58], metal: BONE },
  land: { name: 'the mammoth steppe', rock: 0x9a7c5c, top: 0xb39a5c, cover: 0.85, crack: null, leaves: null, crown: 'round', grow: { stone: 10, flower: 4, tree: 2 } },
  make({ s, up, hue, put, full, court, hero, ledge, shelf, sign, vine, lamp, fall }) {
    court({ x: 0.3, z: 2.3, r: 3, flat: 0.86, wob: 0.3, step: 0.24 }); hero(0.4, 2.2); sign(0.2, 5.38, 4.4);
    // The hill: beds of rock, one on the other, each smaller and pushed about, so that every one leaves a ledge.
    const many = s ? 2 + Math.round(s * 0.9) : 1, beds = Array.from({ length: many }, (_, i) => { const k = 1 - i / (many + 1.6); return [-0.5 + 0.75 * Math.sin(i * 1.9), -2.5 - i * 0.3 + 0.25 * Math.cos(i * 2.3), 5.1 * k ** 0.85, 2.9 * k ** 0.75, i * BED]; });
    const tone = (x, y, z) => { const i = Math.floor((y - 0.02) / BED); return full && i > 0 ? tint(hue(i - 1, RED), ROCK, 0.18) : noise3(x * 0.4, y * 1.1, z * 0.4, 9) > 0.18 ? 0xb29373 : ROCK; };
    const hill = fuse(0.1, beds.map(([x, z, w, d, y], i) => torn(drum(x, z, [[w * 1.0, y - 0.35], [w * 1.03, y + BED * 0.35], [w, y + BED * 0.8], [w * 0.96, y + BED]], { flat: d / w, r: 0.1 }), 0.28, 0.62, i * 3 + 1)));
    const line = ([x, z, w, d, y], from = -1.35, to = 1.35, k = 0.93) => arc(x, z, w * k, y + BED, from, to, y + BED, d / w);
    if (!s) { put(ROCK, less(0.3, hill, ball(1.6, 0.9, -0.2, 1.5, 0.7, 1)), { fine: cracks }); put(DEEP, rubble([[-3.4, 0.9, 1.7], [4.1, 0.5, 1.5], [4.6, 1.3, 0.9]], 0)); put(DARK, fuse(0.03, round(6, 0.42, (a, b) => ball(3.9 + a, 0.05, 3.1 + b, 0.17, 0.15)))); put(WOOD, fuse(0.03, rod([[3.6, 0.1, 3.2, 0.09], [4.15, 0.34, 3.0, 0.08]]), rod([[3.75, 0.1, 2.85, 0.09], [4.05, 0.32, 3.3, 0.08]]))); ledge(line(beds[0])); shelf(line(beds[0], -0.8, 0.8, 0.6)); return; }
    // The mouth is no gate: one side is higher, and it goes in at a slant.
    const cave = fuse(0.4, ball(0.5, 0.55, -0.4, 2.0, 1.15, 2.2), ball(-0.9, 0.35, -0.2, 1.2, 0.8, 1.8)); put(tone, less(0.18, hill, cave), { fine: cracks }); lamp(0.4, 1.0, -0.6);
    put(DEEP, slab(-1.6, 2.2, -0.3, 0.14, -2.6, -0.1, { r: 0.05 }), { soil: 0.1 }); shelf([[-0.9, 0.14, -0.6], [2, 0.14, -0.6]], arc(0.3, 2.3, 2.75, 0.42, 1.75, 4.5, 0.42, 0.86));
    const over = many > 2 ? 2 : 1; beds.forEach((b, i) => { if (!i) ledge(arc(b[0], b[1], b[2] * 0.93, b[4] + BED, -1.5, -0.62, b[4] + BED, b[3] / b[2]), arc(b[0], b[1], b[2] * 0.93, b[4] + BED, 0.75, 1.5, b[4] + BED, b[3] / b[2])); else ledge(line(b)); });
    // The mammoth, over the way in.
    { const k = 0.95 + 0.03 * s, y = 1.95, z = 0.5, x = 0.45, SKULL = 0xd6c5a2, m = (f) => set(f, [x, y, z], { big: k, tip: 0.12 }); put(ROCK, torn(ball(x, 1.5, -0.5, 1.6, 0.55, 1.0), 0.12, 1.1, 5), { fine: cracks }); put(SKULL, m(fuse(0.14, twice((q) => ball(q * 0.34, 0.5, -0.1, 0.5, 0.52, 0.44)), slab(-0.8, 0.8, -0.02, 0.42, -0.35, 0.3, { r: 0.18 }), twice((q) => ball(q * 0.48, -0.16, 0.18, 0.34, 0.36, 0.34))))); put(DARK, m(fuse(0.02, twice((q) => ball(q * 0.6, 0.26, 0.28, 0.17, 0.13, 0.13)), ball(0, 0.0, 0.3, 0.19, 0.27, 0.14))), { rub: 0.04 });
      twice((q) => put(0xf2e4bd, rod([[x + q * 0.5, y - 0.2, z + 0.25, 0.2], [x + q * 0.85, y - 0.6, z + 0.7, 0.2], [x + q * 1.9, y - 1.0, z + 1.1, 0.19], [x + q * 2.75, y - 0.75, z + 1.2, 0.15], [x + q * 3.0, y - 0.1, z + 1.05, 0.08]]))); }
    const top = beds.at(-1), at = (i, u, v) => [beds[i][0] + u * beds[i][2], beds[i][4] + BED, beds[i][1] + v * beds[i][3]];
    // Fire on a ledge, huts of hide, a post with faces, and a ring of stones on the very top.
    if (up(2)) { const [x, y, z] = at(1, 0.72, 0.1); put(HIDE, drum(x, z, [[0.72, y - 0.3], [0.62, y + 0.25], [0.32, y + 0.95], [0.12, y + 1.3]], { sides: 7 }), { soil: 0 }); put(BONE, fuse(0.05, twice((q) => rod([[x - q * 0.1, y + 1.05, z, 0.1], [x + q * 0.36, y + 1.45, z, 0.09], [x + q * 0.22, y + 1.8, z, 0.06]])))); put(DARK, board([[x - 0.2, y - 0.1], [x + 0.2, y - 0.1], [x, y + 0.6]], z + 0.35, z + 0.62, { r: 0.03 }), { rub: 0.03 }); }
    if (up(3)) { const [x, y, z] = at(1, -0.62, 0.45); put(DEEP, fuse(0.03, round(7, 0.38, (a, b) => ball(x + a, y + 0.06, z + b, 0.16, 0.15)))); put(0xd8803a, fuse(0.06, round(5, 0.13, (a, b, t, i) => rod([[x + a, y, z + b, 0.14], [x + a * 1.3, y + 0.42, z + b, 0.13], [x + a * 0.2, y + 0.8 + (i % 2) * 0.24, z, 0.07]]))), { soil: 0 }); }
    if (up(4)) { const x = 4.35, z = 1.3; put(WOOD, fuse(0.05, drum(x, z, [[0.36, -0.3], [0.32, 2.6], [0.34, 3.0]]), twice((q) => ball(x + q * 0.5, 2.5, z, 0.42, 0.17, 0.13))), { fine: (a, b) => 0.08 * Math.max(0, 1 - Math.abs(((b + 9) % 0.8) - 0.4) * 9) }); put(hue(2, RED), fuse(0.02, [0.4, 1.2, 2.0].map((v) => ball(x, v + 0.1, z + 0.3, 0.2, 0.13, 0.1))), { rub: 0.03 }); put(DARK, fuse(0.02, [0.4, 1.2, 2.0].flatMap((v) => twice((q) => ball(x + q * 0.13, v + 0.36, z + 0.31, 0.065)))), { rub: 0.02 }); }
    if (up(5)) { const [x, y, z] = at(3, -0.6, 0.2); put(HIDE, drum(x, z, [[0.58, y - 0.3], [0.5, y + 0.2], [0.26, y + 0.8], [0.1, y + 1.1]], { sides: 6 }), { soil: 0 }); put(BONE, fuse(0.05, twice((q) => rod([[x - q * 0.08, y + 0.9, z, 0.09], [x + q * 0.3, y + 1.25, z, 0.08], [x + q * 0.16, y + 1.5, z, 0.065]])))); }
    if (up(6)) { const [x, , z, d] = [top[0], 0, top[1], top[3]], y = top[4] + BED; put(0xb8a48a, torn(fuse(0.03, round(6, 1, (a, b, t) => set(slab(-0.19, 0.19, -0.35, 1.05, -0.13, 0.13, { r: 0.07 }), [x + a * top[2] * 0.62, y, z + b * d * 0.6], { turn: t }))), 0.03, 3, 2)); }
    if (up(7)) twice((q) => { const x = -4.4 + q * 0.0, z = 1.2; if (q > 0) put(BONE, fuse(0.08, twice((e) => rod([[x + e * 0.95, -0.2, z, 0.2], [x + e * 1.05, 0.9, z, 0.18], [x + e * 0.6, 1.85, z, 0.14], [x + e * 0.03, 2.15, z, 0.1]])))); });
    if (up(8)) { const y = top[4] + BED; put(BONE, fuse(0.08, twice((q) => rod([[top[0] + q * 0.75, y - 0.3, top[1] + 0.1, 0.2], [top[0] + q * 1.1, y + 0.9, top[1] + 0.12, 0.18], [top[0] + q * 0.7, y + 1.9, top[1] + 0.1, 0.14], [top[0] + q * 0.04, y + 2.25, top[1] + 0.1, 0.1]])))); }
    beds.slice(1, 4).forEach((b) => vine(line(b, -1, 1, 1.02))); fall(beds.slice(0, over + 1).reverse().map((b) => [b[0], b[4] + BED, b[1] + b[3]]));
  },
};
