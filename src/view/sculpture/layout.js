// How the finished dungeon stands as one diorama of clay: which floors are built together and how (builds.js), where each lot stands on the table, and the roads and the brook between them
// (route.js). It is worked out once from the maps and the game's own number, as plain numbers, so that a worker can cut the clay from it (storey.js, open.js, rest.js) and a test can ask
// whether it would stand (test/sculpture.test.js). The same game always gives the same one. No three.js here.
//
//   Layout { parts, storeys, joins, turrets, gates, bridges, flights, land, box, top, step, most }
//   Part   { n, name, build, x, z, turn, y, y0, y1, w, d, storeys, main, sky, home, lawn, more }   floors that are built together. x, z, turn: where the middle is, and which way it looks. y: how
//          high the ground is there. home: the deepest, which has a road to the building with the treasure. lawn: the meadow with the way in is on its roof. more: what else there is of it (builds.js), in its own place
//   start: where the way in from the surface is, if it is not on a roof. box: how far the table goes
//   Turret { x, z, turn, y0, y1, doors, by }   beside a tower, or between its wings. doors: [{ side, y }] the ways into it: -1 left, 1 right, 2 in front. Its stairs wind from the lowest to the highest
//   Gate   { x, z, turn, y, kind, by }      an arch a road goes through, or a portal
//   Join   { from, to, kind, up }           a way from a floor of one part to one of another, as the dungeon has it
//   Link   { from, to, by, way }            what one can follow from a floor to the next: stairs in a pile, a turret, steps, a bridge, a road, or the magic between two portals. way: which of land.ways
//   Storey { id, level, floors, past, raw, part, at, y0, y1, F, i, open, foot, back, out, squares, near, soft, posts, way, stairs, marks, theme, inside, outside }
//      at: { x, z, turn } where it is. F: how high its floor is, y0 to y1 the room it takes up. raw: clay nobody dug, for floors the hero fell past. past: such floors as are not shown
//      open: it is part of the land, bent by k (slabs.js), with what is left of a wall behind it, `back` high. lanes: from the holes on it to its rim. out: how far it stands out past the topmost floor
//      half: which half of its level it is, if that was cut in two (halves.js), and other: the one with the rest. twin: the same, but only on the second, so that a level is told of once.
//      above, below: the floors over and under it in its pile. wide: how far it goes to each side, body: how far the widest floor of its pile does
//      near: for each square, how far the nearest thing is that was dug. soft: for each column of squares, the row where the rock behind begins
//
// The rules it keeps, because a real one would be fired:
//   - No pile is more than EIGHT floors high, with what is under it: it is a wall, and a higher one would sag in the kiln. The rest of the dungeon is beside it, and not on top.
//   - Every lot stands on ground of its own that is level. The building with the treasure (room/) is in the middle, and the levels lie round its back and its sides. Nothing stands in front of it.
//   - Every floor of a pile lies on the rock at its back, on the sides, and on three posts, which stand on the posts below them as nearly as the rooms let them.
//   - A flight of stairs is one square wide, goes along the rock and is solid down to the floor, or winds round a pillar in a turret. A bridge stands on piers. Nothing hangs in the air.
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { themeFor } from '../themes.js';
import { BUILDS, choose } from './builds.js';
import { marksOf, underOf } from './fights.js';
import { DOWN, UP, deedsOf, mapOf } from './halves.js';
import { clear } from './land.js';
import { BACK, BAND, FRONT, HALF, HIGH, REACH, SQUARE } from './measures.js';
import { cl, sm } from './relief.js';
import { Router } from './route.js';
import { SHELLS } from './shells.js';
import { REACH as MARKS } from './marks.js';
import { claimOf, countryOf, dyed, offOf, regionsOf } from './scenes.js';
import { MID, SKIN, bend, floorAt, holeOf, laneOf, placeOf } from './slabs.js';
import { STYLES, shellOf, styleOf } from './styles.js';

export * from './measures.js';
export const EIGHT = 8;
const TAPER = 0.045, MOST = 0.35, WANT = [-1.5, 0, 1.5], RIM = 1.17;
export const px = (c) => (c - (COLS - 1) / 2) * SQUARE, pz = (r) => (r - (ROWS - 1) / 2) * SQUARE;
export const cellOf = (x, z) => cl(Math.round(z / SQUARE + (ROWS - 1) / 2), 0, ROWS - 1) * COLS + cl(Math.round(x / SQUARE + (COLS - 1) / 2), 0, COLS - 1);
const NONE = KINDS.indexOf('none'), WALL = KINDS.indexOf('wall');
export const dug = (s, x, z) => { const k = s.squares[cellOf(x, z)]; return k !== NONE && k !== WALL; };
const every = (squares, kind) => { const k = KINDS.indexOf(kind), out = []; squares.forEach((q, i) => { if (q === k) out.push([i % COLS, Math.floor(i / COLS)]); }); return out; };

// The rock stands right behind the rearmost thing dug in each column where stairs come down along it. Everywhere else it is as far back as it can be, for that is where the towns are (world.js).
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

// The three places where posts go down through a tower: raw clay, on as many floors as can be, so that the load goes straight down.
function spots(real) {
  const most = Math.min(...real.map((s) => s.wide)) - 0.35;
  return WANT.map((want) => { let best = null; for (let y = 9; y < ROWS - 1; y++) for (let x = 2; x < COLS - 2; x++) { const far = Math.abs(px(x) - want); if (far > 0.62 || Math.abs(px(x)) > most) continue; const score = real.filter((s) => s.near[y * COLS + x] >= 1.4).length + y * 0.035 - far * 0.5; if (!best || score > best.score) best = { x, y, score }; } return best; });
}
// One that would stand in a room moves over a little, but never far. Where the rooms leave no place at all, it stands on the rim of the slab, in front of them.
function postOf(s, q) {
  let best = null; for (let b = -9; b <= 9; b++) for (let a = -7; a <= 7; a++) { const x = q.x + a, y = q.y + b; if (x < 2 || y < 5 || x > COLS - 3 || y > ROWS - 2 || Math.abs(px(x)) > s.wide - 0.35) continue; const wide = s.near[y * COLS + x]; if (wide < 1.9) continue; const d = Math.hypot(a, b) + (wide < 2.4 ? 2 : 0); if (!best || d < best.d) best = { x: px(x), z: pz(y), d, free: (wide - 0.72) * SQUARE }; }
  return best || { x: cl(px(q.x), 0.3 - s.wide, s.wide - 0.3), z: RIM, d: 0, free: 0.06, rim: true };
}
// From the way down of one floor to the way up of the next. Where nobody found that one, to the nearest floor below.
function stairsOf(above, s) {
  const dn = every(above.squares, 'down').filter((p) => Math.abs(px(p[0])) < s.wide - 0.3); if (!dn.length || s.other === above || (s.other && !every(s.squares, 'up').length && every(s.other.squares, 'up').length)) return null; const far = (p) => (a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]);
  const to = every(s.squares, 'up')[0] || every(s.squares, 'floor').sort(far(dn[0]))[0]; if (!to) return null; const from = dn.sort((a, b) => Math.abs(a[0] - to[0]) - Math.abs(b[0] - to[0]))[0]; return { from, to };
}


// ---- the diorama ----
const spin = (o, u, v) => { const c = Math.cos(o.turn), s = Math.sin(o.turn); return { x: o.x + u * c + v * s, z: o.z - u * s + v * c }; };
// Whether two boxes on the table touch, with `gap` between them.
function touch(a, b, gap) {
  for (const o of [a, b]) for (const [ax, az] of [[Math.cos(o.turn), -Math.sin(o.turn)], [Math.sin(o.turn), Math.cos(o.turn)]]) { const wide = (q) => q.w * Math.abs(Math.cos(q.turn) * ax - Math.sin(q.turn) * az) + q.d * Math.abs(Math.sin(q.turn) * ax + Math.cos(q.turn) * az); if (Math.abs((b.x - a.x) * ax + (b.z - a.z) * az) > wide(a) + wide(b) + gap) return false; } return true;
}
const wetness = (squares, kind) => { const k = KINDS.indexOf(kind); let n = 0; for (const q of squares) if (q === k) n++; return n / squares.length; };
const X = (squares, kind) => { const it = every(squares, kind)[0]; return it ? px(it[0]) : 0; };

// What a dungeon is dug in, where there is no map of any of its levels to say so: NetHack told of them, but a link had no room for the maps.
const EARTH = { 'The Gnomish Mines': 'mines', Sokoban: 'sokoban', 'Fort Ludios': 'ludios', Gehennom: 'gehennom', "Vlad's Tower": 'gehennom' };
// Which floors are built together, and how: [{ name, main, sky, build, list, made }], each dungeon from the top down.
function lots(whole, mapped, r) {
  const named = new Map(), out = [], used = {}; for (const f of [...whole.floors].sort((a, b) => a.row - b.row)) { if (!named.has(f.dungeon)) named.set(f.dungeon, []); named.get(f.dungeon).push(f); } if (whole.sky.length) named.set('sky', whole.sky);
  const deepest = [...named].filter(([name, floors]) => name !== 'sky' && !floors[0].col).at(-1)?.[0]; let last = null;
  for (const [name, floors] of named) {
    const sky = name === 'sky', main = !sky && !floors[0].col, rest = []; let past = [];
    for (const f of floors) { const l = mapped(f); if (!l) { past.push(f); continue; } const theme = themeFor(l.style, l.name); rest.push({ f, l, past, theme, up: X(l.squares, 'up') || X(l.squares, 'portal'), dn: X(l.squares, 'down') || X(l.squares, 'portal'), wet: wetness(l.squares, 'water') > 0.2, hot: wetness(l.squares, 'lava') > 0.12 }); past = []; }
    for (const s of rest) s.fork = whole.joins.some((j) => whole.floors[j.from] === s.f || whole.floors[j.to] === s.f); if (!rest.length) { out.push({ name, main, sky, home: name === deepest, build: 'tower', list: [{ raw: true, high: BAND, past, theme: themeFor(sky ? 'main' : EARTH[name] || 'main', sky ? 'Earth' : 'Dlvl:5') }] }); continue; } rest.at(-1).past.push(...past); let begun = false;
    while (rest.length) { const lot = choose(rest, r, { last, used, only: sky ? 'clouds' : null, most: 9 }); last = lot.build; used[last] = (used[last] || 0) + 1; out.push({ name, main, sky, first: main && !begun && name === [...named.keys()][0], ...lot }); begun = true; } if (name === deepest) out.at(-1).home = true;
  }
  for (const lot of out) {
    // In a pile, the floors that the hero fell past are there too, as a band of clay that nobody dug.
    let { list } = lot; if (/tower|cliff/.test(lot.build)) list = list.flatMap((s, k) => (k && s.past.length ? [{ raw: true, high: BAND, past: s.past }, { ...s, past: [] }] : [s])); lot.made = BUILDS[lot.build].make(list, r);
  } return out;
}

// Where each stands. The building with the treasure is in the middle, or the deepest level where there is none. The others come as near as they can to what they have a way to: the deeper into the table
// the higher, what is tall rather at the back, and as little as can be right behind that building, which hides it.
function settle(all, links, r, room) {
  const home = all.find((l) => l.home) || all[0], put = [], near = new Map(all.map((l) => [l, []])); for (const [a, b] of links) { near.get(a).push(b); near.get(b).push(a); } const tilt = 0.12 + 0.16 * r(), lean = (r() - 0.5) * (room ? 0.3 : 0.9), first = room ? { x: 0, z: 0, turn: 0, w: room.wide + 0.6, d: 9, room: true } : null, most = room ? room.front + 1.2 : 3, hub = room && { box: { x: 0, z: (room.front + room.back) / 2 } }; if (first) { first.z = room.front + first.d - (room.front - room.back) - 0.2; put.push(first); }
  const boxOf = (l, x, z, turn) => { const { L, R, B, D } = l.made, c = spin({ x, z, turn }, (R - L) / 2, (D - B) / 2); return { x: c.x, z: c.z, turn, w: (L + R) / 2, d: (B + D) / 2 }; }, tall = (l) => (l.made.top || 1);
  const stand = (l, x, z, turn, y) => { Object.assign(l, { x, z, turn, y, box: boxOf(l, x, z, turn) }); put.push(l.box); }; if (!room) stand(home, 0, 0, 0, 0);
  const line = [home], seen = new Set(line); for (let k = 0; k < all.length; k++) { if (!line[k]) { const more = all.find((l) => !seen.has(l)); line.push(more); seen.add(more); near.get(more).push(home); } for (const o of near.get(line[k])) if (!seen.has(o)) { seen.add(o); line.push(o); } } line.sort((a, b) => a.sky - b.sky);
  for (const l of line.slice(room ? 0 : 1)) {
    const by = near.get(l).filter((o) => o.box), from = by[0] || hub || home, twist = (r() - 0.5) * 0.44, off = r() * 6.28; let best = null; const back = Math.min(...put.map((b) => b.z - b.d)), heavy = room ? put.reduce((a, b) => a + (b.room ? 0 : Math.sign(b.x) * Math.min(1, Math.abs(b.x) / 6)), 0) : 0;
    for (let k = 0; k < 40; k++) { const a = off + (k / 40) * 2 * Math.PI, luck = 5 * r(); for (let far = 3; far < 90; far += 0.8) { const x = from.box.x + far * Math.sin(a), z = from.box.z + far * Math.cos(a) * 0.95, turn = l.sky ? 0 : cl(-x * 0.012, -0.3, 0.3) + twist, b = boxOf(l, x, z, turn), wide = b.w * Math.abs(Math.cos(turn)) + b.d * Math.abs(Math.sin(turn)), deep = b.d * Math.cos(turn) + b.w * Math.abs(Math.sin(turn)); if (b.z + deep > most || (l.sky && b.z + deep > back + 5) || put.some((o) => touch(o, b, 2.1))) continue;
      const cost = (room ? 0.3 : 0.55) * Math.hypot(b.x - from.box.x, b.z - from.box.z) + (room ? 0.45 * Math.hypot(b.x, b.z - hub.box.z) + 2.5 * heavy * Math.sign(b.x) : 0) + (l.sky ? 1.2 * Math.abs(b.x) : 1.05 * Math.hypot((Math.abs(b.x + lean * 9) + wide * 0.5) / 1.3, Math.max(0, deep - b.z))) + 0.7 * tall(l) * cl(1 + (b.z - deep) / 16, 0, 1) + (room && b.z < room.back ? Math.min(room.high, 10) * cl((room.wide + wide * 0.7 - Math.abs(b.x)) / room.wide, 0, 1) : 0) + luck; if (!best || cost < best.cost) best = { cost, x, z, turn, b }; break; } }
    stand(l, best.x, best.z, best.turn, 0);
  }
  // How high the ground is under each: it goes up to the back, and never down on the way there by much. Close to the building it is nearly as low as that is.
  for (const l of all) if (room || l !== home) l.y = cl(tilt * (-l.box.z - l.box.d * 0.4), 0, 7) + 0.9 * r(); if (room) for (const l of all) l.y *= cl((Math.hypot(Math.max(0, Math.abs(l.box.x) - room.wide - l.box.w), Math.max(0, room.back - l.box.z - l.box.d)) + 2) / 8, 0.25, 1); const sky = all.find((l) => l.sky); if (sky) sky.y = Math.max(...all.map((l) => (l.sky ? 0 : l.y))) + 0.8; return home;
}

// `whole` is what game/whole.js gives, `atlas` has the maps, and `game` is the game's own number. room: { high, wide, front, back, land, deeds } the building with the treasure, if there is one: how
// high it is, how far it goes to each side, from where to where it goes from the front to the back, what becomes of the land round it, and how many great deeds were done, for that is how far it spreads.
export function layoutOf(whole, atlas, game = atlas.seed, room = null) {
  const mapped = (f) => { const l = f.level !== null && f.level !== undefined && atlas.get(f.level); return l && l.squares.some(Boolean) ? l : null; }; let seed = (Math.abs(Math.floor(+game || 0)) % 2147483000) + 29; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; for (let k = 0; k < 6; k++) r();
  const all = lots(whole, mapped, r), byFloor = new Map(), homeOf = new Map(), step = Math.min(TAPER, MOST / 6); for (const l of all) for (const s of l.list) { if (s.f) homeOf.set(s.f, l); for (const f of s.past) homeOf.set(f, l); }
  // What has a way to what: one dungeon goes on in the next lot, and branches leave it.
  const chain = []; for (let k = 1; k < all.length; k++) { const a = all[k - 1], b = all[k]; if (a.name === b.name) chain.push([a, b]); } const mains = all.filter((l) => l.main); for (let k = 1; k < mains.length; k++) if (mains[k].name !== mains[k - 1].name) chain.push([mains[k - 1], mains[k]]);
  const forks = whole.joins.map((j) => ({ ...j, a: homeOf.get(whole.floors[j.from]), b: homeOf.get(whole.floors[j.to]) })).filter((j) => j.a && j.b && j.a !== j.b && !chain.some(([a, b]) => (a === j.a && b === j.b) || (a === j.b && b === j.a)));
  const home = settle(all, [...chain, ...forks.map((j) => [j.a, j.b])], r, room), parts = [], storeys = [];
  // What has happened to the land near each lot; and the levels are dug in the clay that is there.
  const country = countryOf(Math.abs(Math.floor(+game || 0)) % 2147483000), told = all.filter((l) => !l.sky), regions = regionsOf(told.map((l) => ({ kind: l.list.find((s) => s.theme)?.theme.kind, box: { x: l.box.x, z: l.box.z, turn: l.turn, w: l.box.w, d: l.box.d } })), Math.abs(Math.floor(+game || 0))), claim = room?.deeds ? claimOf(room, all.map((l) => l.box)) : null, claimed = (b) => claim && offOf(claim.from[0], b.x, b.z) < 0.5, taleOf = (l) => (claimed(l.box) ? claim.tale : regions.find((q) => q.sites.includes(told.indexOf(l)))?.tale || null); if (claim) regions.unshift(claim);
  all.forEach((l, n) => {
    const { made } = l, p = { tale: taleOf(l), n, name: l.name, build: l.build, x: l.x, z: l.z, turn: l.turn, y: l.y, w: l.box.w, d: l.box.d, main: l.main, sky: l.sky, home: l === home, lawn: !!l.first && /tower|cliff/.test(l.build), storeys: [], more: made.more, box: l.box }; let last = null;
    for (const { s: e, u, v, turn, F, k = 0, open, back = 0, stack, body = HALF } of made.floors) {
      const high = e.raw ? e.high : HIGH, y = p.y + F, own = !e.second, above = open ? null : p.storeys.findLast((o) => o.stack === stack) || null, s = { wide: e.raw ? body : (e.wide ?? HALF), body, half: e.half || null, twin: null, other: null, stack, above, below: null, rank: above ? above.rank + 1 : 0, whole: e.half ? e.l.squares : null, id: storeys.length, level: e.raw ? null : e.f.level, floors: e.raw ? e.past : own ? [e.f] : [], past: e.raw || !own ? [] : e.past, raw: !!e.raw, part: p, at: { ...spin(p, u, v), turn: p.turn + turn }, F: y, y0: open ? y - 0.8 : y, y1: open ? y + 0.6 + back : y + high, i: p.storeys.length, open: !!open, k, sway: open ? (l.build === 'hall' ? 0.05 : l.sky ? 0.04 : 0.13) : 0, foot: y - 0.25, back, lanes: [], out: open ? 0 : step * (above ? above.rank + 1 : 0), theme: e.theme ? (l.sky ? e.theme : dyed(e.theme, taleOf(l), country)) : null, ground: taleOf(l)?.rock ? taleOf(l) : country, squares: e.half ? mapOf(e.l.squares, e.half) : e.l?.squares || null, items: e.l?.items || null, world: !e.raw && e.theme && e.theme.slab !== false ? { kind: e.theme.kind, seed: e.theme.seed, game } : null };
      if (s.theme) Object.assign(s, { inside: styleOf(s.theme, game), outside: shellOf(s.theme, game) }); if (!s.raw) { Object.assign(s, survey(s.squares)); for (const o of [last, above]) if (o && !o.raw && o.theme.kind === s.theme.kind) while ([last, above].some((q) => q && !q.raw && q.theme.kind === s.theme.kind && q.outside === s.outside)) s.outside = (s.outside + 1) % SHELLS[s.theme.kind].length; }      // two floors side by side never have the same outside
      if (!own) { s.twin = s.other = last; last.other = s; } if (above) above.below = s; p.storeys.push(s); storeys.push(s); for (const g of [...s.floors, ...s.past]) byFloor.set(g, s); last = s;
    }
    const real = p.storeys.filter((s) => !s.raw), piled = !p.storeys[0].open, at3 = new Map(piled ? [...new Set(real.map((s) => s.stack))].map((n) => [n, spots(real.filter((s) => s.stack === n))]) : []); for (const s of real) { s.posts = (at3.get(s.stack) || []).map((q) => postOf(s, q)); const { above } = s; s.stairs = piled && above && !above.raw ? stairsOf(above, s) : null; s.way = s.stairs && [Math.min(px(s.stairs.from[0]), px(s.stairs.to[0])) - 0.16, Math.max(px(s.stairs.from[0]), px(s.stairs.to[0])) + 0.16]; s.soft = s.soft.map((v, x) => v + (Math.min(v, 2) - v) * sm(3, 9, s.way ? Math.max(0, s.way[0] - px(x), px(x) - s.way[1]) / SQUARE : 9)); s.marks = marksOf(s.squares, s.half ? deedsOf(atlas.deeds?.get(s.level), s.half) : atlas.deeds?.get(s.level), s.id, underOf(s)); }
    p.y0 = Math.min(...p.storeys.map((s) => s.y0)); p.y1 = Math.max(...p.storeys.map((s) => s.y1)); parts.push(p); l.part = p;
  });

  // Every way out of a level leads to the way into the next. Lanes go from the holes on the slabs to their rims, and from there it is a few steps, a bridge, a turret or a road.
  const turrets = [], gates = [], flights = [], bridges = [], links = [], roads = [], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), on = (s, u, v) => { const [x, z, turn] = bend(s.k, u, v); return { ...spin(s.at, x, z), y: floorAt(s, u, v) + SKIN, turn: s.at.turn + turn }; };
  const hole = (s, names) => { const c = s.squares && holeOf(s.squares, names); return c === null ? on(s, 0, 0) : on(s, ...placeOf(c)); }, lay = (s, names, goal) => { const c = holeOf(s.squares, names), l = { ...laneOf(s.squares, c, goal, s.wide), hole: c }; s.lanes.push(l); return { ...l, end: on(s, ...l.pts.at(-1)) }; }, arch = (p, u, v, face, y, on = p) => gates.push({ ...spin(on, u, v), turn: on.turn + (face * Math.PI) / 2, y, kind: 'arch', by: p });
  for (const p of parts) if (p.more.turret) { const t = p.more.turret, q = spin(p, t.u, 0); p.turret = { x: q.x, z: q.z, turn: p.turn, y0: p.y, y1: 0, doors: [{ side: 2, y: p.y }], by: [p] }; turrets.push(p.turret); }
  const between = (a, b) => {      // two that lie one before the other
    const next = hole(b, UP), from = lay(a, DOWN, (u, v, side) => (side === 2 ? 8 * far(on(a, u, v), next) : Infinity)).end, to = lay(b, UP, (u, v, side) => (side === 0 ? 30 * far(on(b, u, v), from) : Infinity)).end, turn = Math.atan2(to.x - from.x, to.z - from.z), long = far(from, to), mid = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
    if (a.part.build === 'isles') { bridges.push({ ...mid, turn: turn - Math.PI / 2, long: long + 0.1, y0: a.part.y - 0.9, y1: (from.y + to.y) / 2, lean: (to.y - from.y) / long, thin: true }); links.push({ from: a, to: b, by: 'bridge' }); } else { flights.push({ ...mid, turn, long, hi: from.y, lo: to.y, sky: a.part.sky, by: a.part }); links.push({ from: a, to: b, by: 'steps' }); }
  };
  // Where the road to a floor begins: { x, y, z }. to: where it goes. out: it is the way on from the last of them
  const gateway = (s, names, to, out = false) => {
    const p = s.part, n = p.storeys.length, SIDE = s.body + REACH, cut = s.half?.cut ?? p.more.side ?? 1, back = -cut;
    if (!s.open) {
      const t = p.turret, low = !s.below, side = low && out ? back : cut; if (!s.raw) { const there = (s.doors ||= []).filter((d) => d.side === side).map((d) => d.z ?? 0.2); lay(s, names, (u, v, q) => (q === side ? 14 * Math.min(...(there.length ? there : [0.2]).map((z) => Math.abs(v - z))) : Infinity)); if (!there.length) s.doors.push({ side, kind: 'down' }); }
      if (low && out) { if (!s.raw && !gates.some((g) => g.by === p && g.face === side)) { arch(p, side * (SIDE + s.out), 0.2, side, p.y, s.at); gates.at(-1).face = side; } return { ...spin(s.at, side * (SIDE + 0.6 + s.out), 0.2), y: p.y }; } if (!t) return { ...spin(p, side * (SIDE + 0.6), 0.2), y: p.y }; if (!t.doors.some((d) => d.side === -side && d.y === s.F)) t.doors.push({ side: -side, y: s.F }); return { ...spin(p, p.more.turret.u, 2.1), y: p.y };
    }
    const lined = p.build !== 'court', not = new Set([...(lined && s.i < n - 1 ? [2] : []), ...(lined && (s.i || p.build === 'hall') ? [0] : [])]), sky = p.sky; if (sky && !not.has(2)) not.add(-1).add(1).add(0);
    const l = lay(s, names, (u, v, side) => (not.has(side) ? Infinity : 7 * far(on(s, u, v), to))), e = l.end, face = { [-1]: -1, 1: 1, 0: 2, 2: 0 }[l.side], dir = e.turn + (face * Math.PI) / 2; if (p.more.walls && Math.abs(l.side) === 1) { const v = s.at === p ? 0 : (e.x - p.x) * Math.sin(p.turn) + (e.z - p.z) * Math.cos(p.turn), u = (e.x - p.x) * Math.cos(p.turn) - (e.z - p.z) * Math.sin(p.turn); p.more.walls.gates.push({ side: l.side, v }); arch(p, u + l.side * 0.52, v, l.side, e.y - 0.12); return { ...spin(p, u + l.side * 1, v), y: e.y - 0.05 }; }
    if (sky) { const q = { x: e.x + 1.9 * Math.sin(dir), z: e.z + 1.9 * Math.cos(dir), y: p.y + 0.02 }; flights.push({ x: (e.x + q.x) / 2, z: (e.z + q.z) / 2, turn: dir, long: 1.9, hi: e.y, lo: q.y, sky: true, by: p }); return q; } return { x: e.x + 0.12 * Math.sin(dir), z: e.z + 0.12 * Math.cos(dir), y: e.y, dir };
  };
  // Which half of a level a way leads to: the one with the hole, or else the one where anything was found.
  const head = (s) => s.twin || s, found = (s) => s.squares.some(Boolean), pick = (s, names) => { if (!s.other) return s; for (const n of names) for (const q of [s, s.other]) if (holeOf(q.squares, [n]) !== null) return q; return found(s) ? s : s.other; };
  const join = (a, b, from, to, kind = 'road', more = {}) => { a = pick(a, from); b = pick(b, to); const A = hole(a, from), B = hole(b, to), p = gateway(a, from, B, more.out), q = gateway(b, to, A), link = { from: a, to: b, by: kind }; roads.push({ p, q, kind, link }); links.push(link); if (kind === 'magic') for (const [e, s] of [[p, a], [q, b]]) gates.push({ x: e.x, z: e.z, turn: e.dir ?? s.at.turn, y: e.y - 0.05, kind: 'portal', by: s.part }); return link; };
  // In a tower what was cut through goes on by the turret, and so does a way down that does not come out right over the way in.
  const wind = (s) => { const { doors } = s.part.turret, side = -s.half.cut; if (!doors.some((d) => d.side === side && d.y === s.F)) doors.push({ side, y: s.F }); };
  for (const p of parts) if (p.turret) {
    const tops = p.storeys.filter((s) => s.half && !s.twin); for (const a of tops) { const two = [a, a.other], all = two.every(found); for (const s of two) { if (s.half.doors.length) { s.doors = s.half.doors.map((y) => ({ side: s.half.cut, kind: 'down', z: pz(y) })); wind(s); } else if (all) { gateway(s, [], null); wind(s); } } links.push({ from: a, to: a.other, by: 'turret' }); }
    for (const [k, b] of tops.entries()) if (k && !b.stairs && !b.other.stairs) { const from = pick(tops[k - 1].other, DOWN), to = pick(b, UP); gateway(from, DOWN, null); gateway(to, UP, null); links.push({ from, to, by: 'turret' }); }
  }
  for (const p of parts) for (let k = 1; k < p.storeys.length; k++) { const a = p.storeys[k - 1], b = p.storeys[k]; if (!a.open) { if (b.above && (b.above.raw || b.raw || b.stairs)) links.push({ from: b.above, to: b, by: 'stairs' }); } else if (p.build === 'court') join(a, b, DOWN, UP); else between(a, b); }
  for (const [a, b] of chain) if (!a.sky) join(a.part.storeys.at(-1), b.part.storeys[0], DOWN, UP, 'road', { out: true });
  const joins = [...chain.map(([a, b]) => ({ from: a.part.storeys.at(-1), to: b.part.storeys[0], kind: 'stairs', up: false })), ...whole.joins.map((j) => ({ from: byFloor.get(whole.floors[j.from]), to: byFloor.get(whole.floors[j.to]), kind: j.kind, up: j.up }))].filter((j) => j.from && j.to && j.from !== j.to), linked = (a, b) => links.some(({ from: p, to: q }) => (head(p) === head(a) && head(q) === head(b)) || (head(p) === head(b) && head(q) === head(a)));
  for (const j of joins) if (!linked(j.from, j.to)) { const way = (up) => (up ? ['branch up', ...UP] : ['branch down', ...DOWN]); if (j.kind === 'portal') join(j.from, j.to, ['portal', ...DOWN], ['portal', ...UP], 'magic'); else join(j.from, j.to, way(j.up), way(!j.up), 'road', { out: true }); }
  // The way in, from the surface; and from there the way to the Planes, for whoever got so far.
  const first = parts.find((p) => p.lawn) || parts[all.findIndex((l) => l.first)], sky = parts.find((p) => p.sky); let start = null; if (first && !first.lawn) { const s = pick(first.storeys[0], UP); start = gateway(s, UP, { x: s.at.x * 1.4, z: s.at.z - 30 }); const d = start.dir ?? 0; start = { ...start, x: start.x + 0.75 * Math.sin(d), z: start.z + 0.75 * Math.cos(d), y: start.y - 0.03 }; } if (sky && first) join(first.storeys[0], sky.storeys.at(-1), UP, ['portal', ...UP]);
  // Nothing is left by itself: how the hero got to a place is not always known, and then it was by magic.
  for (;;) { const seen = new Set([storeys[0]]); for (const s of seen) for (const l of links) { if (l.from === s) seen.add(l.to); if (l.to === s) seen.add(l.from); } const lone = storeys.find((s) => !seen.has(s) && !s.raw); if (!lone) break; const to = [...seen].filter((s) => !s.raw && !s.part.sky).reduce((a, b) => (far(b.at, lone.at) < far(a.at, lone.at) ? b : a)); join(to, lone, ['portal', ...DOWN], ['portal', ...UP], 'magic'); }
  if (room) { const s = pick(home.part.storeys.at(-1), DOWN), side = Math.sign(hole(s, DOWN).x) || 1, q = { x: side * (room.wide + 1), z: room.front - 0.2, y: 0 }, p = gateway(s, DOWN, q, true); roads.push({ p, q, kind: 'road', link: null }); }
  for (const t of turrets) t.y1 = Math.max(...t.doors.map((d) => d.y + 1.1), t.by[0].y1 + (r() < 0.5 ? -0.3 : 0.5 + 0.8 * r()));

  // The ground: the slabs themselves, a level place under everything else, rock behind what is dug into a hill, and lakes.
  const cube = (o, u, v, more) => ({ ...spin(o, u, v), turn: o.turn, ...more }), land = { seed: Math.abs(Math.floor(+game || 0)) % 2147483000, pads: [], spots: [], mesas: [], fronts: [], lakes: [], ways: [], belts: [], margin: 0.95 + 1.2 * r(), block: 0.45 + 0.55 * r(), wild: 0.5 + 1.3 * r(), room: room ? { w: room.wide, z: room.back, high: room.high } : null, country, regions };
  for (const l of all) {
    const p = l.part, { made } = l, kind = p.storeys.find((s) => s.theme)?.theme.kind || 'cellar'; for (const q of made.spots) land.spots.push({ ...cube(p, q.u, q.v), turn: p.turn + q.turn, w: q.w, d: q.d, y: p.y + q.y, hug: l.build === 'cliff' });
    for (const s of p.storeys) if (s.open) { land.pads.push({ x: s.at.x, z: s.at.z, y: p.y + (p.sky ? 0 : Math.max(0, s.F - p.y)), kind: p.sky ? 'clouds' : s.theme.kind, reach: 2.5 }); if (!p.sky) land.spots.push({ ...s.at, w: HALF, d: (FRONT - BACK) / 2, y: s.F + 0.2, slab: { F: s.F, k: s.k, sway: s.sway, id: s.id, near: s.near, lanes: s.lanes, wall: s.theme.wall, world: s.world } }); } if (!p.storeys[0].open) land.pads.push({ x: p.x, z: p.z, y: p.y, kind, reach: 3 }); land.fronts.push({ ...cube(p, 0, made.D), w: Math.min(made.L, made.R), y: p.y + 0.1 });
    const { mesa, lake, ring } = made.more; if (mesa) land.mesas.push({ ...cube(p, mesa.u, mesa.v), w: mesa.w, d: mesa.d, y: p.y + mesa.y }); if (lake) land.lakes.push({ ...cube(p, lake.u, lake.v), rx: lake.rx, rz: lake.rz, y: p.y + lake.y, kind: lake.kind }); if (ring?.kind === 'plaza') land.spots.push({ ...cube(p, ring.u, ring.v), w: ring.r * 0.75, d: ring.r * 0.75, y: p.y }); else if (ring) land.lakes.push({ ...cube(p, ring.u, ring.v), rx: ring.r - 0.4, rz: ring.r - 0.4, y: p.y - 0.12, kind: ring.kind });
  }
  for (const f of flights) if (!f.sky) { const h = f.long / 2 + 0.1, s = Math.sin(f.turn), c = Math.cos(f.turn); land.ways.push({ kind: 'steps', wide: 0.16, pts: [[f.x - s * h, f.hi, f.z - c * h, 0, 0], [f.x + s * h, f.lo, f.z + c * h, 0, 2 * h]], spans: [] }); } const cut = land.ways.length;
  if (room) { land.spots.push({ x: 0, z: (room.back + room.front) / 2, turn: 0, w: room.wide, d: (room.front - room.back) / 2 + 0.1, y: 0, round: 3, room: true }, ...[-1, 1].map((s) => ({ x: s * (room.wide + 1), z: room.front - 0.2, turn: 0, w: 0.5, d: 0.5, y: 0 }))); land.pads.push({ x: 0, z: room.front + 2, y: 0, kind: land.pads.find((q) => q.x === home.part.storeys.at(-1).at.x)?.kind || 'cellar', reach: 0 }); land.fronts.push({ x: 0, z: room.back + 0.4, turn: 0, w: room.wide + 0.6, y: 0, far: 20 }); }
  if (start) land.spots.push({ x: start.x, z: start.z, turn: first.turn, w: 0.45, d: 0.45, y: start.y }); for (const g of gates) if (g.kind === 'portal') land.spots.push({ x: g.x, z: g.z, turn: g.turn, w: 0.4, d: 0.25, y: g.y });
  // What each tale is about stands beside its levels, where it hides none of them.
  const marks = []; for (const g of regions) {
    if (g === claim || claimed(told[g.sites[0]].box)) continue;
    const need = MARKS[g.tale.mark]; let best = null; for (const i of g.sites) { const { box: b } = told[i]; for (let k = 0; k < 90; k++) {
      const a = r() * 2 * Math.PI, off = 0.4 + 3.4 * r(), x = b.x + Math.sin(a) * (b.w * 0.9 + need + off), z = b.z + Math.cos(a) * (b.d * 0.9 + need + off); if (clear(land, x, z) < need + 0.35 || land.lakes.some((o) => Math.hypot(x - o.x, z - o.z) < Math.max(o.rx, o.rz) + need + 0.4) || (land.room && z > land.room.z - 4 && Math.abs(x) < land.room.w + need + 1.5)) continue;
      const hides = land.fronts.reduce((s, f) => { const dx = x - f.x, dz = z - f.z, c = Math.cos(f.turn), t = Math.sin(f.turn), u = Math.abs(dx * c - dz * t), v = dx * t + dz * c; return s + (v > 0 && v < 9 && u < f.w + need ? 1 - v / 10 : 0); }, 0), score = off + 9 * hides + 1.5 * r(); if (!best || score < best.score) best = { x, z, score };
    } }
    if (!best || best.score > 9) continue; let y = 0, w = 0; for (const o of land.pads) { const k = 1 / (Math.hypot(best.x - o.x, best.z - o.z) + 1) ** 3; y += o.y * k; w += k; } g.mark = { x: best.x, z: best.z, y: y / w, turn: Math.max(-0.5, Math.min(0.5, -best.x * 0.012)), r: need, name: g.tale.mark, seed: (land.seed % 89) + g.id * 7 }; marks.push(g.mark); land.spots.push({ x: best.x, z: best.z, turn: 0, w: need * 0.72, d: need * 0.72, y: y / w }); g.from.push({ x: best.x, z: best.z, turn: 0, w: need * 0.7, d: need * 0.7, reach: 2.2 });
    const near = told[g.sites.reduce((a, i) => (Math.hypot(told[i].box.x - best.x, told[i].box.z - best.z) < Math.hypot(told[a].box.x - best.x, told[a].box.z - best.z) ? i : a))].box; land.belts.push({ x0: best.x, z0: best.z, x1: near.x, z1: near.z, r: 3 });
  }
  // Between what is near each other the table is filled up.
  if (room) for (const { box: b } of [...all].sort((a, b) => Math.hypot(a.box.x, a.box.z - room.back) - Math.hypot(b.box.x, b.box.z - room.back)).slice(0, 4)) land.belts.push({ x0: 0, z0: (room.back + room.front) / 2, x1: b.x, z1: b.z, r: Math.min(room.wide, b.w, b.d) + 2.6 });      // no hole in the land behind the building
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) { const d = Math.hypot(a.box.x - b.box.x, a.box.z - b.box.z) - Math.min(a.box.w, a.box.d) - Math.min(b.box.w, b.box.d); if (d < 13) land.belts.push({ x0: a.box.x, z0: a.box.z, x1: b.box.x, z1: b.box.z, r: 0.8 * Math.min(a.box.w, a.box.d, b.box.w, b.box.d) + 3.4 }); }
  // The table has room for all of it, and a brook runs down through it into a pond, in most games.
  const edge = land.margin + 5.2, corner = (o) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => spin(o, a * (o.w ?? o.rx), b * (o.d ?? o.rz))), points = [...land.spots, ...land.lakes].flatMap(corner), box = { x0: Math.min(...points.map((q) => q.x)) - edge, x1: Math.max(...points.map((q) => q.x)) + edge, z0: Math.min(...points.map((q) => q.z)) - edge, z1: Math.max(...points.map((q) => q.z)) + edge };
  const free = (x0, x1, z0, z1, need) => { let best = null; for (let k = 0; k < 60; k++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), c = clear(land, x, z), lake = Math.min(9, ...land.lakes.map((o) => Math.hypot(x - o.x, z - o.z) - Math.max(o.rx, o.rz))); if (c < need || c > 3.4 || lake < need || (land.room && Math.abs(x) < land.room.w + need && z > land.room.z - 1)) continue; const score = Math.min(c, 2.4) + 2 * r(); if (!best || score > best.score) best = { x, z, score }; } return best; };
  let router = null; if (all.length > 2 && r() < 0.8) {
    const mid = (box.x0 + box.x1) / 2, deep = box.z1 - box.z0, way = r() < 0.5, half = (a) => (a ? [box.x0 + edge - 0.5, mid] : [mid, box.x1 - edge + 0.5]), top = free(...half(way), box.z0 + edge - 1, box.z0 + deep * 0.42, 1.3), low = free(...half(r() < 0.65 ? !way : way), box.z0 + deep * 0.6, box.z1 - edge + 0.5, 1.6), high = (q) => { let y = 0, w = 0; for (const o of land.pads) { const k = 1 / (Math.hypot(q.x - o.x, q.z - o.z) + 1) ** 3; y += o.y * k; w += k; } return y / w; };
    if (top && low) { const hot = land.pads.reduce((a, o) => (Math.hypot(o.x - top.x, o.z - top.z) < Math.hypot(a.x - top.x, a.z - top.z) ? o : a)).kind === 'gehennom', y0 = high(top) + 0.4, y1 = Math.min(high(low), y0 - 0.3) - 0.2; land.lakes.push({ ...top, turn: 0, rx: 1.1, rz: 0.9, y: y0, kind: hot ? 'lava' : 'water' }, { ...low, turn: r(), rx: 1.6 + 0.8 * r(), rz: 1.2 + 0.4 * r(), y: y1, kind: hot ? 'lava' : 'water' }); router = new Router(land, box); const brook = { ...router.find({ ...top, y: y0 }, { ...low, y: y1 }, 'brook'), hot }; land.ways.push(brook); router.along(brook); }
  }
  router ||= new Router(land, box); for (const { p, q, kind, link } of roads) { land.ways.push(router.find(p, q, kind)); if (link) link.way = land.ways.length - 1; }
  for (const w of land.ways.slice(cut)) for (const s of w.spans || []) { const [ax, ay, az] = w.pts[s.from], [bx, by, bz] = w.pts[s.to], long = Math.hypot(bx - ax, bz - az); if (bridges.some((b) => Math.hypot(b.x - (ax + bx) / 2, b.z - (az + bz) / 2) < 0.7 && Math.abs(b.long - long) < 1.5)) continue; bridges.push({ x: (ax + bx) / 2, z: (az + bz) / 2, turn: Math.atan2(-(bz - az), bx - ax), long, y0: s.foot, y1: (ay + by) / 2, lean: (by - ay) / (long || 1) }); }
  return { parts, storeys, joins, links, turrets, gates, bridges, flights, marks, land, box, start, home: home.part, top: Math.max(room?.high || 0, ...parts.map((p) => p.y1), ...turrets.map((t) => t.y1)), step, most: Math.max(0, ...storeys.map((q) => q.out)) };
}
