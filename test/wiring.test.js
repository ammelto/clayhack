// NetHack's own options, set from the box on the kiln (game/wiring.js), in a real game.
import { describe, expect, it } from 'vitest';
import { GROUPS, homeOf } from '../src/game/options.js';
import { Wiring, sorted } from '../src/game/wiring.js';
import { play } from './player.mjs';

const options = { role: 'Valkyrie', race: 'human', align: 'neutral' }, find = (now, name) => now?.groups?.flatMap((g) => g.rows).find((r) => r.name === name);
// Opens the box in a game, does `steps` one after another, each time there is something to see, and leaves. Gives what was seen, and the options file.
async function box(steps, more = {}) {
  const w = new Wiring(), seen = [], todo = [...steps]; let out = null, state = 'new', kept = null, asks = 0, rc = ''; const log = await play((ask, m) => {
    if (state === 'shut') return null; out = undefined; asks++; if (asks > 200) throw new Error('it goes round and round');
    if (state === 'new') { if (ask.kind !== 'command') return ask.kind === 'menu' ? { picks: null } : { key: '\x1b' }; state = 'open'; w.open((a) => { out = a; }, more.own); return out; }
    w.hear(ask, m.events.filter((e) => e.t === 'message').map((e) => e.text));
    if (out === undefined && w.now) { seen.push(w.now); const step = todo.shift(); if (step) step(w); if (out === undefined) w.leave().then((k) => { kept = k; }); }
    if (!w.on) { state = 'shut'; return { type: 'keep' }; } return out;
  }, { options, seed: 3, timeout: 12000, onOther: (m) => { rc = new TextDecoder().decode(m.keep['/.nethackrc']); }, ...more });
  return { seen, kept, log, rc };
}
describe('the options in the box', () => {
  it('are all of those that can be changed, each once, by what they are about', async () => {
    const { seen: [{ groups }], log, kept } = await box([]), rows = groups.flatMap((g) => g.rows); expect(log.crash).toBeNull(); expect(kept).toBe(false); expect(rows.length).toBeGreaterThan(110); expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
    expect(groups.map((g) => g.name)).toEqual(Object.keys(GROUPS)); expect(rows.filter((r) => !r.about).map((r) => r.name)).toEqual([]); expect(rows.map((r) => r.name)).not.toContain('role'); const had = new Set(rows.map((r) => r.name)); expect(Object.values(GROUPS).flatMap((g) => Object.keys(g)).filter((n) => !had.has(n))).toEqual([]);
    expect(find({ groups }, 'autopickup')).toMatchObject({ flips: true, on: true }); expect(find({ groups }, 'autodig')).toMatchObject({ flips: true, on: false }); expect(find({ groups }, 'bgcolors').flips).toBe(true); expect(find({ groups }, 'fruit')).toMatchObject({ flips: false, value: 'slime mold' });
  });
  it('are flipped with one press, and written down on the way out', async () => {
    const { seen, kept, rc } = await box([(w) => w.set(find(w.now, 'autodig')), (w) => w.set(find(w.now, 'sounds'))]); expect(rc).toMatch(/^OPTIONS=autodig$/m);
    const next = (await box([], { files: { '/.nethackrc': new TextEncoder().encode(rc) } })).seen[0]; expect(find(next, 'autodig').on).toBe(true); expect(find(next, 'sounds').on).toBe(false); expect(find(next, 'hilite_pet').on).toBe(true); expect(seen.map((s) => find(s, 'autodig').on)).toEqual([false, true, true]); expect(find(seen[2], 'sounds').on).toBe(false); expect(kept).toBe(true);
  });
  it('that are more than a switch are asked about by NetHack itself', async () => {
    const { seen } = await box([(w) => w.set(find(w.now, 'fruit')), (w) => w.reply({ text: 'mango' }), (w) => w.set(find(w.now, 'runmode')), (w) => w.reply({ picks: [{ index: w.now.ask.items.find((i) => /^tport|teleport/.test(i.text)).index, count: -1 }] })]);
    expect(seen[1].ask.kind).toBe('line'); expect(seen[1].about.name).toBe('fruit'); expect(find(seen[2], 'fruit').value).toBe('mango'); expect(seen[3].ask).toMatchObject({ kind: 'menu', how: 'one' }); expect(find(seen[4], 'runmode').value).toBe('teleport');
  });
  it('stay as they were if nothing is answered', async () => { const { seen } = await box([(w) => w.set(find(w.now, 'fruit')), (w) => w.back()]); expect(find(seen[2], 'fruit').value).toBe('slime mold'); });
  it('have ours among them, which NetHack never hears of', async () => { const o = { name: 'textmap', about: 'the map in letters', on: false, flip() { this.on = !this.on; } }; const { kept } = await box([(w) => { w.set(find(w.now, 'textmap')); expect(find(w.now, 'textmap').on).toBe(true); }], { own: [o] }); expect(o.on).toBe(true); expect(kept).toBe(false); });
  it('are the same in the next game, also those that ClayHack begins with', async () => {
    const file = (t) => ({ files: { '/.nethackrc': new TextEncoder().encode(t) } }), of = async (t) => (await box([], file(t))).seen[0]; const old = await of('OPTIONS=!autopickup\n'); expect(find(old, 'autopickup').on).toBe(false); for (const n of ['hilite_pet', 'color', 'sounds']) expect(find(old, n).on).toBe(true);
    const mine = await of('OPTIONS=!hilite_pet,!sounds,number_pad:1\n'); expect(find(mine, 'hilite_pet').on).toBe(false); expect(find(mine, 'sounds').on).toBe(false); expect(find(mine, 'number_pad').value).toMatch(/^1/);
  });
  it('that nobody has heard of are under the rest', () => { expect(homeOf('new_thing').group).toBe('The rest'); expect(sorted([{ heading: true, text: 'Booleans' }, { index: 4, pick: true, text: 'new_thing  [true]' }])).toMatchObject([{ name: 'The rest', rows: [{ name: 'new_thing', on: true, index: 4 }] }]); });
});
