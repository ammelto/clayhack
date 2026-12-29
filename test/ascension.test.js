import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ascend, win } from './ascend.mjs';
import { readScores } from '../src/game/scores.js';
import { State } from '../src/game/state.js';
import { tour } from './tour.mjs';

describe('the whole dungeon', () => {
  // The bot rolls dice too. An unlucky one is drained to level 1 and kept out of the quest, so give it the same luck every time.
  beforeEach(() => { let r = 7919; vi.spyOn(Math, 'random').mockImplementation(() => (r = (r * 16807) % 2147483647) / 2147483647); });
  afterEach(() => vi.restoreAllMocks());
  it('can be won', async () => {
    const { log } = await ascend({ seed: 3 });
    expect(log.crash).toBeNull(); expect(log.over?.text.join(' ')).toMatch(/when you ascended/);
  }, 60000);
  it('can be won in a game that counts, and the score is kept', async () => {
    const { log, said } = await win({ seed: 3 }), s = new State(); for (const e of log.turns[0].events) s.apply(e);
    expect(s.cell(s.hero.x, s.hero.y).terrain.sym).toBe('S_altar');      // under the hero from the first moment, though the map cannot show it
    expect(log.crash).toBeNull(); expect(said.join(' ')).toMatch(/ascend to the status of Demigod/); expect(log.over.text.join(' ')).toMatch(/when you ascended/); expect(log.over.text.join(' ')).not.toMatch(/score list will not be checked/);
    expect(readScores(log.over.keep['/record'])).toMatchObject([{ name: 'wizard', how: 'ascended', points: 30000 }]); expect(Object.keys(log.over.files || {})).toEqual([]);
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
