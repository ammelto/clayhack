// S_v... doors stand in a wall that runs north to south. The frame spans the gap in the wall.
const WOOD = 0xb4733a, FRAME = 0x7d5233;
const door = (open) => ({ THREE, sd, op, piece }, { sym }) => {
  const g = new THREE.Group(), i = new THREE.Group();
  i.add(piece(op.union(sd.box(-0.42, 0.5, 0, 0.075, 0.5, 0.12, 0.04), sd.box(0.42, 0.5, 0, 0.075, 0.5, 0.12, 0.04), sd.box(0, 0.98, 0, 0.5, 0.08, 0.13, 0.05)), [-0.54, 0, -0.17, 0.54, 1.1, 0.17], FRAME, { detail: 26 }));
  const leaf = new THREE.Group(), planks = op.union(...[-0.22, 0, 0.22].map((x) => sd.box(x + 0.33, 0.45, 0, 0.105, 0.44, 0.05, 0.035)));
  leaf.add(piece(planks, [-0.02, 0, -0.08, 0.69, 0.92, 0.08], WOOD, { detail: 30 }));
  const knob = piece(sd.sphere(0.58, 0.45, 0.075, 0.05), [0.5, 0.37, 0, 0.66, 0.53, 0.15], 0xf3cd4b, { detail: 44 }), bars = piece(op.union(sd.box(0.33, 0.68, 0.055, 0.31, 0.04, 0.025, 0.02), sd.box(0.33, 0.22, 0.055, 0.31, 0.04, 0.025, 0.02)), [0, 0.15, 0.02, 0.67, 0.75, 0.1], 0x5b4a4a, { detail: 40 });
  leaf.add(knob, bars); leaf.position.x = -0.34; if (open) leaf.rotation.y = -1.75; i.add(leaf);
  if (/^S_v/.test(sym)) i.rotation.y = Math.PI / 2;
  g.add(i); return g;
};
export default [
  { sym: ['S_vcdoor', 'S_hcdoor'], sides: true, make: door(false) },
  { sym: ['S_vodoor', 'S_hodoor'], sides: true, make: door(true) },
  { sym: ['S_ndoor'], make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.union(sd.box(0, 0.025, -0.36, 0.42, 0.035, 0.06, 0.03), sd.box(0, 0.025, 0.36, 0.42, 0.035, 0.06, 0.03)), [-0.47, -0.02, -0.46, 0.47, 0.09, 0.46], FRAME, { detail: 26 })); return g; } },
];
