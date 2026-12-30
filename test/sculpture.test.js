// The finished dungeon as one piece of clay (view/sculpture): would it stand, and could it be fired?
import { describe, expect, it } from 'vitest';
import { Atlas, KINDS } from '../src/game/atlas.js';
import { dungeonOf } from '../src/game/whole.js';
import { BUILDS } from '../src/view/sculpture/builds.js';
import { BACK, EIGHT, FRONT, HALF, HIGH, dug, layoutOf, px, pz } from '../src/view/sculpture/layout.js';
import { within } from '../src/view/sculpture/halves.js';
import { pack } from '../src/view/sculpture/dough.js';
import { NAMES, highOf } from '../src/view/sculpture/marks.js';
import { HALLS } from '../src/view/sculpture/halls/index.js';
import { TURRET, cut, restOf } from '../src/view/sculpture/rest.js';
import { TALES, groundAt, offOf, talesAt } from '../src/view/sculpture/scenes.js';
import { bend, floorAt, onLane, placeOf, unbend } from '../src/view/sculpture/slabs.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { SOLE, away, clear, ground } from '../src/view/sculpture/land.js';
import { SHELLS } from '../src/view/sculpture/shells.js';
import { STYLES, shellOf, styleOf } from '../src/view/sculpture/styles.js';
import { COLS } from '../src/protocol.js';
import { SIZE } from '../src/view/tablet.js';
import { GAMES, dungeon } from './dungeon.js';

const ROOM = { high: 8, front: 5.8, back: -6, wide: 5.6, deeds: 4, land: HALLS.wizard.land };
const made = Object.fromEntries(Object.entries(GAMES).map(([name, how]) => { const g = dungeon(how), whole = dungeonOf(g); return [name, { ...g, whole, layout: layoutOf(whole, g.atlas), roomy: layoutOf(whole, g.atlas, g.atlas.seed, ROOM) }]; })), each = Object.entries(made), near = (a, b) => Math.abs(a - b) < 1e-6;

describe('the ways it is built', () => {
  it('has three insides and three outsides for every part of the dungeon', () => { for (const all of [STYLES, SHELLS]) { expect(Object.keys(all).length).toBe(15); for (const list of Object.values(all)) expect(list.length).toBe(3); } });
  it('uses all of them, and always the same ones for the same game', () => { for (const of of [styleOf, shellOf]) { const seen = new Set(); for (let g = 0; g < 60; g++) { const k = of({ seed: 5 }, g); seen.add(k); expect(of({ seed: 5 }, g)).toBe(k); } expect([...seen].sort()).toEqual([0, 1, 2]); } });
  it('cuts its floors as wide and deep as the slabs are', () => { expect(HALF).toBeCloseTo(SIZE.x1, 2); expect(BACK).toBeCloseTo(SIZE.z0, 2); expect(FRONT).toBeCloseTo(SIZE.z1, 2); });
});

// The same dungeon, as different games would have it.
const SEEDS = [1, 77, 4242, 90125], others = ['whole', 'falls'].flatMap((n) => SEEDS.map((s) => [`${n} (${s})`, { ...made[n], layout: layoutOf(made[n].whole, made[n].atlas, s), roomy: layoutOf(made[n].whole, made[n].atlas, s, ROOM) }]));
const spin = (o, u, v) => [o.x + u * Math.cos(o.turn) + v * Math.sin(o.turn), o.z - u * Math.sin(o.turn) + v * Math.cos(o.turn)], shape = (l) => l.parts.map((p) => `${p.build}${p.storeys.length}@${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(' '), MID = (BACK + FRONT) / 2;

describe('the diorama', () => {
  const { whole, atlas } = made.whole;
  it('is always the same one for the same game', () => { for (const s of SEEDS) { const [a, b] = [0, 1].map(() => layoutOf(whole, atlas, s, ROOM)); expect(shape(a)).toBe(shape(b)); expect(JSON.stringify(a.land)).toBe(JSON.stringify(b.land)); expect(JSON.stringify(restOf(a))).toBe(JSON.stringify(restOf(b))); } }, 40000);
  it('is another one for another game, and uses every way there is to build', () => { const g = made.middle, all = Array.from({ length: 16 }, (_, k) => layoutOf(g.whole, g.atlas, 1000 + k * 7919)), some = [0, 1, 2].map((k) => layoutOf(whole, atlas, 50 + k)), used = new Set([...all, ...some].flatMap((l) => l.parts.map((p) => p.build))); expect(new Set(all.map(shape)).size).toBe(all.length); expect(new Set(all.map((l) => l.parts.map((p) => p.build).join())).size).toBeGreaterThan(13); for (const name of Object.keys(BUILDS)) if (name !== 'clouds' || whole.sky.length) expect([...used], name).toContain(name); });
});

describe('the tales', () => {
  it('has three for every kind of level, and what each is about', () => { for (const [kind, list] of Object.entries(TALES)) { expect(new Set(list.map((t) => t.name)).size, kind).toBe(3); for (const t of list) expect(NAMES).toContain(t.mark); } expect(new Set(Object.values(TALES).flat().map((t) => t.mark)).size).toBe(NAMES.length); });
  it('are made of whole clay that stands on its own foot', () => { for (const name of NAMES) for (const q of [0, 1]) { const { clay } = cut({ what: 'mark', name, seed: 5, y0: 0 }, q); let lo = 9, hi = -9; for (let i = 0; i < clay.position.length; i += 3) { expect(Number.isFinite(clay.position[i] + clay.position[i + 1] + clay.position[i + 2] + clay.normal[i])).toBe(true); lo = Math.min(lo, clay.position[i + 1]); hi = Math.max(hi, clay.position[i + 1]); } expect(lo, name).toBeLessThan(0.36); expect(hi, name).toBeLessThan(0.4 + highOf(name) + 0.6); } }, 20000);
  it('changes the land only near where it is told, and never all at once before everything was won', () => { const { land, box } = made.whole.roomy; let whole = 0, some = 0, all = 0; for (let x = box.x0; x < box.x1; x += 2) for (let z = box.z0; z < box.z1; z += 2) { const sum = talesAt(land.regions, x, z).reduce((a, q) => a + q[1], 0); expect(sum).toBeLessThan(1 + 1e-9); all++; if (sum === 0) whole++; else if (sum < 0.98) some++; const g = groundAt(land, x, z); for (const v of [...g.rock, ...g.top]) expect(v >= 0 && v <= 1).toBe(true); } expect(whole / all).toBeGreaterThan(0.1); expect(some).toBeGreaterThan(20); });
});

describe.each([...each, ...others])('a %s game', (_, { atlas, whole, layout, roomy }) => {
  const { parts, storeys, joins, land } = layout, real = storeys.filter((s) => !s.raw), both = [layout, roomy];
  it('has every level that was seen, once', () => { for (const l of both) expect(l.storeys.filter((s) => !s.raw && !s.twin).map((s) => s.level).sort((a, b) => a - b)).toEqual([...atlas.levels.keys()].sort((a, b) => a - b)); });
  it('knows where every floor is that the hero passed', () => { const all = storeys.flatMap((s) => [...s.floors, ...s.past]); expect(all.length).toBe(whole.floors.length + whole.sky.length); expect(new Set(all).size).toBe(all.length); });
  it('has its piles in one piece, and never higher than a wall of clay can be', () => { for (const l of both) for (const p of l.parts) { if (p.storeys[0].open) continue; for (const s of p.storeys) expect(near(s.y0, s.below ? s.below.y1 : p.y)).toBe(true); expect(p.y1 - p.y).toBeLessThanOrEqual(EIGHT * HIGH + 1e-6); } });
  it('has firm level ground under all of it', () => { for (const { land: at } of both) { const keep = new Map(); for (const o of at.spots) if (!o.slab) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const [x, z] = spin(o, u * o.w * 0.99, v * o.d * 0.99); if (away(o, x, z) > 0 || at.spots.some((q) => q !== o && away(q, x, z) < 0.4)) continue; const g = ground(at, x, z, keep); expect(g.y).toBeLessThan(o.y + 0.001); expect(g.y).toBeGreaterThan(o.y - 0.12); expect(g.wet).toBe(0); expect(g.fall).toBeLessThan(0.05); } } });
  it('works its slabs into the land: the ground is pressed up over the edges of each, and covers nothing that was dug', () => {
    for (const l of both) for (const s of l.storeys) if (s.open && !s.part.sky) { const keep = new Map(), other = l.land.spots.filter((o) => !o.slab || o.slab.id !== s.id), place = (u, v) => { const [x, z] = bend(s.k, u, v); return spin(s.at, x, z); }; s.squares.forEach((k, c) => { if (!k || c % 3) return; const [u, v] = placeOf(c), [x, z] = place(u, v); if (other.some((o) => away(o, x, z) < 0.15)) return; expect(ground(l.land, x, z, keep).y).toBeLessThan(floorAt(s, u, v) - 0.1); }); let over = 0, all = 0; for (let i = 0; i < 40; i++) { const u = ((i + 0.5) / 20 - 1) * HALF * (i % 2 ? 0.99 : 0.96), v = i % 4 < 2 ? BACK + 0.03 : FRONT - 0.03, [x, z] = place(u, v); if (other.some((o) => away(o, x, z) < 0.3) || onLane(s.lanes, u, v) < 0.35) continue; all++; const y = ground(l.land, x, z, keep).y; expect(y).toBeGreaterThan(s.F - 0.7); if (y > floorAt(s, u, v) + 0.1) over++; } if (all > 12) expect(over / all).toBeGreaterThan(0.4); } expect(restOf(layout).filter((o) => o.what === 'clouds').length).toBe(storeys.filter((s) => s.part.sky).length);
  });
  it('bends a slab and finds its places again', () => { for (const s of storeys) if (s.open) for (const u of [-4, -1, 0, 3]) for (const v of [-1.1, 0.5]) { const [x, z] = bend(s.k, u, v), q = unbend(s.k, x, z); expect(q[0]).toBeCloseTo(u, 6); expect(q[1]).toBeCloseTo(v, 6); } });
  it('has a way from every floor to the next that begins and ends at the holes that lead there', () => {
    const DOWN = ['down', 'branch down', 'portal'].map((n) => KINDS.indexOf(n)), UP = ['up', 'branch up', 'portal'].map((n) => KINDS.indexOf(n)); for (const l of both) {
      const real = l.storeys.filter((s) => !s.raw), head = (s) => s.twin || s, tied = (a, b) => head(a) === head(b) || l.links.some((q) => (head(q.from) === head(a) && head(q.to) === head(b)) || (head(q.from) === head(b) && head(q.to) === head(a))); for (const p of l.parts) for (let k = 1; k < p.storeys.length; k++) expect(tied(p.storeys[k - 1], p.storeys[k])).toBe(true); for (const j of l.joins) expect(tied(j.from, j.to), `${j.from.id} to ${j.to.id}`).toBe(true);
      // Nothing is left out: from any floor one can walk to any other.
      const seen = new Set([l.storeys[0]]), todo = [l.storeys[0]]; while (todo.length) { const s = todo.pop(); for (const q of l.links) for (const [a, b] of [[q.from, q.to], [q.to, q.from]]) if (a === s && !seen.has(b)) { seen.add(b); todo.push(b); } } expect(seen.size).toBe(l.storeys.length);
      for (const s of real) for (const lane of s.lanes) { expect(lane.pts.length).toBeGreaterThan(1); if (lane.hole === null) { const known = [...DOWN, ...UP].filter((k) => s.squares.includes(k)); expect(known.length).toBeLessThan(6); continue; } expect([...DOWN, ...UP]).toContain(s.squares[lane.hole]); const [u, v] = placeOf(lane.hole); expect(Math.hypot(lane.pts[0][0] - u, lane.pts[0][1] - v)).toBeLessThan(0.01); }
      for (const q of l.links) if (q.way !== undefined) { const w = l.land.ways[q.way], ends = [w.pts[0], w.pts.at(-1)]; for (const s of [q.from, q.to]) expect(Math.min(...ends.map((e) => away(s.part.box, e[0], e[2])))).toBeLessThan(2.6); }
    }
  });
  it('tells a tale beside the levels that the land of the class has not come to, which stands in the way of nothing', () => { for (const l of both) { const told = l.land.regions.filter((g) => !g.claim && !(l === roomy && offOf(l.land.regions[0].from[0], g.from[0].x, g.from[0].z) < 0.5)); expect(l.marks.length).toBeGreaterThan(told.length * 0.6 - 0.5); for (const m of l.marks) { for (const s of l.storeys) expect(away({ ...s.at, w: s.wide, d: 1.2 }, m.x, m.z)).toBeGreaterThan(m.r * 0.72); for (const o of [...l.turrets, ...l.marks.filter((q) => q !== m)]) expect(Math.hypot(o.x - m.x, o.z - m.z)).toBeGreaterThan(m.r); if (l === roomy) expect(m.z > ROOM.front && Math.abs(m.x) < ROOM.wide + m.r).toBe(false); expect(ground(l.land, m.x, m.z).y).toBeCloseTo(m.y, 0); } } });
  it('never has two things in one place', () => { for (const l of both) for (const a of l.storeys) for (const b of l.storeys) { if (a.id >= b.id || (a.part === b.part && !a.open)) continue; const box = { ...b.at, w: b.wide, d: 1.2 }, m = spin(b.at, 0, MID); box.x = m[0]; box.z = m[1]; for (const u of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) for (const v of [-1, 0, 1]) expect(away(box, ...spin(a.at, u * a.wide, MID + v * 1.2))).toBeGreaterThan(0.05); } });
  it('keeps the building with the treasure in the middle, with nothing before it and nothing in it', () => {
    const { home } = roomy; expect(home.main).toBe(true); const before = (x, z, wide = 0) => z > ROOM.back && Math.abs(x) - wide < ROOM.wide; for (const s of roomy.storeys) expect(before(s.at.x, s.at.z, s.wide)).toBe(false); for (const o of [...roomy.turrets, ...roomy.gates]) expect(before(o.x, o.z, 1)).toBe(false);
    for (let x = -ROOM.wide; x <= ROOM.wide; x += 0.4) for (let z = ROOM.back; z < ROOM.front + 8; z += 0.5) { const { y } = ground(roomy.land, x, z); if (z < ROOM.front && away(roomy.land.spots.find((o) => o.room), x, z) > 0) continue; expect(y).toBeLessThan(0.45); if (z < ROOM.front && Math.abs(x) < ROOM.wide - 2) expect(Math.abs(y)).toBeLessThan(0.1); }
  });
  it('has water that runs only downhill', () => { for (const l of both) { for (const w of l.land.ways) if (w.kind === 'brook') for (let i = 1; i < w.pts.length; i++) { expect(w.pts[i][1]).toBeLessThan(w.pts[i - 1][1]); } } });
  it('has the whole of the table inside its box', () => { for (const l of both) { const { x0, x1, z0, z1 } = l.box, keep = new Map(); for (let k = 0; k <= 60; k++) { const x = x0 + ((x1 - x0) * k) / 60, z = z0 + ((z1 - z0) * k) / 60; for (const [a, b] of [[x, z0], [x, z1], [x0, z], [x1, z]]) expect(ground(l.land, a, b, keep).out).toBe(true); } } });
  it('keeps the floors of the main dungeon in order', () => { const rows = parts.filter((p) => p.main).flatMap((p) => p.storeys.flatMap((s) => [...s.past.filter((f) => f.row < s.floors[0].row), ...s.floors, ...s.past.filter((f) => f.row > s.floors[0].row)].map((f) => f.row))); expect(rows).toEqual([...rows].sort((a, b) => a - b)); });
  it('has three posts under every ceiling, and none of them in a room', () => { for (const s of real) { if (s.open) continue; expect(s.posts.length).toBe(3); for (const h of s.posts) { expect(h.free).toBeGreaterThan(0.05); if (!h.rim) for (let a = 0; a < 12; a++) expect(dug(s, h.x + Math.cos(a) * h.free, h.z + Math.sin(a) * h.free)).toBe(false); expect(Math.abs(h.x)).toBeLessThan(s.wide); expect(h.z).toBeLessThan(FRONT); } } });
  it('puts its posts nearly over one another', () => { for (const p of parts) for (const s of p.storeys) { const { below } = s; if (!s.open && !s.raw && below && !below.raw) s.posts.forEach((h, i) => expect(Math.abs(h.x - below.posts[i].x)).toBeLessThan(1.45)); } });
  it('joins floors that lie one on the other by stairs that begin at a way down and end on a floor', () => {
    const down = KINDS.indexOf('down'); for (const s of real) { const over = s.above; if (!s.stairs) continue; expect(over.level).not.toBe(s.level); const [x, y] = s.stairs.from; expect(over.squares[y * COLS + x]).toBe(down); expect(Math.abs(px(x))).toBeLessThan(s.wide); expect(dug(s, px(s.stairs.to[0]), pz(s.stairs.to[1]))).toBe(true); }
  });
  it('cuts every level of a tower in two, with a door to the turret wherever something was cut through', () => { for (const l of both) for (const s of l.storeys) {
    expect(!!s.half).toBe(!s.open && !s.raw); if (!s.half) continue; const { half, other, part } = s, room = part.turret.doors.filter((d) => d.y === s.F && d.side === -half.cut), mine = (s.doors || []).filter((d) => d.side === half.cut); expect(other.other).toBe(s); expect(other.level).toBe(s.level); expect(half.many + other.half.many).toBe(COLS); expect(s.squares.filter(Boolean).length).toBeGreaterThanOrEqual(s.whole.filter((k, i) => k && within(half, i % COLS)).length);
    for (const y of half.doors) expect(mine.some((d) => near(d.z, pz(y)))).toBe(true); if ([s, other].every((o) => o.squares.some(Boolean))) { expect(mine.length).toBeGreaterThan(0); expect(room.length).toBe(1); }
  } });
  it('has no tower that looks like a rack: four floors at most, none wider than two thirds of a level', () => { for (const l of both) for (const s of l.storeys) if (s.half) { expect(s.rank).toBeLessThan(6); expect(s.wide / HALF).toBeLessThan(2 / 3); let n = 0; for (let o = s; o; o = o.below) if (!o.raw) n++; expect(n).toBeLessThanOrEqual(4); } });
  it('has its roads on the ground, or on a bridge', () => { for (const l of both) for (const w of l.land.ways) { if (w.kind === 'brook') continue; for (const [i, p] of w.pts.entries()) { if (p[3]) { expect(w.spans.some((s) => i > s.from && i < s.to)).toBe(true); continue; } if (clear(l.land, p[0], p[2]) < 0.3 || l.land.ways.some((o) => o !== w && o.pts.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 1.8))) continue; const g = ground(l.land, p[0], p[2]); expect(Math.abs(g.y - p[1])).toBeLessThan(0.4); expect(g.wet).toBe(0); } } for (const b of layout.bridges) expect(b.y1).toBeGreaterThan(b.y0 - 0.2); });
  it('never has the same outside on two floors in a row', () => { for (const b of storeys) { const a = b.above; if (a && !a.raw && !b.raw && a.theme.kind === b.theme.kind) expect(a.outside).not.toBe(b.outside); } });
  it('leans in by no more than clay can bear', () => { for (const s of storeys) expect(s.out).toBeLessThanOrEqual(0.4); expect(joins.every((j) => j.from.part !== j.to.part)).toBe(true); expect(SOLE).toBeGreaterThan(1); });
});

describe('a game with few maps', () => {
  // A link leaves out maps it has no room for. NetHack's list still tells of those levels.
  const { whole, atlas } = made.whole, only = (keep) => new Atlas({ seed: 5, levels: [...atlas.levels.values()].filter(keep) }), cases = { 'no map of any branch': (l) => l.style === 'main', 'the maps of one branch alone': (l) => l.style === 'mines', 'one map': (l) => l.level === 9, 'none at all': () => false };
  for (const [name, keep] of Object.entries(cases)) it(`still stands with ${name}`, () => {
    const few = only(keep), l = layoutOf(whole, few, 5, ROOM); expect(l.storeys.filter((s) => !s.raw && !s.twin).length).toBe([...few.levels.values()].filter((o) => whole.floors.concat(whole.sky).some((f) => f.level === o.level)).length); expect(l.storeys.flatMap((s) => [...s.floors, ...s.past]).length).toBe(whole.floors.length + whole.sky.length);
    for (const job of [...l.storeys.filter((s) => s.raw).map((s) => jobOf(l, s)), ...restOf(l).filter((j) => /turret|deck|crag/.test(j.what))]) for (const p of Object.values(cut(job, 0))) if (p) for (let i = 0; i < p.position.length; i += 7) if (!Number.isFinite(p.position[i])) throw new Error(`${job.what || 'floor'} has a hole in it`);
  }, 40000);
});

describe('the clay', () => {
  const layout = made.whole.roomy, jobs = [...layout.storeys.map((s) => jobOf(layout, s)), ...restOf(layout)], whole = (p) => { for (const a of ['position', 'normal', 'color', 'lamp']) if (!p[a].every(Number.isFinite)) return `${a} is not a number`; let most = 0; for (const i of p.index) if (i > most) most = i; return most < p.lamp.length ? '' : 'a corner is missing'; };
  it('is all there, and stays where its floor is', () => { for (const job of jobs) for (const p of Object.values(cut(job, 0))) { if (!p.index.length) continue; if (job.what === 'mark') continue; expect(whole(p), job.what || job.theme.kind).toBe(''); let lo = 1e9, hi = -1e9, side = 0; for (let i = 0; i < p.position.length; i += 3) { side = Math.max(side, Math.abs(p.position[i])); lo = Math.min(lo, p.position[i + 1]); hi = Math.max(hi, p.position[i + 1]); } const y0 = job.F ?? job.y0; expect(lo, job.what || (job.open ? 'open' : 'pile')).toBeGreaterThan(y0 - 0.7 - Math.abs(job.lean || 0) * ((job.long || 0) + 0.3)); expect(hi).toBeLessThan(job.y1 + (job.what === 'turret' ? TURRET.spire + 0.3 : 1)); if (!job.box) expect(side).toBeLessThan(Math.max(8.5, ...(job.what ? job.half || [] : []))); } }, 30000);
  it('can be cut in every way there is, finer as well', () => { const s = layout.storeys.find((q) => !q.raw && q.stairs), one = jobOf(layout, s); for (const [kind, list] of Object.entries(STYLES)) for (let k = 0; k < 3; k++) for (const p of Object.values(cut({ ...one, inside: k, outside: k, theme: { ...one.theme, kind } }, k ? 0 : 1))) expect(whole(p), `${kind} ${list[k].name}`).toBe(''); }, 30000);
  it('has stairs that are one square wide', () => { const s = layout.storeys.find((q) => q.stairs && Math.abs(q.stairs.from[0] - q.stairs.to[0]) > 6); expect(s.way[1] - s.way[0]).toBeGreaterThan(0.6); });
  it('is packed small without a change anybody could see', () => { const p = cut(jobOf(layout, layout.storeys[0]), 0).clay, q = pack(p); for (let i = 0; i < 300; i += 7) { expect(q.normal[i * 4] / 32767).toBeCloseTo(p.normal[i * 3], 3); expect(q.color[i * 4 + 1] / 65535).toBeCloseTo(p.color[i * 3 + 1], 3); } });
});
