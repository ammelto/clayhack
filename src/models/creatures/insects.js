import { bug } from '../bodies/bug.js';
const one = (name, o) => ({ name, make: (K) => bug(K, o) }), GLASS = 0xe8f4fc;
export default [
  one('giant ant', { coat: 0x9a5a34, jaws: 0x5a3020 }), one('soldier ant', { coat: 0x3f6fd0, head: 0x5a8ae8, jaws: 0xf2c23c, plump: 1.08, eye: { white: 0xffd8c8 } }), one('fire ant', { coat: 0xd8402c, back: 0xf07a2c, stripe: 0xd8402c, jaws: 0x8a2018, eye: { white: 0xffe08a } }),
  one('killer bee', { coat: 0x4a3a30, back: 0xf6c83c, stripe: 0x3a2c28, head: 0xf6c83c, wing: GLASS, stinger: 0x2a2028, fuzz: true, plump: 0.95 }), one('queen bee', { coat: 0x6a3a80, back: 0xf6c83c, stripe: 0x7a3a98, head: 0xf6c83c, wing: 0xe8d4fc, stinger: 0x4a2060, fuzz: true, crown: true, plump: 1.18 }),
  one('giant beetle', { coat: 0x2f3a4a, back: 0x3a4a68, head: 0x2f3a4a, jaws: 0x8a94a8, plump: 1.22, shine: 1, more: (F) => F.put(0x5a7098, [F.ball(0, 0.38, -0.2, 0.012, 0.03, 0.2)]) }),
  one('cave spider', { kind: 'spider', coat: 0x8a8a94, legs: 0x74747e, plump: 0.8 }), one('giant spider', { kind: 'spider', coat: 0x7a2f8a, back: 0x8f3aa4, legs: 0x5a2068, stripe: 0xf2c23c, fuzz: true, plump: 1.15, jaws: 0xf6ecd6, eye: { white: 0xffc8c0 } }),
  one('centipede', { kind: 'centipede', coat: 0xe0a83c, stripe: 0xb8702c, legs: 0x8a4a24, head: 0xb8502c, feelers: 0x8a4a24 }),
  one('scorpion', { kind: 'scorpion', coat: 0xc8542f, legs: 0xa03c22, stinger: 0x3a2028 }), one('Scorpius', { kind: 'scorpion', coat: 0x8a2fa0, legs: 0x6a1f7c, stinger: 0x9af05a, plump: 1.12, eye: { white: 0xffe27a }, more: (F) => F.put(0xf2c23c, [F.ring(0, 0.3, 0.06, 0.075, 0.018), ...F.round(5, (c, s) => F.cone(c * 0.075, 0.305, 0.06 + s * 0.075, 0.02, 0.004, 0.07, 0.006))], { k: 0.01, shine: 1 }) }),
  one('xan', { coat: 0xd1483f, back: 0xe8705a, stripe: 0xb8342e, head: 0xe8705a, wing: 0xffe4d8, stinger: 0x3a2028, plump: 0.9 }),
];
