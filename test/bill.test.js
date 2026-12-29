import { describe, expect, it } from 'vitest';
import { billOf, isBill, total } from '../src/game/bill.js';
import { visit } from './visitor.mjs';

// Goes shopping in Minetown: finds a shop by what lies there in rows, picks up two things in it, and asks to pay.
async function shopping(pay) {
  let spots = [], bill = null; const at = () => spots.shift() || { key: '\x1b' };
  const out = await visit(['minetn', { keys: ['\x06'] }, { keys: ['\x17'], text: '3 cursed potions of object detection' }, { keys: ['\x17'], text: '4000 gold pieces' }, { keys: ['q', 'e'] },
    { look: ({ state }) => { const c = [...state.cells.values()].filter((o) => o.thing), by = (x, y) => c.some((o) => o.x === x && o.y === y); spots = c.filter((o) => by(o.x + 1, o.y) && by(o.x - 1, o.y) && by(o.x, o.y + 1)).slice(0, 2).map(({ x, y }) => ({ x, y })); } },
    { keys: ['\x14'], at }, { keys: [','] }, { keys: ['\x14'], at }, { keys: [','] }, { keys: ['p'] }], { seed: 8, options: { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' }, answer: (ask) => { if (!isBill(ask)) return null; bill = ask; return pay(billOf(ask)); } });
  expect(out.log.crash).toBeNull(); return { bill, said: out.log.events.filter((e) => e.t === 'message').map((e) => e.text) };
}
const picks = (items) => ({ picks: items.map((i) => ({ index: i.index, count: -1 })) });

describe('the bill in a shop', () => {
  it('is NetHack’s own list, with what each thing costs', async () => {
    let items = null; const { bill, said } = await shopping((l) => { items = l; return { picks: null }; });
    expect(bill.how).toBe('any'); expect(items.length).toBe(2); expect(total(items)).toBe(items[0].cost + items[1].cost); for (const i of items) { expect(i.cost).toBeGreaterThan(0); expect(i.name).not.toMatch(/\d+ \S+,/); expect(i.thing).toBeTruthy(); expect(i.used).toBe(false); }
    expect(said.some((t) => /Thank you for shopping/.test(t))).toBe(false);
  });
  it('is paid for by picking from it, all or a part', async () => {
    const some = await shopping((l) => picks([l.reduce((a, b) => (b.cost < a.cost ? b : a))])); expect(some.said.filter((t) => /You bought/.test(t)).length).toBe(1);
    const all = await shopping(picks); expect(all.said.filter((t) => /You bought/.test(t)).length).toBe(2);
  });
  it('keeps apart what has been used up already, and is not mistaken for another list', () => {
    const line = (index, text, pick = true) => ({ index, text, pick, key: pick ? 'abc'[index] : '', thing: null }), ask = { kind: 'menu', how: 'any', title: 'Pay for which items?', items: [line(0, 'Used up item:', false), line(1, ' 20 Zm, a scroll labeled FOO, BAR'), line(2, 'Unpaid items:', false), line(3, '100 Zm, an apple')] };
    expect(isBill(ask)).toBe(true); expect(billOf(ask).map((i) => [i.cost, i.name, i.used])).toEqual([[20, 'a scroll labeled FOO, BAR', true], [100, 'an apple', false]]);
    expect(isBill({ ...ask, title: 'Pick up what?' })).toBe(false); expect(isBill({ ...ask, items: [line(0, 'an apple')] })).toBe(false); expect(isBill({ kind: 'command' })).toBe(false);
  });
});
