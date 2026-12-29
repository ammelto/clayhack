// The finished dungeon as one piece of clay (view/sculpture): would it stand, and could it be fired?
import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/game/atlas.js';
import { dungeonOf } from '../src/game/whole.js';
import { BACK, EIGHT, FRONT, HALF, HIGH, REACH, SPAN, dug, layoutOf, px, pz } from '../src/view/sculpture/layout.js';
import { pack } from '../src/view/sculpture/dough.js';
import { TURRET, cut, restOf } from '../src/view/sculpture/rest.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { RISE, broad, brook, clear, ground, growth, off, place, pools, water } from '../src/view/sculpture/land.js';
import { SHELLS } from '../src/view/sculpture/shells.js';
import { STYLES, shellOf, styleOf } from '../src/view/sculpture/styles.js';
import { COLS } from '../src/protocol.js';
import { SIZE } from '../src/view/tablet.js';
import { GAMES, dungeon } from './dungeon.js';

const ROOM = { high: 4.5, front: 6.5, wide: 5.4, base: 1.4 };
const made = Object.fromEntries(Object.entries(GAMES).map(([name, how]) => { const g = dungeon(how), whole = dungeonOf(g); return [name, { ...g, whole, layout: layoutOf(whole, g.atlas), roomy: layoutOf(whole, g.atlas, g.atlas.seed, ROOM) }]; })), each = Object.entries(made), near = (a, b) => Math.abs(a - b) < 1e-6;

describe('the ways it is built', () => {
  it('has three insides and three outsides for every part of the dungeon', () => { for (const all of [STYLES, SHELLS]) { expect(Object.keys(all).length).toBe(15); for (const list of Object.values(all)) expect(list.length).toBe(3); } });
  it('uses all of them, and always the same ones for the same game', () => { for (const of of [styleOf, shellOf]) { const seen = new Set(); for (let g = 0; g < 60; g++) { const k = of({ seed: 5 }, g); seen.add(k); expect(of({ seed: 5 }, g)).toBe(k); } expect([...seen].sort()).toEqual([0, 1, 2]); } });
  it('cuts its floors as wide and deep as the slabs are', () => { expect(HALF).toBeCloseTo(SIZE.x1, 2); expect(BACK).toBeCloseTo(SIZE.z0, 2); expect(FRONT).toBeCloseTo(SIZE.z1, 2); });
});

describe.each(each)('a %s game', (_, { atlas, whole, layout, roomy }) => {
  const { parts, storeys, turrets, bridges, joins, land } = layout, real = storeys.filter((s) => !s.raw);
  it('has every level that was seen, once', () => { expect(real.map((s) => s.level).sort((a, b) => a - b)).toEqual([...atlas.levels.keys()].sort((a, b) => a - b)); });
  it('stands on its terrace, and every floor on the one below it', () => {
    for (const p of parts) { expect(near(p.on, p.row * RISE)).toBe(true); expect(near(p.y0, p.sky ? p.on + 1.15 : p.on)).toBe(true); expect(near(p.storeys.at(-1).y0, p.y0)).toBe(true); for (const [k, s] of p.storeys.entries()) { expect(s.y1 - s.y0).toBeGreaterThan(0); if (p.storeys[k + 1]) expect(near(s.y0, p.storeys[k + 1].y1)).toBe(true); } } expect(restOf(layout).filter((o) => o.what === 'clouds').length).toBe(parts.filter((p) => p.sky).length);
  });
  it('has firm level ground under all of it', () => { for (const o of land.spots) for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) { const g = ground(land, o.x + u * o.w * Math.cos(o.turn) + v * o.d * Math.sin(o.turn), o.z - u * o.w * Math.sin(o.turn) + v * o.d * Math.cos(o.turn)); expect(g.y).toBeLessThan(o.y + 0.001); expect(g.y).toBeGreaterThan(o.y - 0.1); expect(g.wet).toBe(0); } });
  it('never has two things in one place', () => { const set = new Set(parts.map((p) => `${p.row},${p.col}`)); expect(set.size).toBe(parts.length); });
  it('keeps the treasure room in the middle of the front, with nothing before it', () => { const at = roomy.parts.filter((p) => p.room); expect(at.length).toBe(1); expect([at[0].row, at[0].col, at[0].on]).toEqual([0, 0, ROOM.high]); expect(at[0].x).toBeCloseTo(0, 6); for (const o of growth(roomy.land)) expect(o.z > 0 && Math.abs(o.x) < ROOM.wide).toBe(false); for (const p of roomy.parts) expect(p.row).toBeGreaterThanOrEqual(0); });
  it('has a brook that runs only downhill, in its bed, and dry ground beside it', () => {
    const [spring, pond] = pools(land); let last = 1e9; for (let w = spring.w + spring.r * 0.9; w > pond.w - pond.r * 0.9; w -= 0.1) { const [x, z] = place(brook(land, w), w), y = water(land, x, z); expect(y).toBeLessThan(last + 1e-6); last = y; expect(y).toBeGreaterThan(ground(land, x, z).y); expect(broad(land, w)).toBeGreaterThan(0); }
    for (const o of growth(land)) { const g = ground(land, o.x, o.z); expect(g.wet).toBe(0); expect(g.out).toBe(false); expect(near(g.y, o.y)).toBe(true); expect(clear(land, o.x, o.z)).toBeGreaterThan(0.2); expect(off(land, g.s, g.w)).toBeGreaterThan(0.7); }
  });
  it('is never higher than a wall of clay can be, and goes wide instead', () => { for (const p of parts) expect(p.y1 - p.y0).toBeLessThanOrEqual(EIGHT * HIGH + 1e-6); const own = parts.filter((p) => p.main), high = own.reduce((a, p) => a + p.y1 - p.y0, 0); expect(own.length).toBeLessThanOrEqual(Math.ceil(high / (EIGHT * HIGH)) + 2); });
  it('keeps the floors of the main dungeon in order', () => { const rows = parts.filter((p) => p.main).flatMap((p) => p.storeys.flatMap((s) => s.floors.map((f) => f.row))); expect(rows).toEqual([...rows].sort((a, b) => a - b)); });
  it('has five posts under every ceiling, and none of them in a room', () => { for (const s of real) { expect(s.posts.length).toBe(5); for (const h of s.posts) { expect(h.free).toBeGreaterThan(0.05); if (!h.rim) for (let a = 0; a < 12; a++) expect(dug(s, h.x + Math.cos(a) * h.free, h.z + Math.sin(a) * h.free)).toBe(false); expect(Math.abs(h.x)).toBeLessThan(HALF); expect(h.z).toBeLessThan(FRONT); } } });
  it('puts its posts nearly over one another', () => { for (const p of parts) for (const [k, s] of p.storeys.entries()) { const below = p.storeys[k + 1]; if (!s.raw && below && !below.raw) s.posts.forEach((h, i) => expect(Math.abs(h.x - below.posts[i].x)).toBeLessThan(1.45)); } });
  it('joins floors that lie one on the other by stairs that begin at a way down and end on a floor', () => {
    const down = KINDS.indexOf('down'); for (const s of real) { const over = s.part.storeys[s.i - 1], ways = over && !over.raw && !s.part.sky && over.squares.includes(down); expect(!!s.stairs).toBe(!!ways); if (!s.stairs) continue; const [x, y] = s.stairs.from; expect(over.squares[y * COLS + x]).toBe(down); expect(dug(s, px(s.stairs.to[0]), pz(s.stairs.to[1]))).toBe(true); }
  });
  it('has a turret at the end of each section where a way goes on, and touches it', () => { for (const t of turrets) { expect(t.by.length).toBeGreaterThan(0); for (const p of t.by) { expect(near(t.y0, p.row * RISE)).toBe(true); expect(Math.min(...[-1, 1].map((side) => Math.hypot(p.x + side * (HALF + REACH) * Math.cos(p.turn) - t.x, p.z - side * (HALF + REACH) * Math.sin(p.turn) - t.z)))).toBeLessThan(TURRET.rx); } } });
  it('has a way between floors wherever the dungeon has one, all of it on something', () => {
    expect(joins.length).toBeGreaterThanOrEqual(Math.max(whole.joins.length, parts.filter((p) => p.main).length - 1)); const touch = (p) => turrets.filter((t) => t.by.includes(p));
    for (const j of joins) {
      const a = j.from.part.n, b = j.to.part.n, on = Math.sign(b - a); expect(j.from.doors.length).toBeGreaterThan(0); expect(j.to.doors.length).toBeGreaterThan(0); if (j.kind === 'portal') continue;
      // Through the turrets on the way, over a bridge from one terrace to another, and over the roof of each section between.
      for (let k = a; k !== b; k += on) { const p = parts[k], q = parts[k + on], one = turrets.find((t) => t.by.includes(p) && t.by.includes(q)); if (p.row === q.row) expect(one.doors.length).toBeGreaterThan(1); else { expect(one).toBeUndefined(); const br = bridges.find((o) => near(o.y1, Math.max(p.row, q.row) * RISE)); expect(br).toBeDefined(); for (const r of [p, q]) expect(touch(r).some((t) => t.doors.some((d) => near(d.y, br.y1) && (d.side === 0 || d.side === 2)))).toBe(true); } if (k + on !== b) { expect(q.walk).toBe(true); expect(q.lawn).toBeFalsy(); expect(q.sky).toBe(false); } }
    } for (const t of turrets) for (const d of t.doors) { expect(d.y).toBeLessThan(t.y1 - 1); expect(d.y).toBeGreaterThan(t.y0 - 1e-6); }
  });
  it('never has the same outside on two floors in a row', () => { for (const p of parts) for (let k = 1; k < p.storeys.length; k++) { const [a, b] = [p.storeys[k - 1], p.storeys[k]]; if (!a.raw && !b.raw && a.theme.kind === b.theme.kind) expect(a.outside).not.toBe(b.outside); } });
  it('leans in by no more than clay can bear', () => { for (const s of storeys) expect(s.out).toBeLessThanOrEqual(0.4); });
});

describe('the clay', () => {
  const layout = made.whole.roomy, jobs = [...layout.storeys.map((s) => jobOf(layout, s)), ...restOf(layout)], whole = (p) => { for (const a of ['position', 'normal', 'color', 'lamp']) if (!p[a].every(Number.isFinite)) return `${a} is not a number`; let most = 0; for (const i of p.index) if (i > most) most = i; return most < p.lamp.length ? '' : 'a corner is missing'; };
  it('is all there, and stays where its floor is', () => { for (const job of jobs) for (const p of Object.values(cut(job, 0))) { if (!p.index.length) continue; expect(whole(p), job.what || job.theme.kind).toBe(''); let lo = 1e9, hi = -1e9, side = 0; for (let i = 0; i < p.position.length; i += 3) { side = Math.max(side, Math.abs(p.position[i])); lo = Math.min(lo, p.position[i + 1]); hi = Math.max(hi, p.position[i + 1]); } const y0 = job.F ?? job.y0; expect(lo).toBeGreaterThan(y0 - 0.65); expect(hi).toBeLessThan(job.y1 + (job.what === 'turret' ? TURRET.spire + 0.3 : 1)); if (!job.box) expect(side).toBeLessThan(SPAN / 2 + 2.5); } }, 30000);
  it('can be cut in every way there is, finer as well', () => { const s = layout.storeys.find((q) => !q.raw && q.stairs), one = jobOf(layout, s); for (const [kind, list] of Object.entries(STYLES)) for (let k = 0; k < 3; k++) for (const p of Object.values(cut({ ...one, inside: k, outside: k, theme: { ...one.theme, kind } }, k ? 0 : 1))) expect(whole(p), `${kind} ${list[k].name}`).toBe(''); }, 30000);
  it('has stairs that are one square wide', () => { const s = layout.storeys.find((q) => q.stairs && Math.abs(q.stairs.from[0] - q.stairs.to[0]) > 15); expect(s.way[1] - s.way[0]).toBeGreaterThan(1); });
  it('is packed small without a change anybody could see', () => { const p = cut(jobOf(layout, layout.storeys[0]), 0).clay, q = pack(p); for (let i = 0; i < 300; i += 7) { expect(q.normal[i * 4] / 32767).toBeCloseTo(p.normal[i * 3], 3); expect(q.color[i * 4 + 1] / 65535).toBeCloseTo(p.color[i * 3 + 1], 3); } });
});
