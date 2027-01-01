// The iron hook for the door of the kiln (src/view/ending.js), which is too hot for anything else. It goes in under the handle of the door and up behind it, so that the door hangs in it. Its other end is where whoever holds it would be,
// which is always out of the picture, as with the peel and the tweezers (carry.js). Sizes are those of the workshop (shop.js). It comes from the front, +z, and the middle of the handle it holds is at the middle of everything.
import { sized } from '../form/prop.js';

const IRON = 0x6a6472, WORN = 0x8d8794, WOOD = 0xb07a48, CORD = 0xd9c39a;
// How thick the iron is, and how far up the hook goes until the handle lies in it: that one is as thick as HOLDS. HOOK_END: where its far end is.
export const ROD = 0.05, HOLDS = 0.112, SEAT = 0.038, HOOK_END = [0, 9.4, 15];
// From its tip, which stands up behind the handle, round under that and up in front of it, and then straight on to where it is held.
export const CROOK = [[0, 0.13, -0.24], [0, -0.03, -0.215], [0, -0.16, -0.12], [0, -0.2, 0], [0, -0.15, 0.13], [0, 0, 0.22], [0, 0.3, 0.42], [0, 0.95, 1.2]];

export default [sized(2.4)('tool-hook', (F) => {
  const from = CROOK.at(-1), at = (t) => from.map((v, i) => v + (HOOK_END[i] - v) * t), rod = [...CROOK.map((p, i) => [...p, i ? ROD : 0.032]), [...at(0.04), 0.058], [...at(0.62), 0.07]];
  F.put(IRON, [F.string(rod, 90)], { d: 42, shine: 0.55, paint: (x, y, z) => (z < 0.5 ? WORN : IRON) });
  // It was drawn out of one bar, and where that is still square it has been turned round itself, for a better grip.
  F.put(IRON, F.many(9, (i) => F.string([[...at(0.2 + i * 0.012), 0.075], [...at(0.204 + i * 0.012), 0.075]], 3)), { k: 0.02, d: 40, shine: 0.55 });
  F.put(WOOD, F.string([[...at(0.6), 0.12], [...at(0.8), 0.15], [...at(1), 0.13]], 16), { d: 20, shine: 0.35 }); F.put(CORD, [0.61, 0.97].map((t) => F.string([[...at(t), 0.16], [...at(t + 0.008), 0.16]], 3)), { d: 30 });
}, { hung: true })];
