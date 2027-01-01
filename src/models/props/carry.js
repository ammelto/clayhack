// What the sculptor carries things with. The worlds on the slabs are far too small for fingers (src/view/size.js), so a slab goes on a peel, like bread, and whoever lives on it goes in a pair of tweezers. That is also all there is ever to be seen
// of the sculptor: their hands are at the far ends of both, which are always out of the picture. There is one of each, and they have been used for years. Sizes are those of the workshop (shop.js). Both come from the front, +z.
import { sized } from '../form/prop.js';

const make = sized(2.4), one = (name, f) => make(`tool-${name}`, f, { hung: true }), METAL = { shine: 0.65 }, WOOD = 0xb07a48, WORN = 0xcf9c68, STEEL = 0xa7acb8, LEATHER = 0x7c4630, CORD = 0xd9c39a, SLIP = 0xc98f6d;
// The peel. BLADE: how far a slab may lie on it, to each side and to the front and back, and how thick it is. NECK: where its handle begins, and END where that ends: the blade goes under a slab, the neck comes up right in front of it.
// SIZE: how much bigger the whole of it is than it was modelled, as a slab is over a metre long.
export const SIZE = 2, BLADE = { x: 1.34, z: 0.46, thick: 0.03 }, NECK = [[0, -0.01, 0.56], [0, 0.15, 0.59], [-0.01, 0.31, 0.72], [-0.1, 0.39, 1.2]], END = [-2, 1.3, 9.6];
// The tweezers: their tips are at the middle of everything, and bent, so that they get at something from above. JOINT: where the two legs are one. CLOSED: how far the middle of each tip is from the other's when they touch. TIP: they are the fine ones, for miniatures: drawn out to a point that is thinner than whoever they hold (size.js).
export const JOINT = [0, 2.3, 7.4], CLOSED = 0.007, TAIL = [0, 5.7, 20];
const TIP = [[0, 0, 0, 0.007], [0.003, 0.05, 0.003, 0.0075], [0.008, 0.14, 0.012, 0.011], [0.016, 0.36, 0.07, 0.018]], LEG = [TIP[2], TIP[3], [0.032, 0.6, 0.32, 0.026], [0.062, 0.84, 1.05, 0.036], [0.1, 1.28, 3, 0.046], [0.085, 1.86, 5.4, 0.054], [0.03, 2.22, 7, 0.058], [0, 2.3, 7.4, 0.064]];

export default [
  one('peel', (F) => {
    const { x, z, thick } = BLADE, r = 0.09, at = (t) => NECK.at(-1).map((v, i) => v + (END[i] - v) * t), a = 0.2;
    F.put(STEEL, [F.flat([[-x + r, -z], [x - r, -z], [x, -z + r], [x, z], [0.62, z + 0.1], [-0.62, z + 0.1], [-x, z], [-x, -z + r]], { y: -thick / 2, t: thick / 2, rim: thick / 3, bevel: 0.05, soft: 0.01 }), F.coil([[-0.6, -0.005, 0.545], [0, 0.005, 0.56], [0.6, -0.005, 0.545]], 0.035), F.string([...NECK.map((p) => [...p, 0.045]), [...at(0.03), 0.046]], 20)], { k: 0.03, d: 34, ...METAL });
    // The wood is darker where it has been held, and there is slip on it that nobody has ever washed off.
    F.put(WOOD, F.worn(F.string([[...at(0.015), 0.055], [...at(0.05), 0.066], [...at(a), 0.058], [...at(0.6), 0.062], [...at(0.95), 0.068], [...at(1), 0.05]], 30), (px, y, q) => 0.003 * Math.sin(q * 9 + 3 * Math.sin(px * 7))), { d: 16, shine: 0.35, paint: (px, y, q) => (q > 1.9 && q < 2.05 ? 0x8a5a34 : q < 1.75 && Math.sin(q * 13 + px * 9 + y * 21) > 0.55 ? SLIP : q > 3.6 && q < 6 ? WORN : WOOD) });
    F.put(LEATHER, F.string([[...at(0.06), 0.074], [...at(0.1), 0.072]], 6), { d: 30, shine: 0.3 }); F.put(CORD, [0.056, 0.104].map((t) => F.string([[...at(t), 0.08], [...at(t + 0.006), 0.08]], 3)), { d: 34 });
  }),
  // One leg of them: the other one is the same, mirrored.
  one('tweezer', (F) => {
    F.put(STEEL, F.string(TIP, 16), { d: 130, ...METAL }); F.put(STEEL, [F.string(LEG, 60), F.string([[...JOINT, 0.064], [...TAIL, 0.06]], 8)], { k: 0.015, d: 52, ...METAL }); const at = (t) => JOINT.map((v, i) => v + (TAIL[i] - v) * t);
    F.put(CORD, F.many(3, (i) => F.string([[...at(0.015 + i * 0.01), 0.078], [...at(0.021 + i * 0.01), 0.078]], 3)), { k: 0.01, d: 44 });
  }),
];
