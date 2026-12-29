// What each part of the dungeon looks like, and where its decor goes. No three.js here, so it can be tested alone.
//
// Decor is only ever for show. Its rules, which test/decor.test.js holds it to:
//   - It is worked out from what the player can already see (the squares shown, and the level's name), never from the engine.
//   - Nothing is ever put on a floor. A floor's pattern is part of the tile (markFor), so what lies on one is really there.
//   - None of it looks like something NetHack has for real, such as candles, boxes or books.
//   - Rock the hero has looked at and a passage hidden in it look alike: NetHack shows both as S_stone, and so do we.
//   - Hallways have a side only where that rock has been seen. Where nobody has looked yet there may be a way on, so nothing stands there.
export const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

// wall, floor, corr: colours. walls, floors: the shape of the blocks. edge: what hallways run between. marks: patterns worked into the floor tiles.
// roof: what is overhead in first person, and whether beams hold it up; under an open sky there is none.
// tool: what the walls were worked with (worked.js). below: what lives on the land far below (belowFor).
// hang: on the front of a wall. top: on top of a side wall. corner: on the corners of rooms. bed: what lies far below it all.
const THEMES = {
  cellar: { tool: 'thumb', below: ['hamlet', 'hamlet', 'well'], wall: 0x8f82b0, floor: 0xd6b48c, walls: 'brick', roof: 'slab', beams: true, floors: 'flag', edge: 'wall', night: 0x1d1726, marks: ['combed', 'inlaid', 'thumbs', 'cracks'], hang: ['torch', 'banner', 'torch', 'torch', 'vines'], top: ['urn', 'mushrooms'], corner: 'pillar', bed: 'mound', bedColor: 0x4a3f63, accents: [0xc8503c, 0x4a72c4, 0xe0a83a] },
  garden: { tool: 'brush', below: ['pond', 'snail', 'pond', 'hamlet'], wall: 0x86a06e, floor: 0xcdb98a, walls: 'rock', roof: 'rock', floors: 'flag', edge: 'water', night: 0x121d18, marks: ['moss', 'swept', 'flower', 'marbled', 'moss'], hang: ['vines', 'torch', 'torch', 'lantern'], top: ['mushrooms', 'mushrooms'], corner: 'toadstool', bed: 'mound', bedColor: 0x35543c, accents: [0xd8564a, 0xe88fb0, 0xe0a83a] },
  crypt: { tool: 'comb', below: ['ruins', 'ruins', 'burrow'], wall: 0x7486ac, floor: 0xb9ab9e, walls: 'brick', roof: 'slab', floors: 'slab', edge: 'wall', night: 0x131826, marks: ['cracks', 'cord', 'inlaid', 'chatter', 'corners'], hang: ['torch', 'crest', 'banner', 'torch'], top: ['urn', 'crystals'], corner: 'pillar', bed: 'spires', bedColor: 0x37446b, accents: [0x5a78c8, 0x8a5ab0, 0xb8bccb] },
  warren: { tool: 'thumb', below: ['burrow', 'burrow', 'snail'], wall: 0xb67c80, floor: 0xd2ab90, walls: 'rock', roof: 'rock', floors: 'earth', edge: 'wall', night: 0x24141c, marks: ['coils', 'ripple', 'swept', 'flower', 'thumbs'], hang: ['torch', 'lantern', 'torch', 'vines'], top: ['crystals', 'mushrooms'], corner: 'stalagmite', bed: 'mound', bedColor: 0x643848, accents: [0xe88fb0, 0xf0a860, 0xb158ad] },
  deep: { tool: 'brush', below: ['giant', 'snail', 'burrow'], wall: 0x5f969a, floor: 0xaeb0a6, walls: 'rock', roof: 'rock', floors: 'slab', edge: 'water', night: 0x0d1d24, marks: ['ripple', 'marbled', 'corners', 'chatter', 'moss'], hang: ['torch', 'crest', 'torch', 'lantern'], top: ['crystals', 'crystals'], corner: 'stalagmite', bed: 'spires', bedColor: 0x245560, accents: [0x7fe0d8, 0x8fb4f0, 0xb8a0f0] },
  mines: { tool: 'pick', below: ['digs', 'digs', 'burrow'], wall: 0xa67c52, floor: 0xb99468, walls: 'rock', roof: 'rock', beams: true, floors: 'earth', edge: 'wall', night: 0x1a1410, marks: ['ripple', 'thumbs', 'coils', 'cracks'], hang: ['beam', 'lantern', 'beam'], top: ['mushrooms', 'crystals', 'stalagmite'], corner: 'stalagmite', bed: 'mound', bedColor: 0x553c26, accents: [0xf0a83c] },
  sokoban: { tool: 'wire', below: ['castle', 'castle', 'hamlet'], wall: 0x5c94ba, floor: 0xcfcbb8, walls: 'block', roof: 'slab', floors: 'slab', edge: 'wall', night: 0x101c28, marks: ['checker'], hang: ['lantern', 'banner'], top: ['ball'], corner: 'blocks', bed: 'cubes', bedColor: 0x2c4d68, accents: [0xe0a83a, 0xc8503c, 0x5c9c4c] },
  ludios: { tool: 'comb', below: ['castle', 'hamlet'], wall: 0xd0a83e, floor: 0xd6b48c, walls: 'brick', roof: 'slab', beams: true, floors: 'flag', edge: 'wall', night: 0x1d1808, marks: ['inlaid', 'corners'], hang: ['banner', 'torch', 'crest'], top: ['urn'], corner: 'pillar', bed: 'cubes', bedColor: 0x5e4a1c, accents: [0xa02c3c] },
  gehennom: { tool: 'claw', below: ['vent', 'giant', 'burrow'], wall: 0xb0523f, floor: 0x8d6a66, walls: 'spike', roof: 'rock', floors: 'earth', edge: 'wall', night: 0x260c0e, marks: ['embers', 'cracks'], hang: ['skull', 'torch', 'torch', 'chains'], top: ['spikes'], corner: 'horns', bed: 'spires', bedColor: 0x7a2a1c, accents: [0x6a1c24] },
  quest: { tool: 'comb', below: ['camp', 'camp', 'hamlet'], wall: 0x9a9a62, floor: 0xd0b486, walls: 'brick', roof: 'slab', beams: true, floors: 'flag', edge: 'wall', night: 0x171a10, marks: ['corners', 'cord', 'moss', 'combed'], hang: ['banner', 'torch', 'crest'], top: ['urn', 'mushrooms'], corner: 'pillar', bed: 'mound', bedColor: 0x4a5230, accents: [0x4a72c4, 0xc8503c] },
  'Astral Plane': { tool: 'wire', below: ['ruins', 'castle'], wall: 0xd9d2ee, floor: 0xe9e2f0, walls: 'brick', floors: 'slab', edge: 'wall', night: 0x4a4474, marks: ['corners'], hang: ['banner', 'crest'], top: ['urn'], corner: 'pillar', bed: 'puffs', bedColor: 0x9a90d0, accents: [0xf3cd4b, 0xf4f0ff] },
  Fire: { tool: 'claw', below: ['vent', 'vent', 'burrow'], wall: 0xc0502c, floor: 0x9a5a48, walls: 'spike', floors: 'earth', edge: 'wall', night: 0x3b120a, marks: ['embers'], hang: ['torch'], top: ['spikes'], corner: 'stalagmite', bed: 'spires', bedColor: 0xa03a18, accents: [0xf0702a] },
  Earth: { tool: 'pick', below: ['burrow', 'digs'], wall: 0x8c6a48, floor: 0xa98258, walls: 'rock', roof: 'rock', floors: 'earth', edge: 'wall', night: 0x17110c, marks: ['ripple', 'coils', 'cracks'], hang: ['vines'], top: ['stalagmite'], corner: 'stalagmite', bed: 'mound', bedColor: 0x4a3623, accents: [0x8a6a3a] },
  Air: { tool: 'none', below: ['castle', 'hamlet'], wall: 0x8f82b0, floor: 0xd6b48c, walls: 'slab', floors: 'slab', edge: 'wall', night: 0x6d9ccb, marks: [], hang: [], top: [], bed: 'puffs', bedColor: 0xc8dcf4, accents: [0xffffff] },
  Water: { tool: 'none', below: ['snail', 'burrow'], wall: 0x8f82b0, floor: 0xb9d8e6, walls: 'slab', floors: 'slab', edge: 'wall', night: 0x113a58, marks: [], hang: [], top: [], bed: 'puffs', bedColor: 0x1f6288, accents: [0xffffff] },
};
export const THEME_NAMES = Object.keys(THEMES);

// `style` is the kind of wall NetHack drew: main, mines, gehennom, ludios or sokoban. `name` is the level as the status line has it.
export function themeFor(style, name = '') {
  const n = +(/\d+/.exec(name)?.[0] || 1), kind = THEMES[name] ? name : /^Home/.test(name) ? 'quest' : style !== 'main' && THEMES[style] ? style : n < 5 ? 'cellar' : n < 10 ? 'garden' : n < 15 ? 'crypt' : n < 20 ? 'warren' : 'deep', t = THEMES[kind];
  // Neighbouring levels of one theme still differ: another flag, another pattern, and now and then water where there were walls.
  return { ...t, kind, n, seed: n * 13 + kind.length, accent: t.accents[n % t.accents.length], motif: t.marks[n % (t.marks.length || 1)], edge: n % 3 === 2 ? (t.edge === 'wall' && /cellar|crypt|warren|quest/.test(kind) ? 'water' : t.edge) : t.edge };
}

export const ROOF = 1.42;      // how high it is: just under the top of a wall two blocks high
const HALL = /^S_(lit|engr)?corr$/, WALL = /^S_(?!lava).*(wall|corn)$/, CORNER = /^S_(tl|tr|bl|br)corn$/, WALK = /room$|corr$|door$|stair$|ladder$|bridge$/;
const LATTICE = { inlaid: (x, y) => (x + 2 * y) % 5 === 0, corners: (x, y) => (2 * x + y) % 7 === 0 && y % 2 === 0, flower: (x, y) => (x + 3 * y) % 7 === 0, checker: (x, y) => (x + y) % 2 === 0 };
// The pattern in the floor tile at x, y, or null. It goes by the place alone: neither light nor anything that lies there changes it.
export const markFor = (x, y, { motif, seed }) => (motif && (LATTICE[motif] ? LATTICE[motif](x, y) : hash(x, y, seed + 21) < 0.17) ? motif : null);
// What is over one square when it is seen from inside, as decorFor has it. There is a roof over all that has been seen, and none over rock
// or where nobody has looked, which stay alike. The way up is open.
export function roofFor(x, y, at, theme) {
  const sym = at(x, y)?.sym; if (!theme.roof || !sym || sym === 'S_stone' || /up(stair|ladder)$/.test(sym)) return [];
  const wall = WALL.test(sym), dim = sym === 'S_darkroom' || sym === 'S_corr' ? 0.62 : 0.9, tone = [16, 8, 0].reduce((c, b) => c | (Math.round(((theme.wall >> b) & 255) * dim * (0.9 + 0.16 * hash(x, y, theme.seed + 31))) << b), 0);
  const out = [{ model: `roof-${theme.roof}`, x, y: ROOF + (hash(x, y, theme.seed + 32) - 0.5) * 0.03, z: y, turn: Math.floor(hash(x, y, theme.seed + 33) * 4) * Math.PI / 2, tall: 1, color: tone, light: 0 }];
  if (theme.beams && !wall && x % 3 === theme.n % 3) out.push({ model: 'roof-beam', x, y: ROOF, z: y, turn: 0, tall: 1, color: null, light: 0 }); return out;
}
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// What decorates one square. `at(x, y)` is the square as the player sees it: { sym, thing } or null when it has not been seen.
// Each piece is { model, x, y, z, turn, tall, color, light }: y is up, and color is null for the model's own.
// `trim` is what kind of room this wall is known to belong to, if any (rooms.js).
export function decorFor(x, y, at, theme, trim = null) {
  const me = at(x, y), out = [], h = (s) => hash(x, y, theme.seed + s); if (!me) return out;
  const sym = (i, j) => { const c = at(x + i, y + j); return c && c.sym !== 'S_stone' ? c.sym : null; };
  const add = (model, o = {}) => out.push({ model, x, y: 0, z: y, turn: 0, tall: 1, color: null, light: 0, ...o });
  if (HALL.test(me.sym)) {
    const rock = (i, j) => at(x + i, y + j)?.sym === 'S_stone', kind = theme.edge === 'water' ? 'gutter' : 'kerb';
    const put = (part, i, j, turn) => add(kind + part, { x: x + i, z: y + j, turn: -turn * Math.PI / 2, color: theme.wall });
    SIDES.forEach(([i, j], side) => {
      if (!rock(i, j)) return;
      // Each side is two halves, and what comes next along it says how each one ends. A bend is one piece for the halves on
      // both sides of it, so only the half along the top or bottom of a square puts one up.
      for (const half of [-1, 1]) {
        const [a, b] = SIDES[(side + half + 4) % 4], next = sym(a, b) || '', across = sym(a + i, b + j) || '', walk = WALK.test(across);
        if (HALL.test(across)) { if (j) put('-in', i, j, side + (half < 0 ? 2 : 1)); }                          // round the corner of the rock
        else if (rock(a, b) && !walk) { if (j) put('-out', 0, 0, side + (half < 0 ? 3 : 0)); }                  // round the corner of this square
        else if (!walk && (across || (rock(a + i, b + j) && WALK.test(next)))) put('', i * 0.62 + a * 0.25, j * 0.62 + b * 0.25, side);      // straight on, or up against a wall
        else put('-end', i * 0.62, j * 0.62, side + (half < 0 ? 2 : 0));                                        // nobody knows yet what is there
      }
      if (j === -1 && h(20) < 0.2 && !WALK.test(sym(-1, -1) || '') && !WALK.test(sym(1, -1) || '')) add('stake', { z: y - 0.52, light: 0.7 });
    });
    return out;
  }
  if (!WALL.test(me.sym) || me.thing) return out;
  const open = (i, j) => { const s = sym(i, j); return !!s && /room$|corr$/.test(s); }, lit = (i, j) => /^S_(room|engroom)$/.test(sym(i, j) || '');
  if (sym(0, -1) && !WALL.test(sym(0, -1))) return out;      // cut low, so as not to hide the floor behind it: leave it bare
  if (CORNER.test(me.sym)) { if (theme.corner) add(theme.corner, { y: 0.68, turn: Math.floor(h(23) * 4) * Math.PI / 2 }); return out; }
  const front = open(0, 1) ? [0, 1, 0] : open(1, 0) && !open(-1, 0) ? [1, 0, Math.PI / 2] : open(-1, 0) && !open(1, 0) ? [-1, 0, -Math.PI / 2] : null; if (!front) return out;
  const [i, j, turn] = front, every = j ? x : y;
  if (trim) add(`trim-${trim}`, { x: x + i * 0.49, z: y + j * 0.49, turn });
  if (theme.hang.length && every % 3 === theme.n % 3) {
    let model = theme.hang[Math.floor(hash(x, y, theme.seed + 24) * theme.hang.length)]; const fire = /torch|lantern/.test(model); if (trim && !fire) return out;      // the trim hangs there already
    // Fire burns only where the hero sees a lit floor. A dark room must not look lit.
    if (fire && !lit(i, j)) model += '-out';
    add(model, { x: x + i * 0.49, z: y + j * 0.49, turn, color: /banner|crest/.test(model) ? theme.accent : null, light: fire && lit(i, j) ? 1 : 0 });
  } else if (theme.top.length && h(25) < 0.2) add(theme.top[Math.floor(h(26) * theme.top.length)], { y: 0.68, turn: h(27) * 6.28, color: null });
  return out;
}

// What lives far below, on the hills under the dungeon. One place of that land, in steps of its own (terrain.js): { model, turn, size, tool }, or
// null for a bare hill. It goes by the place alone, so it is the same whatever has been found above it, and says nothing about it.
// Past the edges of the map the workshop shows: the tools of whoever makes all this. No room is ever there.
export const LAND = 2.1, TOOLBOX = ['loop-tool', 'water-bowl', 'clay-lump', 'rolling-pin', 'rib'];
export function belowFor(i, j, theme, cols, rows) {
  const h = (s) => hash(i, j, theme.seed + s), x = i * LAND, z = j * LAND, out = Math.max(-x, x - cols, -z, z - rows);
  if (out > 2.4) return (i + 2 * j) % 7 === 0 && h(41) < 0.75 ? { model: TOOLBOX[Math.floor(h(42) * TOOLBOX.length)], turn: h(43) * 6.28, size: 1, tool: true } : null;
  return theme.below?.length && (i + 3 * j) % 2 === 0 && h(41) < 0.27 ? { model: theme.below[Math.floor(h(42) * theme.below.length)], turn: (h(43) - 0.5) * 1.1, size: 0.9 + 0.25 * h(44), tool: false } : null;
}
