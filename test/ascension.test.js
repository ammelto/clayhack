import { describe, expect, it } from 'vitest';
import { ascend } from './ascend.mjs';
import { tour } from './tour.mjs';

describe('the whole dungeon', () => {
  it('can be won', async () => {
    const { log } = await ascend({ seed: 3 });
    expect(log.crash).toBeNull(); expect(log.over?.text.join(' ')).toMatch(/when you ascended/);
  }, 60000);
  it('can be visited from top to bottom, and nobody goes missing', async () => {
    const { log, seen } = await tour({ moves: 30, seed: 5 });
    expect(log.crash).toBeNull(); expect(seen.lost).toEqual([]); expect(new Set(Object.values(seen.levels).map((l) => l.place)).size).toBeGreaterThan(30);
    for (const place of ['Astral Plane', 'Water', 'Fire', 'Air', 'Earth']) expect(Object.values(seen.levels).map((l) => l.place)).toContain(place);
  }, 60000);
  it('knows the hero from inside a monster', async () => {
    let inside = 0; for (let seed = 1; seed < 9 && !inside; seed++) {
      const { log, seen } = await tour({ moves: 60, seed, want: (t) => /^(air|fire|juiblex)/.test(t) }); expect(seen.lost).toEqual([]);
      for (const t of log.turns) { const i = t.events.findIndex((e) => e.t === 'message' && /(engulfs|swallows) you/.test(e.text)); if (i < 0) continue; const me = t.events.slice(i).find((e) => e.t === 'cell' && e.who?.name === 'valkyrie'); if (me) { inside++; expect(me.who.hero).toBe(true); } }
    }
    expect(inside).toBeGreaterThan(0);
  }, 120000);
});
