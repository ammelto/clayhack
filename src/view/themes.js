// What each part of the dungeon looks like, and where its decor goes. No three.js here, so it can be tested alone.
//
// Decor is only ever for show. Its rules, which test/decor.test.js holds it to:
//   - It is worked out from what the player can already see (the squares shown, and the level's name), never from the engine.
//   - Nothing stands on a floor. Floor decor is flat, and gives way to anything that is really there.
//   - None of it looks like something NetHack has for real: no candles, boxes, books or bones on the ground.
//   - A square nobody has seen is treated the same whatever the reason: solid rock and an undiscovered passage look alike.
export const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

// wall, floor, corr: colours. walls, floors: the shape of the blocks. edge: what hallways run between. floorDecor: flat, on the floor.
// hang: on the front of a wall. top: on top of a side wall. corner: on the corners of rooms. bed: what lies far below it all.
const THEMES = {
  cellar: { wall: 0x8f82b0, floor: 0xd6b48c, walls: 'brick', floors: 'flag', edge: 'wall', night: 0x1d1726, floorDecor: ['cracks', 'lozenge', 'moss'], hang: ['torch', 'banner', 'torch', 'torch', 'vines'], top: ['urn', 'mushrooms'], corner: 'pillar', bed: 'mound', bedColor: 0x4a3f63, accents: [0xc8503c, 0x4a72c4, 0xe0a83a] },
  garden: { wall: 0x86a06e, floor: 0xcdb98a, walls: 'rock', floors: 'flag', edge: 'water', night: 0x121d18, floorDecor: ['moss', 'flower', 'moss'], hang: ['vines', 'torch', 'torch', 'lantern'], top: ['mushrooms', 'mushrooms'], corner: 'toadstool', bed: 'mound', bedColor: 0x35543c, accents: [0xd8564a, 0xe88fb0, 0xe0a83a] },
  crypt: { wall: 0x7486ac, floor: 0xb9ab9e, walls: 'brick', floors: 'slab', edge: 'wall', night: 0x131826, floorDecor: ['lozenge', 'cracks', 'corners'], hang: ['torch', 'crest', 'banner', 'torch'], top: ['urn', 'crystals'], corner: 'pillar', bed: 'spires', bedColor: 0x37446b, accents: [0x5a78c8, 0x8a5ab0, 0xb8bccb] },
  warren: { wall: 0xb67c80, floor: 0xd2ab90, walls: 'rock', floors: 'earth', edge: 'wall', night: 0x24141c, floorDecor: ['ripple', 'flower', 'cracks'], hang: ['torch', 'lantern', 'torch', 'vines'], top: ['crystals', 'mushrooms'], corner: 'stalagmite', bed: 'mound', bedColor: 0x643848, accents: [0xe88fb0, 0xf0a860, 0xb158ad] },
  deep: { wall: 0x5f969a, floor: 0xaeb0a6, walls: 'rock', floors: 'slab', edge: 'water', night: 0x0d1d24, floorDecor: ['ripple', 'corners', 'moss'], hang: ['torch', 'crest', 'torch', 'lantern'], top: ['crystals', 'crystals'], corner: 'stalagmite', bed: 'spires', bedColor: 0x245560, accents: [0x7fe0d8, 0x8fb4f0, 0xb8a0f0] },
  mines: { wall: 0xa67c52, floor: 0xb99468, walls: 'rock', floors: 'earth', edge: 'wall', night: 0x1a1410, floorDecor: ['ripple', 'cracks'], hang: ['beam', 'lantern', 'beam'], top: ['mushrooms', 'crystals', 'stalagmite'], corner: 'stalagmite', bed: 'mound', bedColor: 0x553c26, accents: [0xf0a83c] },
  sokoban: { wall: 0x5c94ba, floor: 0xcfcbb8, walls: 'block', floors: 'slab', edge: 'wall', night: 0x101c28, floorDecor: ['checker'], hang: ['lantern', 'banner'], top: ['ball'], corner: 'blocks', bed: 'cubes', bedColor: 0x2c4d68, accents: [0xe0a83a, 0xc8503c, 0x5c9c4c] },
  ludios: { wall: 0xd0a83e, floor: 0xd6b48c, walls: 'brick', floors: 'flag', edge: 'wall', night: 0x1d1808, floorDecor: ['lozenge', 'corners'], hang: ['banner', 'torch', 'crest'], top: ['urn'], corner: 'pillar', bed: 'cubes', bedColor: 0x5e4a1c, accents: [0xa02c3c] },
  gehennom: { wall: 0xb0523f, floor: 0x8d6a66, walls: 'spike', floors: 'earth', edge: 'wall', night: 0x260c0e, floorDecor: ['embers', 'cracks'], hang: ['skull', 'torch', 'torch', 'chains'], top: ['spikes'], corner: 'horns', bed: 'spires', bedColor: 0x7a2a1c, accents: [0x6a1c24] },
  quest: { wall: 0x9a9a62, floor: 0xd0b486, walls: 'brick', floors: 'flag', edge: 'wall', night: 0x171a10, floorDecor: ['corners', 'moss'], hang: ['banner', 'torch', 'crest'], top: ['urn', 'mushrooms'], corner: 'pillar', bed: 'mound', bedColor: 0x4a5230, accents: [0x4a72c4, 0xc8503c] },
  'Astral Plane': { wall: 0xd9d2ee, floor: 0xe9e2f0, walls: 'brick', floors: 'slab', edge: 'wall', night: 0x4a4474, floorDecor: ['corners'], hang: ['banner', 'crest'], top: ['urn'], corner: 'pillar', bed: 'puffs', bedColor: 0x9a90d0, accents: [0xf3cd4b, 0xf4f0ff] },
  Fire: { wall: 0xc0502c, floor: 0x9a5a48, walls: 'spike', floors: 'earth', edge: 'wall', night: 0x3b120a, floorDecor: ['embers'], hang: ['torch'], top: ['spikes'], corner: 'stalagmite', bed: 'spires', bedColor: 0xa03a18, accents: [0xf0702a] },
  Earth: { wall: 0x8c6a48, floor: 0xa98258, walls: 'rock', floors: 'earth', edge: 'wall', night: 0x17110c, floorDecor: ['ripple', 'cracks'], hang: ['vines'], top: ['stalagmite'], corner: 'stalagmite', bed: 'mound', bedColor: 0x4a3623, accents: [0x8a6a3a] },
  Air: { wall: 0x8f82b0, floor: 0xd6b48c, walls: 'slab', floors: 'slab', edge: 'wall', night: 0x6d9ccb, floorDecor: [], hang: [], top: [], bed: 'puffs', bedColor: 0xc8dcf4, accents: [0xffffff] },
  Water: { wall: 0x8f82b0, floor: 0xb9d8e6, walls: 'slab', floors: 'slab', edge: 'wall', night: 0x113a58, floorDecor: [], hang: [], top: [], bed: 'puffs', bedColor: 0x1f6288, accents: [0xffffff] },
};
export const THEME_NAMES = Object.keys(THEMES);

// `style` is the kind of wall NetHack drew: main, mines, gehennom, ludios or sokoban. `name` is the level as the status line has it.
export function themeFor(style, name = '') {
  const n = +(/\d+/.exec(name)?.[0] || 1), kind = THEMES[name] ? name : /^Home/.test(name) ? 'quest' : style !== 'main' && THEMES[style] ? style : n < 5 ? 'cellar' : n < 10 ? 'garden' : n < 15 ? 'crypt' : n < 20 ? 'warren' : 'deep', t = THEMES[kind];
  // Neighbouring levels of one theme still differ: another flag, another pattern, and now and then water where there were walls.
  return { ...t, kind, n, seed: n * 13 + kind.length, accent: t.accents[n % t.accents.length], motif: t.floorDecor[n % (t.floorDecor.length || 1)], edge: n % 3 === 2 ? (t.edge === 'wall' && /cellar|crypt|warren|quest/.test(kind) ? 'water' : t.edge) : t.edge };
}

const HALL = /^S_(lit|engr)?corr$/, FLOOR = /^S_(dark)?room$/, WALL = /^S_(?!lava).*(wall|corn)$/, CORNER = /^S_(tl|tr|bl|br)corn$/, WALK = /room$|corr$|door$|stair$|ladder$|bridge$/;
const LATTICE = { lozenge: (x, y) => (x + 2 * y) % 5 === 0, corners: (x, y) => (2 * x + y) % 7 === 0 && y % 2 === 0, flower: (x, y) => (x + 3 * y) % 7 === 0, checker: (x, y) => (x + y) % 2 === 0 };
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// What decorates one square. `at(x, y)` is the square as the player sees it: { sym, thing } or null when it has not been seen.
// Each piece is { model, x, y, z, turn, tall, color, light }: y is up, and color is null for the model's own.
export function decorFor(x, y, at, theme) {
  const me = at(x, y), out = [], h = (s) => hash(x, y, theme.seed + s); if (!me) return out;
  const sym = (i, j) => { const c = at(x + i, y + j); return c && c.sym !== 'S_stone' ? c.sym : null; };
  const add = (model, o = {}) => out.push({ model, x, y: 0, z: y, turn: 0, tall: 1, color: null, light: 0, ...o });
  if (HALL.test(me.sym)) {
    SIDES.forEach(([i, j], side) => {
      if (sym(i, j)) return;
      // Each side is two short lengths, so that a hallway that turns a corner diagonally is not walled off.
      for (const half of [-1, 1]) {
        const ci = i || half, cj = j || half; if (WALK.test(sym(ci, cj) || '')) continue;
        add(theme.edge === 'water' ? 'gutter' : 'kerb', { x: x + i * 0.62 + (i ? 0 : half * 0.25), z: y + j * 0.62 + (j ? 0 : half * 0.25), turn: -side * Math.PI / 2 + (hash(x + ci, y + cj, 3) < 0.5 ? 0 : Math.PI) * (theme.edge === 'water' ? 0 : 1), tall: theme.edge === 'water' ? 1 : j === 1 ? 0.3 : 0.75 + 0.5 * hash(x * 2 + ci, y * 2 + cj, theme.seed), color: theme.wall });
      }
      if (j === -1 && h(20) < 0.2 && !WALK.test(sym(-1, -1) || '') && !WALK.test(sym(1, -1) || '')) add('stake', { z: y - 0.52, light: 0.7 });
    });
    return out;
  }
  if (FLOOR.test(me.sym)) {
    if (me.thing || !theme.motif) return out;
    const L = LATTICE[theme.motif]; if (L ? L(x, y) : h(21) < 0.17) add(theme.motif, { turn: L ? 0 : Math.floor(h(22) * 4) * Math.PI / 2, color: /lozenge|corners|checker|flower/.test(theme.motif) ? theme.accent : null, tall: 1 });
    return out;
  }
  if (!WALL.test(me.sym) || me.thing) return out;
  const open = (i, j) => { const s = sym(i, j); return !!s && /room$|corr$/.test(s); }, lit = (i, j) => /^S_(room|engroom)$/.test(sym(i, j) || '');
  if (sym(0, -1) && !WALL.test(sym(0, -1))) return out;      // cut low, so as not to hide the floor behind it: leave it bare
  if (CORNER.test(me.sym)) { if (theme.corner) add(theme.corner, { y: 0.68, turn: Math.floor(h(23) * 4) * Math.PI / 2 }); return out; }
  const front = open(0, 1) ? [0, 1, 0] : open(1, 0) && !open(-1, 0) ? [1, 0, Math.PI / 2] : open(-1, 0) && !open(1, 0) ? [-1, 0, -Math.PI / 2] : null; if (!front) return out;
  const [i, j, turn] = front, every = j ? x : y;
  if (theme.hang.length && every % 3 === theme.n % 3) {
    let model = theme.hang[Math.floor(hash(x, y, theme.seed + 24) * theme.hang.length)]; const fire = /torch|lantern/.test(model);
    // Fire burns only where the hero sees a lit floor. A dark room must not look lit.
    if (fire && !lit(i, j)) model += '-out';
    add(model, { x: x + i * 0.49, z: y + j * 0.49, turn, color: /banner|crest/.test(model) ? theme.accent : null, light: fire && lit(i, j) ? 1 : 0 });
  } else if (theme.top.length && h(25) < 0.2) add(theme.top[Math.floor(h(26) * theme.top.length)], { y: 0.68, turn: h(27) * 6.28, color: null });
  return out;
}
