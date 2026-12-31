import { marked } from '../bodies/marks.js';
import { figure } from '../form/figure.js';
import { floorOf, underOf } from '../form/floor.js';
import { smax } from '../form/shapes.js';
import { wall } from '../form/wall.js';
import { HOLED, holed } from '../form/way.js';
// Terrain laid by the hundred is `tile: true`: make() returns one mesh, drawn many times. The rest stands on a floor tile.
//
// Walls and floors have a form for each part of the dungeon (models/form/wall.js, floor.js). Here they have the clay of the first one: the view gives them that of the level.
const WALL = 0x8f82b0, EARTH = 0xd6b48c, CLAY = { detail: 0.8, tint: 0.35, boil: 0 };
const tile = (color, { f, bounds, detail, paint = null }, look) => { const g = figure((P) => P.add(color, bounds, f, { detail, paint, melt: 0, ao: 0.6 }), { shine: 0.15, look: { ...CLAY, ...look } }), m = g.children[0]; g.remove(m); return m; };
// A colour with so much more or less of red, green and blue in it.
const mixed = (color) => { const c = [16, 8, 0].map((b) => (color >> b) & 255); return (by) => c.reduce((n, v, i) => (n << 8) | Math.min(255, Math.round(v * by[i])), 0); };
const painted = (color, paint) => { if (!paint) return null; const to = mixed(color); return (x, y, z) => to(paint(x, y, z)); };
// 'loaf/s/head': the form, which sides it goes on to, and whether anything is on top of it.
const walls = (K, { form = 'loaf/s/head', variant: v }) => { const [name, join, part] = form.split('/'), w = wall(name, { join, part, v }); return tile(WALL, { ...w, paint: painted(WALL, w.paint) }); };
// 'flag/inlaid/c8503c': the form, and the pattern worked into its clay with the colour of that (bodies/marks.js). 'flag/well': the form, with a hole for some stairs.
const floors = (K, { form = 'slab', variant: v }) => {
  const [name, mark, accent] = form.split('/'), one = floorOf(name, v), paint = painted(EARTH, one.paint); if (HOLED.includes(mark)) return tile(EARTH, { ...one, f: holed(one.f, mark), detail: 28, paint }); if (!mark) return tile(EARTH, { ...one, paint });
  const plain = floorOf(underOf(name, mark), v), m = marked(K, plain.f, EARTH, mark, parseInt(accent, 16), v, name); return tile(EARTH, { ...plain, f: m.f, detail: m.detail, paint: m.paint });
};
const slab = (color, h, inset, look) => (K, { variant: v }) => tile(color, { f: (x, y, z) => { const b = y - h + 0.012 * Math.cos((x * [1, 0.4, -0.7][v] + z * [0.3, -1, 0.8][v]) * 5); return 0.86 * smax(smax(Math.abs(x) - inset, Math.abs(z) - inset, 0.09), b, 0.08); }, bounds: [-0.55, -0.02, -0.55, 0.55, h + 0.08, 0.55], detail: 16 }, look);
// A still square of something liquid, for the view to set flowing (view/liquid.js). It reaches right to the edges, to join the next one.
const pool = (color, h = 0.2) => ({ THREE, clay }) => { const g = new THREE.BoxGeometry(1, h, 1, 12, 1, 12).translate(0, h / 2, 0); return new THREE.Mesh(g, clay(color, { shine: 1, prints: 0.25, tint: 0.3, boil: 0 })); };
// A wall of something that will not keep still.
const swell = (color) => ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.12, sd.box(0, 0.3, 0, 0.5, 0.3, 0.5, 0.1), sd.sphere(-0.18, 0.58, 0.1 - v * 0.2, 0.22), sd.sphere(0.2, 0.55, -0.12 + v * 0.2, 0.2)), [-0.56, -0.02, -0.56, 0.56, 0.9, 0.56], color, { detail: 17, seed: v + 9, ao: 0.6 });
export default [
  { sym: ['S_room', 'S_darkroom', 'S_engroom'], tile: true, variants: 3, forms: 'floors', make: floors },
  { sym: ['S_corr', 'S_litcorr', 'S_engrcorr'], tile: true, variants: 3, make: slab(0x84788c, 0.22, 0.46) },
  { sym: ['S_vwall', 'S_hwall', 'S_tlcorn', 'S_trcorn', 'S_blcorn', 'S_brcorn', 'S_crwall', 'S_tuwall', 'S_tdwall', 'S_tlwall', 'S_trwall'], tile: true, raised: true, variants: 3, forms: 'walls', make: walls },
  { sym: ['S_pool'], tile: true, sunk: true, variants: 1, liquid: 'water', make: pool(0x4f97d6) },
  { sym: ['S_lava'], tile: true, sunk: true, variants: 1, liquid: 'lava', make: pool(0xf0702a) },
  { sym: ['S_ice'], tile: true, variants: 2, make: slab(0xbfe6ee, 0.24, 0.49) },
  { sym: ['S_water'], tile: true, raised: true, liquid: 'waterwall', variants: 2, make: swell(0x5aa6e2) }, { sym: ['S_lavawall'], tile: true, raised: true, liquid: 'lavawall', variants: 2, make: swell(0xf47a30) },
  { sym: ['S_air'], tile: true, sunk: true, variants: 1, liquid: 'air', make: pool(0x9cc6ee, 0.15) },
  { sym: ['S_cloud'], tile: true, liquid: 'cloud', variants: 3, make: ({ sd, op, piece }, { variant: v }) => piece(op.blend(0.05, sd.ellipsoid(0, 0.14, 0, 0.56, 0.14, 0.52), sd.ellipsoid(-0.27, 0.23, -0.2 + v * 0.16, 0.27, 0.16, 0.25), sd.ellipsoid(0.24, 0.25, 0.2 - v * 0.17, 0.3, 0.19, 0.27), sd.ellipsoid(0.06 - v * 0.1, 0.22, -0.28, 0.24, 0.15, 0.2)), [-0.62, -0.03, -0.58, 0.62, 0.5, 0.58], 0xe4eefb, { detail: 18, seed: v + 5, ao: 0.3 }) },
];
