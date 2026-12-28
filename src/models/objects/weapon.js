// Weapons lie flat with the point at +z, then turn a little. `yaw` tells the sack how far, so it can hang them straight.
const STEEL = 0xd9dde4, YAW = 0.8;
const lay = (THREE, ...parts) => { const g = new THREE.Group(), o = new THREE.Group(); g.add(...parts); g.rotation.y = YAW; o.add(g); return o; };
const def = (d) => ({ flat: true, yaw: YAW, ...d });
const shaft = ({ sd, piece }, from, to, r, color) => piece(sd.capsule([0, 0.06, from], [0, 0.06, to], r), [-r - 0.03, 0, from - r - 0.03, r + 0.03, 0.06 + r + 0.03, to + r + 0.03], color, { detail: 46 });
const WOOD = 0xa8703f;

export default [
  def({ cls: ['weapon'], make({ THREE, sd, op, piece }, { color }) {       // a sword
    return lay(THREE, piece(sd.box(0, 0.07, 0.14, 0.055, 0.032, 0.27, 0.028), [-0.1, 0, -0.17, 0.1, 0.14, 0.45], STEEL, { detail: 44, material: { shine: 0.9 } }),
      piece(op.blend(0.02, sd.capsule([-0.13, 0.075, -0.13], [0.13, 0.075, -0.13], 0.035), sd.capsule([0, 0.075, -0.14], [0, 0.07, -0.32], 0.04), sd.sphere(0, 0.075, -0.34, 0.052)), [-0.2, 0, -0.42, 0.2, 0.15, -0.07], color, { detail: 44 }));
  } }),
  def({ name: ['dagger', 'elven dagger', 'orcish dagger', 'silver dagger', 'athame', 'scalpel', 'knife', 'stiletto', 'worm tooth', 'crysknife'], make({ THREE, sd, op, piece }, { color }) {
    return lay(THREE, piece(op.blend(0.02, sd.box(0, 0.06, 0.06, 0.055, 0.028, 0.12, 0.026), sd.capsule([0, 0.06, 0.12], [0, 0.06, 0.27], 0.05, 0.016)), [-0.09, 0, -0.1, 0.09, 0.12, 0.32], STEEL, { detail: 50, material: { shine: 0.9 } }),
      piece(op.blend(0.02, sd.capsule([-0.09, 0.065, -0.07], [0.09, 0.065, -0.07], 0.03), sd.capsule([0, 0.065, -0.08], [0, 0.065, -0.22], 0.038), sd.sphere(0, 0.065, -0.24, 0.046)), [-0.15, 0, -0.32, 0.15, 0.13, -0.02], color, { detail: 48 }));
  } }),
  def({ name: ['spear', 'elven spear', 'orcish spear', 'dwarvish spear', 'silver spear', 'javelin', 'trident', 'lance', 'partisan', 'ranseur', 'spetum', 'glaive', 'voulge', 'fauchard', 'guisarme', 'bill-guisarme'], make(K, { color }) {
    const { THREE, sd, op, piece } = K;
    return lay(THREE, shaft(K, -0.46, 0.24, 0.032, WOOD), piece(op.scale(sd.capsule([0, 0.12, 0.25], [0, 0.12, 0.47], 0.085, 0.018), 1, 0.5, 1), [-0.12, 0, 0.14, 0.12, 0.13, 0.52], STEEL, { detail: 50, material: { shine: 0.9 } }),
      piece(sd.capsule([0, 0.06, 0.11], [0, 0.06, 0.2], 0.05), [-0.08, 0, 0.03, 0.08, 0.14, 0.28], color, { detail: 50 }));
  } }),
  def({ name: ['axe', 'battle-axe', 'halberd', 'bardiche', 'dwarvish mattock'], make(K, { color }) {
    const { THREE, sd, op, piece } = K, blade = op.carve(0.02, op.scale(sd.sphere(0.09, 0.14, 0.2, 0.17), 1, 0.45, 1), sd.sphere(-0.1, 0.06, 0.2, 0.11));
    return lay(THREE, shaft(K, -0.4, 0.32, 0.036, WOOD), piece(blade, [-0.02, 0, 0, 0.29, 0.15, 0.4], STEEL, { detail: 46, material: { shine: 0.9 } }), piece(sd.capsule([0, 0.06, 0.13], [0, 0.06, 0.27], 0.052), [-0.08, 0, 0.05, 0.08, 0.14, 0.35], color, { detail: 48 }));
  } }),
  def({ name: ['mace', 'silver mace', 'morning star', 'war hammer', 'club', 'aklys', 'flail', 'lucern hammer', 'bec de corbin'], make(K, { color }) {
    const { THREE, sd, op, piece } = K, knobs = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return sd.sphere(Math.cos(a) * 0.12, 0.11, 0.27 + Math.sin(a) * 0.12, 0.05); });
    return lay(THREE, shaft(K, -0.4, 0.2, 0.038, WOOD), piece(op.blend(0.03, sd.ellipsoid(0, 0.11, 0.27, 0.13, 0.1, 0.13), ...knobs), [-0.2, 0, 0.07, 0.2, 0.23, 0.47], color, { detail: 44, material: { shine: 0.8 } }));
  } }),
  def({ name: ['quarterstaff'], make: (K) => lay(K.THREE, shaft(K, -0.44, 0.44, 0.045, WOOD)) }),
  def({ name: ['bow', 'elven bow', 'orcish bow', 'yumi', 'crossbow'], make({ THREE, sd, piece }) {
    const arc = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.5; return [0.32 * Math.cos(a) - 0.16, 0.05, 0.42 * Math.sin(a)]; }), end = arc[12];
    return lay(THREE, piece(sd.coil(arc, 0.036), [-0.13, 0, -0.45, 0.21, 0.1, 0.45], WOOD, { detail: 46 }), piece(sd.capsule([end[0], 0.05, -end[2]], [end[0], 0.05, end[2]], 0.012), [end[0] - 0.03, 0.02, -0.43, end[0] + 0.03, 0.08, 0.43], 0xf6f0e4, { detail: 70, lumps: 0 }));
  } }),
  def({ name: ['arrow', 'elven arrow', 'orcish arrow', 'silver arrow', 'ya', 'crossbow bolt', 'dart'], make({ THREE, sd, op, piece }, { color }) {
    const at = [[-0.09, 0.12], [0.02, -0.12], [0.11, 0.08]];           // a few, crossed over each other
    return lay(THREE, piece(op.union(...at.map(([x, t], i) => sd.capsule([x - t * 0.3, 0.04 + i * 0.02, -0.24], [x + t * 0.3, 0.04 + i * 0.02, 0.22], 0.018))), [-0.2, 0, -0.28, 0.2, 0.12, 0.27], WOOD, { detail: 60, lumps: 0.4 }),
      piece(op.union(...at.map(([x, t], i) => sd.capsule([x + t * 0.3, 0.04 + i * 0.02, 0.22], [x + t * 0.36, 0.04 + i * 0.02, 0.31], 0.042, 0.012))), [-0.2, 0, 0.15, 0.22, 0.14, 0.36], STEEL, { detail: 60, lumps: 0.4 }),
      piece(op.union(...at.map(([x, t], i) => sd.box(x - t * 0.3, 0.05 + i * 0.02, -0.25, 0.045, 0.014, 0.065, 0.012))), [-0.2, 0, -0.34, 0.2, 0.13, -0.16], color, { detail: 60, lumps: 0.4 }));
  } }),
  def({ name: ['bullwhip', 'sling', 'rubber hose'], make({ THREE, sd, piece }) { return lay(THREE, piece(sd.spiral(0, 0.05, 0, 0.06, 0.25, 0.034, 0.012), [-0.32, 0, -0.32, 0.32, 0.1, 0.32], 0x7a4e33, { detail: 50 })); } }),
];
