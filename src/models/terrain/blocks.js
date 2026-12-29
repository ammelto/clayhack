import { MARKS, marked } from '../bodies/marks.js';
// Terrain laid by the hundred is `tile: true`: make() returns one mesh, drawn many times. The rest stands on a floor tile.
const slab = (color, h, detail, inset = 0.47) => ({ sd, piece }, { variant }) => piece(sd.box(0, h / 2, 0, inset, h / 2, inset, Math.min(0.1, h * 0.42)), [-0.55, -0.02, -0.55, 0.55, h + 0.08, 0.55], color, { detail, seed: variant + 1, ao: 0.6 });
// The same tiles, built another way for another part of the dungeon: `form` says which.
const WALLS = {
  slab: slab(0x8f82b0, 0.78, 18, 0.49),
  brick: ({ sd, op, piece }, { variant: v }) => { const c = (v - 1) * 0.1; return piece(op.union(sd.box(0, 0.37, 0, 0.45, 0.37, 0.45, 0.03), ...[[0, c], [1, -c - 0.08], [2, c + 0.06]].flatMap(([row, at]) => { const y = 0.13 + row * 0.26, h = 0.112; return [[-0.49, at - 0.022], [at + 0.022, 0.49]].map(([a, b]) => sd.box((a + b) / 2, y, 0, (b - a) / 2, h, 0.49, 0.045)); })), [-0.55, -0.02, -0.55, 0.55, 0.86, 0.55], 0x8f82b0, { detail: 19, seed: v + 1, ao: 0.6 }); },
  rock: ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.1, sd.box(0, 0.33, 0, 0.43, 0.33, 0.43, 0.14), sd.sphere(-0.24, 0.52, 0.2 - v * 0.16, 0.24), sd.sphere(0.24, 0.46, -0.16 + v * 0.17, 0.26), sd.sphere(0.02 + v * 0.08, 0.24, 0.27, 0.23), sd.sphere(-0.2, 0.2, -0.24, 0.25)), [-0.56, -0.02, -0.56, 0.56, 0.9, 0.56], 0x8f82b0, { detail: 18, seed: v + 11, ao: 0.7, lumps: 2 }),
  block: ({ sd, op, piece }, { variant: v }) => piece(op.union(sd.box(0, 0.38, 0, 0.44, 0.38, 0.44, 0.04), sd.box(0, 0.19, 0, 0.485, 0.175, 0.485, 0.07), sd.box(0, 0.575, 0, 0.485, 0.18, 0.485, 0.07)), [-0.55, -0.02, -0.55, 0.55, 0.84, 0.55], 0x8f82b0, { detail: 17, seed: v + 21, ao: 0.6 }),
  spike: ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.07, sd.box(0, 0.27, 0, 0.45, 0.27, 0.45, 0.1), sd.capsule([-0.25, 0.4, 0.1 - v * 0.12], [-0.28, 0.82, 0.08 - v * 0.12], 0.19, 0.03), sd.capsule([0.18, 0.4, 0.2 - v * 0.1], [0.22, 0.72, 0.2 - v * 0.1], 0.2, 0.03), sd.capsule([0.05, 0.4, -0.25 + v * 0.06], [0.03, 0.88, -0.27 + v * 0.06], 0.18, 0.03)), [-0.55, -0.02, -0.55, 0.55, 0.96, 0.55], 0x8f82b0, { detail: 19, seed: v + 31, ao: 0.7, lumps: 1.5 }),
};
// A floor's form may have a pattern worked into its clay: 'flag/inlaid/c8503c' is the shape, the pattern and its colour (bodies/marks.js).
const EARTH = 0xd6b48c, FLOORS = {
  slab: ({ sd }) => [sd.box(0, 0.125, 0, 0.47, 0.125, 0.47, 0.1), { detail: 15, seed: 1 }],
  // Four stones, or three, with a joint between them.
  flag: ({ sd, op }, v) => { const a = [0.08, -0.12, 0][v], b = [-0.1, 0.06, 0.14][v], g = 0.018, bit = (x0, x1, z0, z1) => sd.box((x0 + x1) / 2, 0.125, (z0 + z1) / 2, (x1 - x0) / 2 - g, 0.125, (z1 - z0) / 2 - g, 0.045); return [op.union(sd.box(0, 0.09, 0, 0.45, 0.09, 0.45, 0.03), bit(-0.49, a, -0.49, b), bit(a, 0.49, -0.49, b), ...(v === 1 ? [bit(-0.49, 0.49, b, 0.49)] : [bit(-0.49, -a, b, 0.49), bit(-a, 0.49, b, 0.49)])), { detail: 18, seed: 41 }]; },
  earth: ({ sd, op }, v) => [op.blend(0.08, sd.box(0, 0.115, 0, 0.485, 0.115, 0.485, 0.07), sd.ellipsoid(-0.2 + v * 0.15, 0.2, 0.15 - v * 0.12, 0.26, 0.055, 0.22)), { detail: 14, seed: 51, lumps: 2.4 }],
};
const floor = (K, { form = 'slab', variant: v }) => {
  const [shape, mark, accent] = form.split('/'), [f, o] = (FLOORS[shape] || FLOORS.slab)(K, v), m = mark && marked(K, mark === 'checker' || shape !== 'flag' ? f : FLOORS.slab(K)[0], EARTH, mark, parseInt(accent, 16), v);
  return K.piece(m ? m.f : f, [-0.55, -0.02, -0.55, 0.55, 0.34, 0.55], EARTH, { ...o, ao: 0.6, seed: o.seed + v, ...(m && { detail: MARKS[mark].detail || 30, lumps: 0.6, paint: m.paint }) });
};
const formed = (forms) => (K, spec) => (forms[spec.form] || forms.slab)(K, spec);
// A still square of something liquid, for the view to set flowing (view/liquid.js). It reaches right to the edges, to join the next one.
const pool = (color, h = 0.2) => ({ THREE, clay }) => { const g = new THREE.BoxGeometry(1, h, 1, 12, 1, 12).translate(0, h / 2, 0); return new THREE.Mesh(g, clay(color, { shine: 1, prints: 0.25, tint: 0.3, boil: 0 })); };
// A wall of something that will not keep still.
const swell = (color) => ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.12, sd.box(0, 0.3, 0, 0.5, 0.3, 0.5, 0.1), sd.sphere(-0.18, 0.58, 0.1 - v * 0.2, 0.22), sd.sphere(0.2, 0.55, -0.12 + v * 0.2, 0.2)), [-0.56, -0.02, -0.56, 0.56, 0.9, 0.56], color, { detail: 17, seed: v + 9, ao: 0.6 });
export default [
  { sym: ['S_room', 'S_darkroom', 'S_engroom'], tile: true, variants: 3, forms: 'floors', make: floor },
  { sym: ['S_corr', 'S_litcorr', 'S_engrcorr'], tile: true, variants: 3, make: slab(0x84788c, 0.22, 15, 0.45) },
  { sym: ['S_vwall', 'S_hwall', 'S_tlcorn', 'S_trcorn', 'S_blcorn', 'S_brcorn', 'S_crwall', 'S_tuwall', 'S_tdwall', 'S_tlwall', 'S_trwall'], tile: true, raised: true, variants: 3, forms: 'walls', make: formed(WALLS) },
  { sym: ['S_pool'], tile: true, sunk: true, variants: 1, liquid: 'water', make: pool(0x4f97d6) },
  { sym: ['S_lava'], tile: true, sunk: true, variants: 1, liquid: 'lava', make: pool(0xf0702a) },
  { sym: ['S_ice'], tile: true, variants: 2, make: slab(0xbfe6ee, 0.24, 15, 0.49) },
  { sym: ['S_water'], tile: true, raised: true, liquid: 'waterwall', variants: 2, make: swell(0x5aa6e2) }, { sym: ['S_lavawall'], tile: true, raised: true, liquid: 'lavawall', variants: 2, make: swell(0xf47a30) },
  { sym: ['S_air'], tile: true, sunk: true, variants: 1, liquid: 'air', make: pool(0x9cc6ee, 0.15) },
  { sym: ['S_cloud'], tile: true, liquid: 'cloud', variants: 3, make: ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.05, sd.ellipsoid(0, 0.14, 0, 0.56, 0.14, 0.52), sd.ellipsoid(-0.27, 0.23, -0.2 + v * 0.16, 0.27, 0.16, 0.25), sd.ellipsoid(0.24, 0.25, 0.2 - v * 0.17, 0.3, 0.19, 0.27), sd.ellipsoid(0.06 - v * 0.1, 0.22, -0.28, 0.24, 0.15, 0.2)), [-0.62, -0.03, -0.58, 0.62, 0.5, 0.58], 0xe4eefb, { detail: 18, seed: v + 5, ao: 0.3 }) },
];
