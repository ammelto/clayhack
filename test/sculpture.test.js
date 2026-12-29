// The finished dungeon as one piece of clay (view/sculpture): would it stand, and could it be fired?
import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/game/atlas.js';
import { dungeonOf } from '../src/game/whole.js';
import { BACK, FRONT, HALF, REACH, SPAN, dug, layoutOf, px, pz } from '../src/view/sculpture/layout.js';
import { pack } from '../src/view/sculpture/dough.js';
import { cut, jobOf, restOf } from '../src/view/sculpture/storey.js';
import { SHELLS } from '../src/view/sculpture/shells.js';
import { STYLES, shellOf, styleOf } from '../src/view/sculpture/styles.js';
import { COLS } from '../src/protocol.js';
import { SIZE } from '../src/view/tablet.js';
import { GAMES, dungeon } from './dungeon.js';

const made = Object.fromEntries(Object.entries(GAMES).map(([name, how]) => { const g = dungeon(how), whole = dungeonOf(g); return [name, { ...g, whole, layout: layoutOf(whole, g.atlas) }]; })), each = Object.entries(made), near = (a, b) => Math.abs(a - b) < 1e-6;

describe('the ways it is built', () => {
  it('has three insides and three outsides for every part of the dungeon', () => { for (const all of [STYLES, SHELLS]) { expect(Object.keys(all).length).toBe(15); for (const list of Object.values(all)) expect(list.length).toBe(3); } });
  it('uses all of them, and always the same ones for the same game', () => { for (const of of [styleOf, shellOf]) { const seen = new Set(); for (let g = 0; g < 60; g++) { const k = of({ seed: 5 }, g); seen.add(k); expect(of({ seed: 5 }, g)).toBe(k); } expect([...seen].sort()).toEqual([0, 1, 2]); } });
  it('cuts its floors as wide and deep as the slabs are', () => { expect(HALF).toBeCloseTo(SIZE.x1, 2); expect(BACK).toBeCloseTo(SIZE.z0, 2); expect(FRONT).toBeCloseTo(SIZE.z1, 2); });
});

describe.each(each)('a %s game', (_, { atlas, whole, layout }) => {
  const { parts, storeys, joins, ground } = layout, real = storeys.filter((s) => !s.raw);
  it('has every level that was seen, once', () => { expect(real.map((s) => s.level).sort((a, b) => a - b)).toEqual([...atlas.levels.keys()].sort((a, b) => a - b)); });
  it('stands on the ground, and every floor on the one below it', () => {
    for (const p of parts) { for (const [k, s] of p.storeys.entries()) { expect(s.y1 - s.y0).toBeGreaterThan(0); if (p.storeys[k + 1]) expect(near(s.y0, p.storeys[k + 1].y1)).toBe(true); } const under = parts.filter((q) => q !== p && q.col === p.col); expect(near(p.on, ground) || under.some((q) => near(q.y1, p.on)) || (p.sky && near(p.on, layout.lawn))).toBe(true); expect(p.on).toBeLessThanOrEqual(p.y0 + 1e-6); }
    // Whatever is between a tower and what it stands on is filled with legs or clouds, without a gap.
    for (const p of parts) if (p.y0 - p.on > 0.01) { const legs = restOf(layout).filter((o) => /leg|clouds/.test(o.what) && o.x === p.x && o.y1 <= p.y0 + 1e-6 && o.y0 >= p.on - 1e-6).sort((a, b) => a.y0 - b.y0); expect(near(legs[0].y0, p.on)).toBe(true); expect(near(legs.at(-1).y1, p.y0)).toBe(true); for (let k = 1; k < legs.length; k++) expect(near(legs[k].y0, legs[k - 1].y1)).toBe(true); }
  });
  it('has five posts under every ceiling, and none of them in a room', () => { for (const s of real) { expect(s.posts.length).toBe(5); for (const h of s.posts) { expect(h.free).toBeGreaterThan(0.05); if (!h.rim) for (let a = 0; a < 12; a++) expect(dug(s, h.x + Math.cos(a) * h.free, h.z + Math.sin(a) * h.free)).toBe(false); expect(Math.abs(h.x)).toBeLessThan(HALF); expect(h.z).toBeLessThan(FRONT); } } });
  it('puts its posts nearly over one another', () => { for (const p of parts) for (const [k, s] of p.storeys.entries()) { const below = p.storeys[k + 1]; if (!s.raw && below && !below.raw) s.posts.forEach((h, i) => expect(Math.abs(h.x - below.posts[i].x)).toBeLessThan(1.45)); } });
  it('joins floors that lie one on the other by stairs that begin at a way down and end on a floor', () => {
    const down = KINDS.indexOf('down'); for (const s of real) { const over = s.part.storeys[s.i - 1], ways = over && !over.raw && !s.part.sky && over.squares.includes(down); expect(!!s.stairs).toBe(!!ways); if (!s.stairs) continue; const [x, y] = s.stairs.from; expect(over.squares[y * COLS + x]).toBe(down); expect(dug(s, px(s.stairs.to[0]), pz(s.stairs.to[1]))).toBe(true); }
  });
  it('has the towers side by side, and a way through wherever one leads to another', () => { for (const p of parts) expect(near(p.x, p.col * SPAN)).toBe(true); expect(SPAN).toBeLessThan(2 * (HALF + REACH)); expect(joins.length).toBe(whole.joins.length); for (const j of joins) { expect(j.from.doors.some((d) => d.side === Math.sign(j.to.part.x - j.from.part.x))).toBe(true); expect(j.to.doors.some((d) => d.side === Math.sign(j.from.part.x - j.to.part.x))).toBe(true); } });
  it('never has the same outside on two floors in a row', () => { for (const p of parts) for (let k = 1; k < p.storeys.length; k++) { const [a, b] = [p.storeys[k - 1], p.storeys[k]]; if (!a.raw && !b.raw && a.theme.kind === b.theme.kind) expect(a.outside).not.toBe(b.outside); } });
  it('leans in by no more than clay can bear', () => { for (const s of storeys) expect(s.out).toBeLessThanOrEqual(0.4); });
});

describe('the clay', () => {
  const { layout } = made.whole, jobs = [...layout.storeys.map((s) => jobOf(layout, s)), ...restOf(layout)], whole = (p) => { for (const a of ['position', 'normal', 'color', 'lamp']) if (!p[a].every(Number.isFinite)) return `${a} is not a number`; let most = 0; for (const i of p.index) if (i > most) most = i; return most < p.lamp.length ? '' : 'a corner is missing'; };
  it('is all there, and stays where its floor is', () => { for (const job of jobs) for (const p of Object.values(cut(job, 0))) { expect(whole(p), job.what || job.theme.kind).toBe(''); let lo = 1e9, hi = -1e9, side = 0; for (let i = 0; i < p.position.length; i += 3) { side = Math.max(side, Math.abs(p.position[i] - job.x)); lo = Math.min(lo, p.position[i + 1]); hi = Math.max(hi, p.position[i + 1]); } const y0 = job.F ?? job.y0; expect(lo).toBeGreaterThan(y0 - 0.65); expect(hi).toBeLessThan(job.y1 + 1); if (job.what !== 'foot') expect(side).toBeLessThan(HALF + REACH + 1.1); } }, 30000);
  it('can be cut in every way there is, finer as well', () => { const s = layout.storeys.find((q) => !q.raw && q.stairs), one = jobOf(layout, s); for (const [kind, list] of Object.entries(STYLES)) for (let k = 0; k < 3; k++) for (const p of Object.values(cut({ ...one, inside: k, outside: k, theme: { ...one.theme, kind } }, k ? 0 : 1))) expect(whole(p), `${kind} ${list[k].name}`).toBe(''); }, 30000);
  it('has stairs that are one square wide', () => { const s = layout.storeys.find((q) => q.stairs && Math.abs(q.stairs.from[0] - q.stairs.to[0]) > 15); expect(s.way[1] - s.way[0]).toBeGreaterThan(1); });
  it('is packed small without a change anybody could see', () => { const p = cut(jobOf(layout, layout.storeys[0]), 0).clay, q = pack(p); for (let i = 0; i < 300; i += 7) { expect(q.normal[i * 4] / 32767).toBeCloseTo(p.normal[i * 3], 3); expect(q.color[i * 4 + 1] / 65535).toBeCloseTo(p.color[i * 3 + 1], 3); } });
});
