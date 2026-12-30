import { bug } from '../bodies/bug.js';
const GLASS = 0xdcecf4, AMBER = 0xf2c04a;
export default [
  bug('giant ant', { coat: 0x9a5a34, jaws: 0x5a3020 }), bug('soldier ant', { coat: 0x3f6fd0, head: 0x5a8ae8, jaws: 0xf2c23c, size: 1.06, plump: 1.05, cross: true, stripe: 0x2a4a94 }), bug('fire ant', { coat: 0xd8402c, back: 0xf07a2c, stripe: 0xb83020, jaws: 0x8a2018, cross: true }),
  bug('killer bee', { coat: 0x4a3a30, back: 0xf0c03a, stripe: 0x3a2c28, head: 0xf0c03a, legs: 0x3a2c28, wing: GLASS, stinger: 0x2a2028, fuzz: true, size: 0.94, cross: true }), bug('queen bee', { coat: 0x6a3a80, back: 0xf0c03a, stripe: 0x7a3a98, head: 0xf0c03a, legs: 0x4a2060, wing: 0xe4d0f8, stinger: 0x4a2060, fuzz: true, crown: true, size: 1.1, plump: 1.12, cross: true }),
  bug('giant beetle', { coat: 0x2f3a4a, shell: 0x43557a, jaws: 0x8a94a8, size: 1.1, plump: 1.15, cross: true, eye: AMBER }),
  bug('cave spider', { kind: 'spider', coat: 0x8a8a94, legs: 0x74747e, size: 0.74 }), bug('giant spider', { kind: 'spider', coat: 0x7a2f8a, back: 0x8f3aa4, legs: 0x5a2068, stripe: 0xf2c23c, fuzz: true, size: 1.12, plump: 1.05, jaws: 0xf0e2c0, eye: 0xffd24a, cross: true }),
  bug('centipede', { kind: 'centipede', coat: 0xe0a83c, stripe: 0xb8702c, legs: 0x8a4a24, head: 0xb8502c, feelers: 0x8a4a24 }),
  bug('scorpion', { kind: 'scorpion', coat: 0xc8542f, legs: 0xa03c22, stinger: 0x3a2028, cross: true }), bug('Scorpius', { kind: 'scorpion', coat: 0x8a2fa0, legs: 0x6a1f7c, stinger: 0x9af05a, size: 1.14, plump: 1.08, eye: 0xffe27a, crown: true, cross: true }),
  bug('xan', { coat: 0xd1483f, back: 0xe8705a, stripe: 0xa82c28, head: 0xe8705a, legs: 0x8a2420, wing: 0xf8dcd0, stinger: 0x3a2028, plump: 0.88, cross: true }),
];
