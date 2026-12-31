// A hero who dies may go on in practice mode. That game counts for no high score any more, and the others do.
import { describe, expect, it } from 'vitest';
import { play } from './player.mjs';
import { Explorer } from './explorer.mjs';
import { State } from '../src/game/state.js';
import { readScores } from '../src/game/scores.js';
import { describe as about, decides, fateful } from '../src/ui/bench/asking.js';

// Looks round for a while, as nobody gets a score for nothing, and then prays until the gods have had enough of it. refuse: how often to say no to death. then: what to do once that has happened.
const pray = async ({ refuse = 0, then, files, choices, seed = 1 } = {}) => {
  const asked = []; let left = refuse, kept = null, done = false, hp = null, low = [], n = 0, walks = files ? 0 : 400; const state = new State(), bot = new Explorer();
  const log = await play((ask, m) => {
    for (const e of m.events) state.apply(e); for (const e of m.events) if (e.t === 'status' && e.field === 'hp') hp = +e.value; if (++n > 3000) return null;
    if (ask.kind === 'key') { if (/Keep playing|^Die|save file/.test(ask.query)) { asked.push(ask.query); low.push(hp); } if (/Keep playing/.test(ask.query)) return { key: left-- > 0 ? 'y' : 'n' }; return { key: ask.choices?.includes('y') ? 'y' : '\x1b' }; }
    if (ask.kind !== 'command') return ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: 'pray' } : {};
    if (then && !done && asked.length) { done = true; return { type: then }; } if (done) return null; if (asked.length || walks-- <= 0) return { key: '#' }; return { key: bot.next(state)[0] };
  }, { seed, files, choices, timeout: 50000, onOther: (m) => { kept = m; } });
  return { log, asked, kept, hp, low };
};
const ALL = 'You died.  Keep playing in practice mode?  This game will no longer count for the high scores.', AGAIN = 'You died.  Keep playing?', scores = (log) => readScores(log.over.keep['/record']);

describe('dying', () => {
  it('ends the game of whoever does not want to go on, and it is among the high scores', async () => {
    const { log, asked } = await pray(); expect(log.crash).toBeNull(); expect(asked).toEqual([ALL]); expect(log.over).toBeTruthy(); expect(scores(log).length).toBe(1);
  }, 60000);
  it('is refused in practice mode, for good, and that game is not among them', async () => {
    const { log, asked, low } = await pray({ refuse: 2 }); expect(log.crash).toBeNull(); expect(low.every((n) => n <= 0), `${low}`).toBe(true); expect(asked).toEqual([ALL, AGAIN, AGAIN]); expect(log.over).toBeTruthy(); expect(scores(log)).toEqual([]);
  }, 60000);
  it('is still practice after the page was closed, and nobody is asked about a save file', async () => {
    for (const how of ['checkpoint', 'save']) {
      const first = await pray({ refuse: 9, then: how }); expect(first.log.crash).toBeNull(); expect(first.asked[0]).toBe(ALL); expect(first.hp).toBeGreaterThan(0); const { files, keep } = first.kept || first.log.over;
      const again = await pray({ files: { ...keep, ...files }, seed: 8 }); expect(again.log.crash).toBeNull(); expect(again.asked).toEqual([AGAIN]); expect(scores(again.log)).toEqual([]);
    }
  }, 120000);
});
describe('a hero who went on in practice mode', () => {
  it('is a ghost in the next dungeon all the same, once, when they are dead for good', async () => {
    const left = (log) => Object.entries(log.over.keep).filter(([f]) => /ghost/.test(f)), first = await pray({ refuse: 1, choices: { bones: true } }); expect(first.asked).toEqual([ALL, AGAIN]); expect(scores(first.log)).toEqual([]);
    expect(left(first.log).map(([f]) => f)).toEqual([expect.stringMatching(/^\/ghost0\.\d$/)]); const [[, ghost]] = left(first.log);
    // The next hero begins where that one fell.
    const next = await pray({ choices: { bones: true }, files: { '/ghost0.1': ghost }, seed: 9 }); expect(next.log.crash).toBeNull(); expect(next.log.over).toBeTruthy(); expect(left(next.log).length).toBe(1); expect(Buffer.from(left(next.log)[0][1]).equals(Buffer.from(ghost))).toBe(false);      // the second one: the first has been met
  }, 60000);
});
describe('the question', () => {
  it('is only answered on purpose', () => {
    for (const query of [ALL, AGAIN]) { const ask = { kind: 'key', query, choices: 'yn', initial: 'n' }, q = about(ask); expect(fateful(ask)).toBe(true); expect(decides(q)).toBe(true); expect(q.first).toBe(null); expect(q.end).toBe(null); for (const k of ['\x1b', '\r', ' ', 'h']) expect(q.keyed(k)).toBe(null); expect(q.keyed('y')).toEqual({ key: 'y' }); expect(q.keyed('n')).toEqual({ key: 'n' }); }
    expect(fateful({ kind: 'key', query: 'Really attack?' })).toBe(false); expect(fateful({ kind: 'command' })).toBe(false);
  });
});
