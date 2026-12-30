// What each part of the dungeon looks like, and where its decor goes. No three.js here, so it can be tested alone.
//
// Decor is only ever for show. Its rules, which test/decor.test.js holds it to:
//   - It is worked out from what the player can already see (the squares shown, and the level's name), never from the engine.
//   - Nothing is ever put on a floor. A floor's pattern is part of the tile (markFor), so what lies on one is really there.
//   - None of it looks like something NetHack has for real, such as candles, boxes or books.
//   - Rock the hero has looked at and a passage hidden in it look alike: NetHack shows both as S_stone, and so do we.
//   - Nothing stands beside a hallway: the clay it is dug into is its side (dig.js).
export const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

// wall, floor: colours. walls, floors: how they are built (models/form/wall.js, floor.js). marks: patterns worked into the floor tiles.
// late: how far down it belongs, from 0 to 1: the first places are heavy and made of a few big pieces, the last ones intricate (models/form/rules.js).
// roof: what is overhead in first person, and whether beams hold it up; under an open sky there is none.
// hang: on the front of a wall. top: on top of a side wall. corner: on the corners of rooms. clouds: under the Planes, which hang in the air; everything else
// is dug into a slab of clay on a table (slab.js). slab: false where there is nothing solid at all.
const THEMES = {
  cellar: { late: 0, wall: 0x8f82b0, floor: 0xd6b48c, walls: 'loaf', roof: 'slab', beams: true, floors: 'flag', night: 0x1d1726, marks: ['combed', 'inlaid', 'thumbs', 'cracks'], hang: ['torch', 'banner', 'torch', 'torch', 'vines'], top: ['urn', 'mushrooms'], corner: 'knob', accents: [0xc8503c, 0x4a72c4, 0xe0a83a] },
  garden: { late: 0.2, wall: 0x86a06e, floor: 0xcdb98a, walls: 'field', roof: 'rock', floors: 'step', night: 0x121d18, marks: ['moss', 'swept', 'flower', 'marbled', 'moss'], hang: ['vines', 'torch', 'torch', 'lantern'], top: ['mushrooms', 'cairn'], corner: 'toadstool', accents: [0xd8564a, 0xe88fb0, 0xe0a83a] },
  crypt: { late: 0.45, wall: 0x7486ac, floor: 0xb9ab9e, walls: 'arch', roof: 'slab', floors: 'slab', night: 0x131826, marks: ['cracks', 'cord', 'inlaid', 'chatter', 'corners'], hang: ['torch', 'crest', 'banner', 'torch'], top: ['urn', 'finial'], corner: 'finial', accents: [0x5a78c8, 0x8a5ab0, 0xb8bccb] },
  warren: { late: 0.6, wall: 0xb67c80, floor: 0xd2ab90, walls: 'coil', roof: 'coil', floors: 'bands', night: 0x24141c, marks: ['coils', 'ripple', 'swept', 'flower', 'thumbs'], hang: ['torch', 'lantern', 'torch', 'shelves'], top: ['whorl', 'mushrooms'], corner: 'whorl', accents: [0xe88fb0, 0xf0a860, 0xb158ad] },
  deep: { late: 0.8, wall: 0x5f969a, floor: 0xaeb0a6, walls: 'basalt', roof: 'rock', floors: 'shard', night: 0x0d1d24, marks: ['ripple', 'marbled', 'corners', 'chatter', 'moss'], hang: ['torch', 'drips', 'torch', 'lantern', 'drips'], top: ['crystals'], corner: 'shards', accents: [0x7fe0d8, 0x8fb4f0, 0xb8a0f0] },
  mines: { late: 0, wall: 0xa67c52, floor: 0xb99468, walls: 'dug', roof: 'rock', beams: true, floors: 'earth', night: 0x1a1410, marks: ['ripple', 'thumbs', 'coils', 'cracks'], hang: ['beam', 'lantern', 'beam'], top: ['mushrooms', 'crystals', 'stalagmite'], corner: 'stalagmite', accents: [0xf0a83c] },
  sokoban: { late: 0.25, wall: 0x5c94ba, floor: 0xcfcbb8, walls: 'block', roof: 'slab', floors: 'slab', night: 0x101c28, marks: ['checker'], hang: ['lantern', 'pennants'], top: ['ball'], corner: 'blocks', accents: [0xe0a83a, 0xc8503c, 0x5c9c4c] },
  ludios: { late: 0.7, wall: 0xd0a83e, floor: 0xd6b48c, walls: 'fort', roof: 'slab', beams: true, floors: 'brick', night: 0x1d1808, marks: ['inlaid', 'corners'], hang: ['banner', 'torch', 'crest'], top: ['ball'], corner: 'turret', accents: [0xa02c3c] },
  gehennom: { late: 1, wall: 0xb0523f, floor: 0x8d6a66, walls: 'rib', roof: 'rib', floors: 'plate', night: 0x260c0e, marks: ['embers', 'cracks'], hang: ['skull', 'torch', 'torch', 'chains'], top: ['spikes'], corner: 'horns', accents: [0x6a1c24] },
  quest: { late: 0.5, wall: 0x9a9a62, floor: 0xd0b486, walls: 'pier', roof: 'slab', beams: true, floors: 'flag', night: 0x171a10, marks: ['corners', 'cord', 'moss', 'combed'], hang: ['banner', 'torch', 'crest'], top: ['urn', 'mushrooms'], corner: 'pillar', accents: [0x4a72c4, 0xc8503c] },
  'Astral Plane': { late: 1, wall: 0xd9d2ee, floor: 0xe9e2f0, walls: 'flute', floors: 'slab', night: 0x4a4474, marks: ['corners'], hang: ['banner', 'crest'], top: ['urn'], corner: 'wings', clouds: 0x9a90d0, accents: [0xf3cd4b, 0xf4f0ff] },
  Fire: { late: 1, clouds: 0xd8906a, wall: 0xc0502c, floor: 0x9a5a48, walls: 'rib', floors: 'plate', night: 0x3b120a, marks: ['embers'], hang: ['torch'], top: ['spikes'], corner: 'tongues', accents: [0xf0702a] },
  Earth: { late: 0.9, clouds: 0xb8aa98, wall: 0x8c6a48, floor: 0xa98258, walls: 'dug', roof: 'rock', floors: 'earth', night: 0x17110c, marks: ['ripple', 'coils', 'cracks'], hang: ['shelves', 'drips'], top: ['stalagmite'], corner: 'stalagmite', accents: [0x8a6a3a] },
  Air: { late: 1, slab: false, wall: 0x8f82b0, floor: 0xd6b48c, walls: 'plain', floors: 'slab', night: 0x6d9ccb, marks: [], hang: [], top: [], clouds: 0xc8dcf4, accents: [0xffffff] },
  Water: { late: 1, slab: false, wall: 0x8f82b0, floor: 0xb9d8e6, walls: 'plain', floors: 'slab', night: 0x113a58, marks: [], hang: [], top: [], clouds: 0x1f6288, accents: [0xffffff] },
};
export const THEME_NAMES = Object.keys(THEMES);
// How what stands in a place is made there: the `form` of its doors, stairs and furniture (models/form/way.js).
export const builtOf = ({ walls, wall, floor }) => [walls, wall, floor].map((v, i) => (i ? v.toString(16).padStart(6, '0') : v)).join('/');

// `style` is the kind of wall NetHack drew: main, mines, gehennom, ludios or sokoban. `name` is the level as the status line has it.
export function themeFor(style, name = '') {
  const n = +(/\d+/.exec(name)?.[0] || 1), kind = THEMES[name] ? name : /^Home/.test(name) ? 'quest' : style !== 'main' && THEMES[style] ? style : n < 5 ? 'cellar' : n < 10 ? 'garden' : n < 15 ? 'crypt' : n < 20 ? 'warren' : 'deep', t = THEMES[kind];
  // Neighbouring levels of one theme still differ: another flag, another pattern.
  return { ...t, kind, n, seed: n * 13 + kind.length, accent: t.accents[n % t.accents.length], motif: t.marks[n % (t.marks.length || 1)] };
}

export const ROOF = 1.42;      // how high it is: just under the top of a wall two blocks high
const WALL = /^S_(?!lava).*(wall|corn)$/, CORNER = /^S_(tl|tr|bl|br)corn$/;
// How high the middle of the top of each kind of wall is, and how far its face is from the middle of the square. What is put there is pushed in a little.
export const CREST = { loaf: 0.75, dug: 0.75, field: 0.78, block: 0.71, arch: 0.75, pier: 0.77, fort: 0.83, coil: 0.74, basalt: 0.72, rib: 0.66, flute: 0.74, plain: 0.71 }, FACE = { loaf: 0.48, dug: 0.44, field: 0.45, block: 0.46, arch: 0.43, pier: 0.45, fort: 0.47, coil: 0.46, basalt: 0.48, rib: 0.47, flute: 0.43, plain: 0.48 };
// No pattern is strewn about. What a hand pressed in is laid out in rows, and what came of itself, like moss or cracks, spreads in patches.
const LATTICE = { inlaid: (x, y) => (x + 2 * y) % 5 === 0, corners: (x, y) => (2 * x + y) % 7 === 0 && y % 2 === 0, flower: (x, y) => (x + 3 * y) % 7 === 0, checker: (x, y) => (x + y) % 2 === 0, thumbs: (x, y) => x % 3 === 0 && y % 3 === 0, combed: (x, y) => (x + y) % 4 === 0 && (x - y + 80) % 4 === 0, cord: (x, y) => y % 4 === 0, chatter: (x, y) => (x + 2 * y) % 5 === 0, coils: (x, y) => x % 4 === 0 };
const patch = (x, y, s) => { const u = x / 2.6, v = y / 2.6, i = Math.floor(u), j = Math.floor(v), ease = (t) => t * t * (3 - 2 * t), p = ease(u - i), q = ease(v - j), at = (a, b) => hash(i + a, j + b, s); return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q; };
// The pattern in the floor tile at x, y, or null. It goes by the place alone: neither light nor anything that lies there changes it.
export const markFor = (x, y, { motif, seed }) => (motif && (LATTICE[motif] ? LATTICE[motif](x, y) : patch(x, y, seed + 21) > 0.66) ? motif : null);
// What is over one square when it is seen from inside, as decorFor has it. There is a roof over all that has been seen, and none over rock
// or where nobody has looked, which stay alike. The way up is open.
export function roofFor(x, y, at, theme) {
  const sym = at(x, y)?.sym; if (!theme.roof || !sym || sym === 'S_stone' || /up(stair|ladder)$/.test(sym)) return [];
  const wall = WALL.test(sym), dim = sym === 'S_darkroom' || sym === 'S_corr' ? 0.62 : 0.9, tone = [16, 8, 0].reduce((c, b) => c | (Math.round(((theme.wall >> b) & 255) * dim * (0.9 + 0.16 * hash(x, y, theme.seed + 31))) << b), 0);
  const out = [{ model: `roof-${theme.roof}`, x, y: ROOF + (hash(x, y, theme.seed + 32) - 0.5) * 0.03, z: y, turn: Math.floor(hash(x, y, theme.seed + 33) * 4) * Math.PI / 2, tall: 1, color: tone, light: 0 }];
  if (theme.beams && !wall && x % 3 === theme.n % 3) out.push({ model: 'roof-beam', x, y: ROOF, z: y, turn: 0, tall: 1, color: null, light: 0 }); return out;
}

// What decorates one square. `at(x, y)` is the square as the player sees it: { sym, thing } or null when it has not been seen.
// Each piece is { model, x, y, z, turn, tall, color, light }: y is up, and color is null for the model's own.
// `trim` is what kind of room this wall is known to belong to, if any (rooms.js). from: where it is looked at from, -1 for below it on the map, as is the rule, and 1 for above.
export function decorFor(x, y, at, theme, trim = null, from = -1) {
  const me = at(x, y), out = [], h = (s) => hash(x, y, theme.seed + s); if (!me) return out;
  const sym = (i, j) => { const c = at(x + i, y + j); return c && c.sym !== 'S_stone' ? c.sym : null; };
  const add = (model, o = {}) => out.push({ model, x, y: 0, z: y, turn: 0, tall: 1, color: null, light: 0, ...o });
  if (!WALL.test(me.sym) || me.thing) return out;
  const open = (i, j) => { const s = sym(i, j); return !!s && /room$|corr$/.test(s); }, lit = (i, j) => /^S_(room|engroom)$/.test(sym(i, j) || '');
  if (sym(0, from) && !WALL.test(sym(0, from))) return out;      // cut low, so as not to hide the floor behind it: leave it bare
  if (CORNER.test(me.sym)) { if (theme.corner) add(theme.corner, { y: CREST[theme.walls], turn: Math.floor(h(23) * 4) * Math.PI / 2 }); return out; }
  const front = open(0, -from) ? [0, -from, from < 0 ? 0 : Math.PI] : open(1, 0) && !open(-1, 0) ? [1, 0, Math.PI / 2] : open(-1, 0) && !open(1, 0) ? [-1, 0, -Math.PI / 2] : null; if (!front) return out;
  const face = FACE[theme.walls], [i, j, turn] = front, every = j ? x : y;
  if (trim) add(`trim-${trim}`, { x: x + i * face, z: y + j * face, turn });
  if (theme.hang.length && every % 3 === theme.n % 3) {
    let model = theme.hang[Math.floor(hash(x, y, theme.seed + 24) * theme.hang.length)]; const fire = /torch|lantern/.test(model); if (trim && !fire) return out;      // the trim hangs there already
    // Fire burns only where the hero sees a lit floor. A dark room must not look lit.
    if (fire && !lit(i, j)) model += '-out';
    add(model, { x: x + i * face, z: y + j * face, turn, color: /banner|crest/.test(model) ? theme.accent : null, light: fire && lit(i, j) ? 1 : 0 });
  } else if (theme.top.length && h(25) < 0.2) add(theme.top[Math.floor(h(26) * theme.top.length)], { y: CREST[theme.walls], turn: h(27) * 6.28, color: null });
  return out;
}
