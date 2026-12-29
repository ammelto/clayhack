// How the finished dungeon stands as one piece of clay: which floor goes where, what holds it up, and where the stairs run. It is worked out once from the maps, as
// plain numbers, so that a worker can cut the clay from it (storey.js) and a test can ask whether it would stand (test/sculpture.test.js). No three.js here.
//
//   Layout { parts, storeys, turrets, bridges, joins, land, top, step, most }
//   Part   { n, x, z, turn, row, col, storeys, name, main, y0, y1, on, sky, room, lawn, walk }   a section: floors that lie one on the other. n: its place in the way through the dungeon.
//          x, z, turn: where its middle is, and which way it looks. row, col: which terrace it is on, from the front, and how far from the middle of it. room: it stands on the treasure room.
//          on: how high what it stands on is. lawn: the meadow with the way in is on it. walk: a way leads over its roof
//   Turret { x, z, turn, y0, y1, doors }   at the end of a section, or between two. doors: [{ side, y }] the ways into it: -1 left, 1 right, 0 behind. Its stairs wind from the lowest to the highest
//   Bridge { x, z, turn, long, y0, y1 }    from a turret on one terrace to one on the terrace in front of it
//   Land   { rows, base, side, front, back, spots }   the hill it all stands on (land.js)
//   Join   { from, to, kind, up }                  a way from a floor of one section to one of another
//   Storey { id, level, floors, raw, part, x, y0, y1, F, i, out, squares, near, soft, posts, way, stairs, theme, inside, outside }
//      F: how high its floor is, y0 to y1 the room it takes up. raw: clay nobody dug, for floors the hero fell past. out: how far it stands out past the topmost floor
//      near: for each square, how far the nearest thing is that was dug. soft: for each column of squares, the row where the rock behind begins
//
// The rules it keeps, because a real one would be fired:
//   - No section is more than EIGHT floors high: it is a wall, and a higher one would sag in the kiln. A deeper dungeon is more sections.
//   - They stand on the terraces of one hill, in gentle curves, with a round turret at every joint. Both keep a wall from falling over.
//   - The way in is on top of the hill. From there the dungeon winds down to the front, where its deepest part stands in the middle, on the treasure room, with nothing in front of it.
//   - Every floor lies on the rock at its back, on the sides, and on five posts, which stand on the posts below them as nearly as the rooms let them.
//   - A flight of stairs is one square wide, goes along the rock and is solid down to the floor, or winds round a pillar in a turret. Nothing hangs in the air.
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { themeFor } from '../themes.js';
import { BASE, RADIUS, RISE, TERRACE } from './land.js';
import { cl } from './relief.js';
import { SHELLS } from './shells.js';
import { STYLES, shellOf, styleOf } from './styles.js';

export const SQUARE = 0.1, HIGH = 1.5, BAND = 0.5, HALF = 4.17, BACK = -1.18, FRONT = 1.26, UNDER = -0.095, CLOUD = 1.15, REACH = 0.74, EIGHT = 8, GAP = 1.9, SPAN = 2 * (HALF + REACH) + GAP;      // the slab is HALF to each side, from BACK to FRONT (tablet.js); REACH: how thick the sides are; GAP: from one section to the next, where the turret is
const TAPER = 0.045, MOST = 0.35, WANT = [-3.1, -1.55, 0, 1.55, 3.1], RIM = 1.17;
export const px = (c) => (c - (COLS - 1) / 2) * SQUARE, pz = (r) => (r - (ROWS - 1) / 2) * SQUARE;
export const cellOf = (x, z) => cl(Math.round(z / SQUARE + (ROWS - 1) / 2), 0, ROWS - 1) * COLS + cl(Math.round(x / SQUARE + (COLS - 1) / 2), 0, COLS - 1);
const NONE = KINDS.indexOf('none'), WALL = KINDS.indexOf('wall');
export const dug = (s, x, z) => { const k = s.squares[cellOf(x, z)]; return k !== NONE && k !== WALL; };
const every = (squares, kind) => { const k = KINDS.indexOf(kind), out = []; squares.forEach((q, i) => { if (q === k) out.push([i % COLS, Math.floor(i / COLS)]); }); return out; };

// The rock stands right behind the rearmost thing dug in each column, or far forward where nothing was.
function survey(squares) {
  const raw = [], near = new Float32Array(COLS * ROWS).fill(5);
  for (let x = 0; x < COLS; x++) { let m = ROWS * 0.62; for (let y = 0; y < ROWS; y++) if (squares[y * COLS + x]) { m = y; break; } raw.push(Math.min(m, ROWS * 0.62)); }
  const wide = raw.map((_, x) => { let m = 99; for (let d = -2; d <= 2; d++) if (raw[x + d] !== undefined) m = Math.min(m, raw[x + d]); return m; });
  const soft = Float32Array.from(wide, (v, x) => { let s = 0, w = 0; for (let d = -5; d <= 5; d++) { const g = Math.exp((-d * d) / 9); s += wide[cl(x + d, 0, COLS - 1)] * g; w += g; } return Math.min(v, s / w); });
  squares.forEach((q, i) => { if (!q) return; const x = i % COLS, y = (i - x) / COLS; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= COLS || v >= ROWS) continue; const n = v * COLS + u, d = Math.hypot(a, b); if (d < near[n]) near[n] = d; } });
  return { near, soft };
}
// Where the rock is at x: hug, as far forward as it may come; wall, how far this way of building brings it; run, where stairs go along it.
export function rockOf(s) {
  const S = STYLES[s.theme.kind][s.inside], kind = S.base || 'new', back = { living: 1, works: 0.4, halls: 0.45 }[kind] ?? Math.min(0.5, S.z ?? 0.45), step = { living: 0.1, halls: 0.2, works: 0.31 }[kind] ?? 0.22;
  const hug = (x) => { const c = cl(x / SQUARE + (COLS - 1) / 2, 0, COLS - 1), a = Math.floor(c), b = Math.min(COLS - 1, a + 1), f = c - a; return Math.max(BACK, pz(s.soft[a] * (1 - f) + s.soft[b] * f - 2.3)); }, wall = (x) => BACK + 0.02 + (hug(x) - BACK) * back;
  return { S, kind, hug, wall, run: (x) => Math.min(wall(x) + step, hug(x) + 0.1) };
}

// The five places where posts go down through a tower: raw clay, on as many floors as can be, so that the load goes straight down.
function spots(real) {
  return WANT.map((want) => { let best = null; for (let y = 9; y < ROWS - 1; y++) for (let x = 2; x < COLS - 2; x++) { const far = Math.abs(px(x) - want); if (far > 0.62) continue; const score = real.filter((s) => s.near[y * COLS + x] >= 1.4).length + y * 0.035 - far * 0.5; if (!best || score > best.score) best = { x, y, score }; } return best; });
}
// One that would stand in a room moves over a little, but never far. Where the rooms leave no place at all, it stands on the rim of the slab, in front of them.
function postOf(s, q) {
  let best = null; for (let b = -9; b <= 9; b++) for (let a = -7; a <= 7; a++) { const x = q.x + a, y = q.y + b; if (x < 2 || y < 5 || x > COLS - 3 || y > ROWS - 2) continue; const wide = s.near[y * COLS + x]; if (wide < 1.9) continue; const d = Math.hypot(a, b) + (wide < 2.4 ? 2 : 0); if (!best || d < best.d) best = { x: px(x), z: pz(y), d, free: (wide - 0.72) * SQUARE }; }
  return best || { x: px(q.x), z: RIM, d: 0, free: 0.06, rim: true };
}
// From the way down of one floor to the way up of the next. Where nobody found that one, to the nearest floor below.
function stairsOf(above, s) {
  const dn = every(above.squares, 'down'); if (!dn.length) return null; const far = (p) => (a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]);
  const to = every(s.squares, 'up')[0] || every(s.squares, 'floor').sort(far(dn[0]))[0]; if (!to) return null; const from = dn.sort((a, b) => Math.abs(a[0] - to[0]) - Math.abs(b[0] - to[0]))[0]; return { from, to };
}

// Floors one on the other, as sections that are not too high: as many as it takes, and about as high as one another.
function sections(floors, seen) {
  const bands = []; for (const f of floors) { const last = bands.at(-1); if (seen(f)) bands.push({ floors: [f], high: HIGH }); else if (last?.raw) last.floors.push(f); else bands.push({ floors: [f], high: BAND, raw: true }); }
  const all = bands.reduce((a, b) => a + b.high, 0), many = Math.ceil(all / (EIGHT * HIGH) - 1e-6), out = []; let left = all; for (let k = many; k > 0; k--) { const list = []; let high = 0; while (bands.length && (!list.length || k === 1 || (high + bands[0].high <= EIGHT * HIGH + 1e-6 && high + bands[0].high / 2 <= left / k))) { const b = bands.shift(); list.push(b); high += b.high; } left -= high; if (list.length) out.push(list); }
  return out;
}
// `whole` is what game/whole.js gives, `atlas` has the maps, and `game` is the game's own number. room: { high, front, base } the size of the treasure room, if there is one.
export function layoutOf(whole, atlas, game = atlas.seed, room = null) {
  const mapped = (f) => { const l = f.level !== null && f.level !== undefined && atlas.get(f.level); return l && l.squares.some(Boolean) ? l : null; }, named = new Map(); for (const f of [...whole.floors].sort((a, b) => a.row - b.row)) { if (!named.has(f.dungeon)) named.set(f.dungeon, []); named.get(f.dungeon).push(f); }
  // The way through the dungeon. A branch comes beside the section it leaves from: before it at the beginning, after it at the end, or else between it and the next.
  const main = [], wings = [], part = (name, bands, more) => ({ name, bands, ...more }); for (const [name, floors] of named) { const own = !floors[0].col, list = sections(floors, mapped).map((bands) => part(name, bands, { main: own })); if (own) main.push(...list); else { const j = whole.joins.find((q) => whole.floors[q.to].dungeon === name), from = j && whole.floors[j.from]; wings.push({ list, from, want: Math.sign(floors[0].col) }); } }
  const row = [...main], has = (p, f) => p.bands.some((b) => b.floors.includes(f)), ends = { left: 0, right: 0 };
  for (const w of wings) {
    const at = main.findIndex((p) => w.from && has(p, w.from)), left = () => { row.unshift(...[...w.list].reverse()); ends.left++; }, right = () => { row.push(...w.list); ends.right++; };
    if (at < 0) right(); else if (main.length === 1) (ends.left === ends.right ? w.want < 0 : ends.left < ends.right) ? left() : right(); else if (!at && !ends.left) left(); else if (at === main.length - 1) right(); else row.splice(row.indexOf(main[at + 1]), 0, ...w.list);
  }
  // Where each stands. The deepest is in the middle of the front, what comes after it is to its right, and what comes before it goes to the left, and then up the hill, there and back again on each terrace.
  const home = Math.max(0, row.indexOf(main.at(-1))), side = row.length > 9 ? 2 : 1, spot = row.map((_, n) => { if (n >= home) return [0, n - home]; const k = home - n; if (k <= side) return [0, -k]; const q = k - side - 1, wide = 2 * side + 1, r = Math.floor(q / wide), c = (q % wide) - side; return [r + 1, r % 2 ? -c : c]; });
  if (whole.sky.length) { row.push(part('sky', whole.sky.map((f) => ({ floors: [f], high: HIGH })), { sky: true })); spot.push([Math.max(0, ...spot.map((s) => s[0])) + 1, 0]); }      // the Planes are the highest of all, by themselves
  const placed = (r, c, ahead = 0) => { const R = RADIUS + TERRACE * r, bend = 2 * Math.atan(SPAN / 2 / R), a = c * bend, far = (c % 1 ? R / Math.cos(bend / 2) : R) - ahead; return { x: far * Math.sin(a), z: RADIUS - far * Math.cos(a), turn: -a }; };
  const parts = [], storeys = [], byFloor = new Map(), longest = Math.max(1, ...row.map((p) => p.bands.length)), step = Math.min(TAPER, MOST / longest);
  row.forEach(({ name, bands, main: own = false, sky = false }, n) => {
    const [r, c] = spot[n], under = !!room && n === home, p = { n, row: r, col: c, ...placed(r, c), name, main: own, sky, room: under, storeys: [], on: r * RISE + (under ? room.high : 0) }; p.y0 = p.on + (sky ? CLOUD : 0); let y = p.y0 + bands.reduce((a, b) => a + b.high, 0), last = null; p.y1 = y;
    for (const b of bands) {
      const f = b.floors[0], l = mapped(f), i = p.storeys.length, theme = l && themeFor(l.style, l.name), s = { id: storeys.length, level: l ? f.level : null, floors: b.floors, raw: !l, part: p, y1: y, y0: y - b.high, F: y - b.high, i, out: sky ? 0 : step * i, theme, squares: l?.squares || null, items: l?.items || null }; y -= b.high;
      if (l) { Object.assign(s, survey(l.squares), { inside: styleOf(theme, game), outside: shellOf(theme, game) }); if (last && !last.raw && last.theme.kind === theme.kind && last.outside === s.outside) s.outside = (s.outside + 1) % SHELLS[theme.kind].length; }      // two floors never have the same outside one over the other
      p.storeys.push(s); storeys.push(s); for (const g of b.floors) byFloor.set(g, s); last = s;
    }
    const real = p.storeys.filter((s) => !s.raw), at5 = real.length ? spots(real) : []; for (const s of real) { s.posts = at5.map((q) => postOf(s, q)); const over = p.storeys[s.i - 1]; s.stairs = over && !over.raw && !sky ? stairsOf(over, s) : null; s.way = s.stairs && [Math.min(px(s.stairs.from[0]), px(s.stairs.to[0])) - 0.16, Math.max(px(s.stairs.from[0]), px(s.stairs.to[0])) + 0.16]; }
    parts.push(p);
  });
  const first = parts.find((p) => p.main); if (first) first.lawn = true;
  // Between one section and the next there is a turret, or where they are on two terraces, a turret beside each, and a bridge.
  const turrets = [], bridges = [], ways = parts.filter((p) => !p.sky).slice(1).map((b) => {
    const a = parts[b.n - 1], tower = (r, c) => { const t = { ...placed(r, c), row: r, y0: r * RISE, doors: [] }; turrets.push(t); return t; }; if (a.row === b.row) { const t = tower(a.row, (a.col + b.col) / 2), s = Math.sign(b.col - a.col); t.by = [a, b]; return { a, b, sides: [s, -s], t: [t] }; }
    const s = Math.sign(a.col), t = [tower(a.row, a.col + s / 2), tower(b.row, b.col + s / 2)], dx = t[1].x - t[0].x, dz = t[1].z - t[0].z; t[0].by = [a]; t[1].by = [b]; const bridge = { x: (t[0].x + t[1].x) / 2, z: (t[0].z + t[1].z) / 2, turn: Math.atan2(-dz, dx), long: Math.hypot(dx, dz), y0: b.row * RISE, y1: a.row * RISE, of: a }; bridges.push(bridge); return { a, b, sides: [s, s], t, bridge };
  });
  // Where a dungeon goes on in the next section, and where a branch leaves it. The way goes through the turrets, and over the roof of whatever stands between.
  const next = []; for (const name of named.keys()) { const own = parts.filter((p) => p.name === name).sort((a, b) => a.storeys[0].floors[0].row - b.storeys[0].floors[0].row); for (let k = 1; k < own.length; k++) next.push({ from: own[k - 1].storeys.at(-1), to: own[k].storeys[0], kind: 'stairs', up: false }); }
  const mains = parts.filter((p) => p.main); for (let k = 1; k < mains.length; k++) if (mains[k].name !== mains[k - 1].name) next.push({ from: mains[k - 1].storeys.at(-1), to: mains[k].storeys[0], kind: 'stairs', up: false });
  const joins = [...next, ...whole.joins.map((j) => ({ from: byFloor.get(whole.floors[j.from]), to: byFloor.get(whole.floors[j.to]), kind: j.kind, up: j.up }))].filter((j) => j.from && j.to && j.from.part !== j.to.part);
  for (const j of joins) {
    const a = j.from.part.n, b = j.to.part.n, on = Math.sign(b - a), kind = (up) => (j.kind === 'portal' ? 'portal' : up ? 'up' : 'down'); let y = j.from.F;
    for (let k = a; k !== b; k += on) {
      const w = ways[on > 0 ? k : k - 1], flip = on < 0, [s0, s1] = flip ? [w.sides[1], w.sides[0]] : w.sides, t = flip ? [...w.t].reverse() : w.t, to = parts[k + on], end = k + on === b ? j.to.F : to.y1 + 0.05; if (k === a) (j.from.doors ||= []).push({ side: s0, kind: kind(j.up) }); if (k + on === b) (j.to.doors ||= []).push({ side: s1, kind: kind(!j.up) }); if (j.kind === 'portal') continue; if (k + on !== b) to.walk = true;
      if (!w.bridge) t[0].doors.push({ side: -s0, y }, { side: s0, y: end }); else { const level = w.bridge.y1, gate = (q) => (q === w.t[0] ? 2 : 0); t[0].doors.push({ side: -s0, y }, { side: gate(t[0]), y: level }); t[1].doors.push({ side: gate(t[1]), y: level }, { side: -s1, y: end }); w.bridge.used = true; } y = end;
    }
  }
  for (const t of turrets) { const low = Math.min(...t.by.map((p) => p.y1)); t.y1 = Math.max(t.y0 + (low - t.y0) * 0.8, ...t.doors.map((d) => d.y + 1.05)); }
  const rows = 1 + Math.max(0, ...parts.map((p) => p.row)), cols = Math.max(0, ...parts.map((p) => Math.abs(p.col))), D = (FRONT - BACK) / 2 + 0.2, foot = (o, w, d) => ({ x: o.x, z: o.z, turn: o.turn, w, d, y: (o.row ?? 0) * RISE });
  const land = { rows, seed: game, base: Math.max(BASE, room?.base || 0), side: (cols + 0.5) * SPAN + 5.4 + 1.3 * (rows - 1), front: Math.max(5, (room?.front || 0) + 1.6), back: (rows - 1) * (TERRACE + 1.2) + 5, room: room ? { w: room.wide, d: room.front } : null, spots: [...parts.map((p) => foot(p, HALF + REACH + 0.35, D)), ...turrets.map((t) => foot(t, 1.15, 1.65))] };
  return { parts, storeys, turrets, bridges: bridges.filter((b) => b.used), joins, land, top: Math.max(room?.high || 0, ...parts.map((p) => p.y1)), step, most: Math.max(0, ...storeys.map((q) => q.out)) };
}
