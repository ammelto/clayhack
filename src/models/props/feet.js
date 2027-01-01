// What the hero kicks with, for the Kick button on the bench (src/ui/bench): one foot from the side, in whatever boots they wear, or in none. As bold as what stands beside it (carried.js).
//
//   { name: 'carried-boots', by }      by: see bootsOf. Without it the foot is bare
// NetHack tells us which boots they really are, and the hero may not know that yet. So the seven magic ones look alike here, as they do on the floor and on the hero (objects/armor.js).
import { sized } from '../form/prop.js';
const SKIN = 0xe6ac82, HIDE = 0x9c6238, TALL = 0x6e4a3a, IRON = 0xa4abb8, TAN = 0xb5713c, WHITE = 0xf6ead0, SOLE = 0x4a332c, FOOT = -2.3, Z = 0.2;
export const BOOTS = { low: 'low boots', high: 'high boots', iron: 'iron shoes', magic: null };
export const bootsOf = (worn) => (worn ? Object.keys(BOOTS).find((k) => BOOTS[k] === worn.name) || 'magic' : '');

export default [
  sized(2.4)('carried-boots', (F, { by = '' }) => {
    const sole = () => F.put(SOLE, F.box(0.1, FOOT + 0.09, Z, 0.6, 0.1, 0.32, 0.08), { d: 20 }), boot = (top, color, o = {}) => F.put(color, F.melt(0.16, F.rod([-0.22, top, Z], [-0.2, -1.78, Z], 0.34, 0.31), ...(o.toe || [F.ball(0.22, -1.9, Z, 0.47, 0.3, 0.31)])), { d: 18, shine: o.shine ?? 0.25 }), cuff = (y, color, r = 0.13, shine = 0.2) => F.put(color, F.ring(-0.22, y, Z, 0.31, r), { d: 20, shine });
    if (by === 'low') { boot(-1.3, HIDE); cuff(-1.2, TALL, 0.1); sole(); } else if (by === 'high') { boot(-0.72, TALL); cuff(-0.66, HIDE, 0.18); sole(); }
    // A cap on the toe, and a rim as hard as it is.
    else if (by === 'iron') { boot(-1.32, IRON, { shine: 0.6 }); F.put(0xd5dae4, [F.ball(0.42, -1.92, Z, 0.34, 0.31, 0.35), F.ring(-0.22, -1.2, Z, 0.32, 0.11)], { k: 0.002, d: 22, shine: 0.6 }); sole(); }
    // The toe turns up, and the cuff is white, as on those in the bag.
    else if (by) { boot(-0.92, TAN, { toe: [F.string([[-0.16, -1.9, Z, 0.32], [0.2, -1.94, Z, 0.3], [0.5, -1.88, Z, 0.21], [0.66, -1.64, Z, 0.13], [0.56, -1.46, Z, 0.09]])] }); cuff(-0.82, WHITE, 0.15); sole(); }
    // Five toes, the big one in front.
    else F.put(SKIN, [F.melt(0.2, F.rod([-0.24, -1.02, Z], [-0.22, -1.8, Z], 0.25, 0.25), F.ball(-0.26, -2.02, Z, 0.29, 0.26, 0.26), F.ball(0.16, -2.04, Z, 0.46, 0.22, 0.3)), ...[[0.62, 0.155, 0.02], [0.5, 0.105, 0.2], [0.38, 0.1, 0.27], [0.25, 0.09, 0.31], [0.13, 0.08, 0.33]].map(([x, r, z]) => F.ball(x, FOOT + r + 0.04, Z + z, r, r, r))], { k: 0.03, d: 24, shine: 0.1 });
  }, { hung: true }),
];
