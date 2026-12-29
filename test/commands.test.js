import { describe, expect, it } from 'vitest';
import { commands } from './commands.mjs';
import { play } from './player.mjs';

// Answers in order, one for each question that is not of the kind 'command'.
const steps = (keys, answer) => { let i = 0; return (ask) => (ask.kind === 'command' ? (i < keys.length ? { key: keys[i++] } : null) : answer(ask, i)); };
describe('every command', () => {
  for (const playmode of [undefined, 'debug']) it(`runs in a ${playmode || 'real'} game`, async () => {
    const { log, list, did } = await commands({ playmode, seed: 11 });
    expect(log.crash).toBeNull(); expect(list.length).toBeGreaterThan(100); expect(list.filter((n) => !did[n])).toEqual([]);
    expect(Object.entries(did).filter(([, d]) => /not supported|unknown command/i.test(d.said.join())).map(([n]) => n)).toEqual([]);
  }, 60000);
  it('shows a list even when there is one thing in it', async () => {
    let shown = null; const log = await play(steps(['w', 'w'], (ask, i) => {
      if (ask.kind === 'menu') { shown = ask.items; return { picks: [{ index: ask.items.find((x) => x.pick).index }] }; }
      return { key: i === 1 ? '-' : '?' };
    }), { options: { role: 'Caveman', race: 'human', align: 'lawful' }, seed: 4 });
    expect(log.crash).toBeNull(); expect(shown?.length).toBeGreaterThan(0);
  });
  it('keeps the inventory list open when asked to', async () => {
    const log = await play(steps(['s', 'd', 's', '#'], (ask) => (ask.kind === 'extended' ? { name: 'perminv' } : { key: ask.choices ? 'n' : 'a' })), { choices: { perm_invent: true }, seed: 2 });
    const packs = log.events.filter((e) => e.t === 'pack'); expect(packs[0].items.some((i) => i.key === 'a' && i.thing)).toBe(true); expect(packs.at(-1).items.some((i) => i.key === 'a')).toBe(false); expect(log.events.some((e) => e.t === 'packfocus')).toBe(true);
    expect(log.events.filter((e) => e.t === 'pack').length).toBeLessThan(8);
  });
});
