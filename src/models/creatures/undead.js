// The dead who will not stay put: L, M, V, W, Z.
import { one } from '../bodies/person.js';
import { BONE, GOLD, shade } from '../bodies/parts.js';
import { ribs, wraps } from '../bodies/skins.js';
import { join, limb, pull } from '../form/shapes.js';

const GLOW = 0xffe04a;
// Bodies for the ones who used to be somebody: the shape they had in life.
const WAS = {
  kobold: { size: 0.76, big: 1.18, wide: 0.92, face: { nose: 'snout', ears: 'point' }, tail: ['thick'] }, gnome: { size: 0.72, big: 1.2, wide: 1.02, face: { nose: 'big' } }, orc: { size: 0.96, wide: 1.08, face: { nose: 'pig', ears: 'point', teeth: 'tusks', jaw: true } }, dwarf: { size: 0.86, tall: 0.88, big: 1.16, wide: 1.2, face: { nose: 'big' } },
  elf: { tall: 1.06, wide: 0.86, face: { ears: 'point' } }, human: { face: {} }, ettin: { size: 1.14, tall: 1.06, big: 0.88, wide: 1.24, heads: 2, face: { jaw: true } }, giant: { size: 1.18, tall: 1.08, big: 0.8, wide: 1.22, arm: 1.12, face: { nose: 'big', jaw: true } },
};
// Wound in strips of cloth, one end of which has come loose behind.
const mummy = (who, cloth, o = {}) => { const w = WAS[who]; return one(`${who} mummy`, { ...w, skin: cloth, bare: true, carve: wraps(), pose: 'out', ...o, face: { ...w.face, brow: false, eye: GLOW }, more: (P, B) => { const [x, y, z] = B.on(2.7, 0.36, 0); P.add(shade(cloth, 0.86), [x - 0.14, 0.09, z - 0.16, x + 0.14, 0.42, z + 0.06], limb([[x, y, z + 0.01, 0.034], [x + 0.05, 0.28, z - 0.045, 0.031], [x + 0.01, 0.2, z - 0.06, 0.03], [x + 0.06, 0.13, z - 0.075, 0.026]]), { detail: 50 }); o.more?.(P, B); } }); };

// A zombie holds its arms out. Its clothes are what it was buried in, one eye is dead, and its jaw hangs.
const zombie = (who, skin, coat, o = {}) => { const w = WAS[who]; return one(`${who} zombie`, { ...w, skin, coat, legs: 0x5a5048, boots: skin, pose: 'out', sleeves: false, ...o, face: { ...w.face, brow: shade(skin, 0.6), wide: 1.25, eye: 0xf0ecc0, ...o.face } }); };
const lich = (name, robe, trim, o) => one(name, { skin: BONE, coat: robe, robe, bell: true, wide: 0.94, tall: 1.04, face: { nose: 'skull', ears: 'none', brow: false, eye: trim, wide: 1.3 }, hat: ['hood', robe], belt: trim, hold: ['staff', trim], ...o });
const vampire = (name, o) => one(name, { skin: 0xe4e0ee, coat: 0x2f2a3a, legs: 0x241f2e, boots: 0x1a1622, wide: 0.94, tall: 1.05, hair: ['short', 0x1f1a28], face: { ears: 'point', teeth: 'fangs', eye: 0xc02838, brow: 0x1f1a28, cross: true }, cape: 0xa01c2c, collar: 0xa01c2c, chain: 0xd1483f, ...o });

export default [
  lich('lich', 0x8a5a3a, 0x9af05a), lich('demilich', 0xb8402c, 0xffb03a, { horns: ['up', BONE], hat: undefined, collar: 0x7a2418 }), lich('master lich', 0x9a3ac0, 0xff6ad0, { hat: ['crown'], collar: 0x5a1f7a, cape: 0x5a1f7a }), lich('arch-lich', 0x2a2438, 0x5ad0ff, { hat: ['crown', 0xd8f0ff, 0x5ad0ff], collar: 0x3f5fd0, cape: 0x1a1628, chain: 0x5ad0ff, cuffs: 0x3f5fd0, off: ['book', 0x4a2f7a] }),
  mummy('kobold', 0xb8b0a8), mummy('gnome', 0xd8a890, { hat: ['point', 0xb87a62] }), mummy('orc', 0xb4b8a0), mummy('dwarf', 0xd89888, { beard: [0.9, 0xc8886a] }), mummy('elf', 0xb8d4a4, { hair: ['long', 0xd8d4b0] }), mummy('human', 0xf0e6cc, { chain: 0x3fa0b0 }), mummy('ettin', 0xa8bce0), mummy('giant', 0xb0dce0),
  zombie('kobold', 0x9ab0a0, 0x8a7a5a), zombie('gnome', 0xb0b888, 0x8a5a3a, { hat: ['point', 0x7a4a3a] }), zombie('orc', 0xa8a898, 0x6a5a5a), zombie('dwarf', 0xb8a080, 0x8a4438, { beard: [0.9, 0x9a7a5a], hat: ['helm', 0x8a7a6c] }), zombie('elf', 0xa8c8a0, 0x4f7a4a, { hair: ['long', 0xc8c49a] }), zombie('human', 0xb0c8a0, 0x7a8ab0, { hair: ['wild', 0x5a5048] }), zombie('ettin', 0x98a8c8, 0x7a6248), zombie('giant', 0x9ac4c0, 0x8a5a4a, { hair: ['fringe', 0x5a6a5a] }),
  one('ghoul', { skin: 0x7a7488, bare: true, wide: 0.94, legs: 0x4a4454, carve: ribs, claws: BONE, pose: 'out', arm: 0.94, leg: 0.9, face: { nose: 'skull', ears: 'point', teeth: 'fangs', eye: GLOW, wide: 1.2, brow: 0x4a4454, cross: true } }),
  // Its middle is thin, and the ribs are drawn round it from the breastbone.
  one('skeleton', { skin: BONE, bare: true, wide: 0.72, tall: 1.05, arm: 0.72, leg: 0.74, hand: 0.95, carve: ribs, face: { nose: 'skull', ears: 'none', brow: false, eye: 0xffa030, wide: 1.4 }, hold: ['sword'], guard: ['shield', 0x8a5a3a], kilt: [0x6a4a3a, 0.17] }),
  vampire('vampire'), vampire('vampire leader', { coat: 0x3f4fa8, cape: 0x4b2f8a, collar: 0x4b2f8a, hat: ['band', GOLD], stache: 0x1f1a28, chain: GOLD, belt: GOLD }), vampire('Vlad the Impaler', { coat: 0x7a1424, robe: 0x7a1424, belt: GOLD, cuffs: GOLD, hat: ['crown'], stache: 0x1f1a28, hair: ['long', 0x1f1a28], cape: 0x1f1a28, collar: 0xd1483f, chain: GOLD, hold: ['spear'] }),
  one('barrow wight', { skin: 0xb0b4c8, coat: 0x5a6080, robe: 0x5a6080, bell: true, hair: ['long', 0xe4e4f0], face: { nose: 'skull', eye: 0xbff0ff, wide: 1.2, brow: 0x7a7c94, cross: true }, hat: ['helm', 0x7a7c94], hold: ['sword', 0xb8ecff], cape: 0x3a3e58 }),
  one('wraith', { skin: 0x4a4460, coat: 0x3a3450, float: true, bell: true, hat: ['hood', 0x2f2a44], face: { nose: 'none', ears: 'none', brow: false, eye: 0xff7a6a, wide: 1.25 }, pose: 'up' }),
  // Under the hood there is nothing but two eyes, and yet it wears a crown.
  one('Nazgul', { skin: 0x1f1a28, coat: 0x2a2236, robe: 0x2a2236, bell: true, tall: 1.06, hat: ['hood', 0x2a2236], face: { nose: 'none', ears: 'none', brow: false, eye: 0xff5a4a, wide: 1.2, more: (P, { H }) => P.add(0xa8a4b8, [-0.27, H + 0.09, -0.28, 0.27, H + 0.36, 0.26], join(0.012, limb(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.202, H + 0.15, Math.cos(a) * 0.202 - 0.02, 0.028]; })), [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return pull([s * 0.202, H + 0.16, c * 0.202 - 0.02], [s * 0.225, H + 0.29, c * 0.225 - 0.02], 0.04, { side: [c, 0, -s], flat: 0.65, tip: 0.3 }); })), { detail: 52, melt: 0.02, shine: 0.5 }) }, gloves: 0x8a8898, cape: 0x1a1424, belt: 0x8a8898, hold: ['big sword', 0xc8d8ff] }),
];
