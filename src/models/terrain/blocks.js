// Terrain laid by the hundred is `tile: true`: make() returns one mesh, drawn many times. The rest stands on a floor tile.
const slab = (color, h, detail, inset = 0.47) => ({ sd, piece }, { variant }) => piece(sd.box(0, h / 2, 0, inset, h / 2, inset, Math.min(0.1, h * 0.42)), [-0.55, -0.02, -0.55, 0.55, h + 0.08, 0.55], color, { detail, seed: variant + 1, ao: 0.6 });
// A wall of something that will not keep still.
const swell = (color) => ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.12, sd.box(0, 0.3, 0, 0.5, 0.3, 0.5, 0.1), sd.sphere(-0.18, 0.58, 0.1 - v * 0.2, 0.22), sd.sphere(0.2, 0.55, -0.12 + v * 0.2, 0.2)), [-0.56, -0.02, -0.56, 0.56, 0.9, 0.56], color, { detail: 17, seed: v + 9, ao: 0.6 });
export default [
  { sym: ['S_room', 'S_darkroom', 'S_engroom'], tile: true, variants: 3, make: slab(0xd6b48c, 0.25, 15) },
  { sym: ['S_corr', 'S_litcorr', 'S_engrcorr'], tile: true, variants: 3, make: slab(0x84788c, 0.22, 15, 0.45) },
  { sym: ['S_vwall', 'S_hwall', 'S_tlcorn', 'S_trcorn', 'S_blcorn', 'S_brcorn', 'S_crwall', 'S_tuwall', 'S_tdwall', 'S_tlwall', 'S_trwall'], tile: true, raised: true, variants: 3, make: slab(0x8f82b0, 0.78, 18, 0.49) },
  { sym: ['S_pool'], tile: true, sunk: true, variants: 2, make: slab(0x4f97d6, 0.2, 15, 0.5) },
  { sym: ['S_lava'], tile: true, sunk: true, variants: 2, make: slab(0xf0702a, 0.2, 15, 0.5) },
  { sym: ['S_ice'], tile: true, variants: 2, make: slab(0xbfe6ee, 0.24, 15, 0.49) },
  { sym: ['S_water'], tile: true, raised: true, variants: 2, make: swell(0x5aa6e2) }, { sym: ['S_lavawall'], tile: true, raised: true, variants: 2, make: swell(0xf47a30) },
  { sym: ['S_air'], tile: true, sunk: true, variants: 2, make: slab(0x9cc6ee, 0.12, 12, 0.5) },
  { sym: ['S_cloud'], tile: true, variants: 3, make: ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.05, sd.ellipsoid(0, 0.14, 0, 0.56, 0.14, 0.52), sd.ellipsoid(-0.27, 0.23, -0.2 + v * 0.16, 0.27, 0.16, 0.25), sd.ellipsoid(0.24, 0.25, 0.2 - v * 0.17, 0.3, 0.19, 0.27), sd.ellipsoid(0.06 - v * 0.1, 0.22, -0.28, 0.24, 0.15, 0.2)), [-0.62, -0.03, -0.58, 0.62, 0.5, 0.58], 0xe4eefb, { detail: 18, seed: v + 5, ao: 0.3 }) },
];
