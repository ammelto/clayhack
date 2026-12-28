// Terrain laid by the hundred is `tile: true`: make() returns one mesh, drawn many times. The rest stands on a floor tile.
const slab = (color, h, detail, inset = 0.47) => ({ sd, piece }, { variant }) => piece(sd.box(0, h / 2, 0, inset, h / 2, inset, Math.min(0.1, h * 0.42)), [-0.55, -0.02, -0.55, 0.55, h + 0.08, 0.55], color, { detail, seed: variant + 1, ao: 0.6 });
export default [
  { sym: ['S_room', 'S_darkroom', 'S_engroom'], tile: true, variants: 3, make: slab(0xd6b48c, 0.25, 15) },
  { sym: ['S_corr', 'S_litcorr', 'S_engrcorr'], tile: true, variants: 3, make: slab(0x84788c, 0.22, 15, 0.45) },
  { sym: ['S_vwall', 'S_hwall', 'S_tlcorn', 'S_trcorn', 'S_blcorn', 'S_brcorn', 'S_crwall', 'S_tuwall', 'S_tdwall', 'S_tlwall', 'S_trwall'], tile: true, raised: true, variants: 3, make: slab(0x8f82b0, 0.78, 18, 0.49) },
  { sym: ['S_pool', 'S_water'], tile: true, sunk: true, variants: 2, make: slab(0x4f97d6, 0.2, 15, 0.5) },
  { sym: ['S_lava', 'S_lavawall'], tile: true, sunk: true, variants: 2, make: slab(0xf0702a, 0.2, 15, 0.5) },
  { sym: ['S_ice'], tile: true, variants: 2, make: slab(0xbfe6ee, 0.24, 15, 0.49) },
  { sym: ['S_air', 'S_cloud'], tile: true, variants: 2, make: slab(0xdfe8f4, 0.2, 15, 0.5) },
];
