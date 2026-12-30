// The worlds the sculptors built, on the finished sculpture (view/sculpture/world.js, wilds.js): what is on the floors, on the ground between them and over the towers, and what a link brings back of it.
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { MOST, open, seal } from '../src/game/run.js';
import { dungeonOf } from '../src/game/whole.js';
import { BITS, LOTS } from '../src/view/diorama.js';
import { decorNamed, sceneryNamed } from '../src/models/registry.js';
import { clear, ground } from '../src/view/sculpture/land.js';
import { SQUARE, dug, layoutOf } from '../src/view/sculpture/layout.js';
import { restOf } from '../src/view/sculpture/rest.js';
import { HALLS } from '../src/view/sculpture/halls/index.js';
import { onLane } from '../src/view/sculpture/slabs.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { toppedBy, wildsOf } from '../src/view/sculpture/wilds.js';
import { settled, thingsOf, worldOf } from '../src/view/sculpture/world.js';
import { themeFor } from '../src/view/themes.js';
import { GAMES, dungeon } from './dungeon.js';
import { madeUp } from './madeup.mjs';
import { engine } from './player.mjs';

const ROOM = { high: 8, front: 5.8, back: -6, wide: 5.6, deeds: 4, land: HALLS.wizard.land }, make = (how) => { const g = dungeon(how); return layoutOf(dungeonOf(g), g.atlas, g.atlas.seed, ROOM); }, middle = make(GAMES.middle), floors = middle.storeys.filter((s) => s.world), hills = restOf(middle).filter((j) => j.what === 'hill');

describe('the worlds on the finished floors', () => {
  it('are all there but for what is in the way of the sculpture, and never on anything that was dug', () => {
    let homes = 0, of = 0, rest = 0, all = 0; for (const s of floors) {
      const job = jobOf(middle, s), w = settled(job); homes += w.homes.length; rest += w.rest.length; of += w.of[0]; all += w.of[1]; expect(w.homes.length + w.rest.length, `level ${s.id}`).toBeGreaterThan(60);
      for (const { t, u, v, y } of [...w.homes, ...w.rest]) { expect(dug(s, u, v)).toBe(false); expect(onLane(s.lanes, u, v)).toBeGreaterThan(0.075); expect(Number.isFinite(y)).toBe(true); if (t.name) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(dug(s, u + a * LOTS[t.name].r * SQUARE, v + b * LOTS[t.name].r * SQUARE), t.name).toBe(false); }
    } expect(homes / of).toBeGreaterThan(0.7); expect(rest / all).toBeGreaterThan(0.6);
  }, 30000);
  it('are on every level, and on no plain clay that only holds a tower up', () => {
    const g = dungeon(GAMES.middle), few = new Atlas({ seed: 5, levels: [...g.atlas.levels.values()].filter((l) => l.style === 'mines') }), small = layoutOf(dungeonOf(g), few, 5, ROOM), all = [...middle.storeys, ...small.storeys]; expect(all.some((s) => s.raw)).toBe(true);
    for (const s of all) if (s.raw) expect(s.world).toBeFalsy(); else if (s.world) expect((s.half ? s.whole : s.squares).length).toBe(1680);
  });
  it('are made of what there are models for, and as many numbers as pieces', () => { const s = floors.find((q) => q.open), { things, town } = thingsOf(jobOf(middle, s)); expect(things.names.length).toBeLessThan(256); expect(things.at.length).toBe(things.of.length * 16); expect(things.tint.length).toBe(things.of.length * 3); expect(town.index.length).toBeGreaterThan(300); for (const n of things.names) expect(sceneryNamed(n) || decorNamed(n), n).toBeTruthy(); });
});

describe('what is on the ground between them', () => {
  const all = hills.map((j) => [j, wildsOf(j)]);
  it('stands on dry ground, off the roads, and never where anybody dug or in the way of the building with the treasure', () => {
    const keep = new Map(); let n = 0, homes = 0; for (const [, list] of all) for (const o of list) { n++; const g = ground(middle.land, o.x, o.z, keep); expect(g.wet).toBe(0); expect(g.out).toBe(false); expect(!g.road || g.road.off > g.road.wide).toBe(true); expect(clear(middle.land, o.x, o.z)).toBeGreaterThan(0); expect(o.z > ROOM.back && Math.abs(o.x) < ROOM.wide - 0.5).toBe(false); if (o.plot) { homes++; expect(LOTS[o.plot.name]).toBeTruthy(); } else expect(BITS[o.step[3]], o.step[3]).toBeTruthy(); }
    expect(n).toBeGreaterThan(3000); expect(homes).toBeGreaterThan(5);
  }, 30000);
  it('is the same every time, and has models', () => { const [job, list] = all.reduce((a, b) => (b[1].length > a[1].length ? b : a)); expect(wildsOf(job)).toEqual(list); for (const n of thingsOf(job).things.names) { const id = n.replace('~', ''); expect(sceneryNamed(id) || decorNamed(id), n).toBeTruthy(); } });
  it('grows on the mountains and the hills of the graves too, wherever nobody walks', () => { const tops = [middle, make(GAMES.whole)].flatMap((l) => restOf(l)).filter((j) => j.what === 'body' && !j.share && /mountain|graveyard|lump/.test(j.name)); expect(tops.length).toBeGreaterThan(0); for (const j of tops) { const list = toppedBy(j); expect(list.length, j.name).toBeGreaterThan(12); expect(toppedBy(j)).toEqual(list); for (const o of list) { expect(Math.abs(o.x)).toBeLessThan(j.half[0]); expect(o.y).toBeLessThan(j.y1 + 0.1); expect(o.y).toBeGreaterThan(j.y0); } } });
});

describe('the worlds in a link', () => {
  const worlds = async (seed, how) => { const { run } = await madeUp(seed, how), { code, left } = await seal(run, MOST, engine), back = await open(code, engine), of = (r, l) => { const o = r.atlas.get(l), t = themeFor(o.style, o.name); return t.slab === false ? null : worldOf({ squares: o.squares, items: o.items, world: { kind: t.kind, seed: t.seed, game: r.atlas.seed } }); }; return { left, code, list: run.atlas.order.filter((_, i) => !(i % Math.ceil(how.levels / 10))).map((l) => [of(run, l), of(back, l)]).filter(([a]) => a) }; };
  it('are exactly what the player had, as long as the link has all that was explored', async () => { const { left, list } = await worlds(4, { levels: 10, style: 'usual' }); expect(left).toEqual([]); expect(list.length).toBeGreaterThan(5); for (const [a, b] of list) { expect(b).toEqual(a); expect(a.plots.length + a.steps.length).toBeGreaterThan(50); } }, 60000);
  it('are still mostly that where a very long game had to leave its edges out', async () => { const { left, code, list } = await worlds(9, { levels: 79, style: 'thorough' }); expect(code.length).toBeLessThanOrEqual(MOST); expect(left.some((w) => /edges/.test(w))).toBe(true); let same = 0, all = 0; for (const [a, b] of list) { all += a.plots.length; same += a.plots.filter((p) => b.plots.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 1)).length; } expect(same / all).toBeGreaterThan(0.5); }, 60000);
});
