import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { Carvings } from '../src/game/carvings.js';
import { Director } from '../src/game/director.js';
import { readingsIn } from '../src/game/reading.js';
import { broken, fitted } from '../src/view/inscribe.js';
import { wideOf } from '../src/view/strokes.js';
import { play } from './player.mjs';

// Plays as the page does, and says what is known to be written after each command.
async function carve(steps, options = {}) {
  const d = new Director(), c = new Carvings(), out = [], asks = []; let looks = 0;
  const log = await play((ask, m) => {
    const { messages } = d.take(m.events), { hero, here } = d.state, changed = c.note(d.state, readingsIn(messages)); if (ask.kind === 'command') out.push({ x: hero.x, turn: d.state.status.time, changed, on: [...(c.levels.get(here.level) || [])] }); asks.push(ask);
    const look = c.step(ask, d.state); if (look) { looks++; return look.answer; } if (ask.kind === 'text') return {}; if (ask.kind === 'menu') return { picks: null }; if (ask.kind === 'key' && ask.choices) return { key: ask.choices.includes('n') ? 'n' : ask.choices[0] };
    let s = steps.shift(); if (s === undefined) return null; if (typeof s === 'function') s = s(ask); c.sent(ask, s); return s;
  }, { seed: 7, options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none', ...options } }); expect(log.crash).toBeNull(); return { out, c, d, asks, looks };
}
const k = (...keys) => keys.map((key) => ({ key })), write = (text) => [...k('E', '-'), { text }];

describe('words on the floor', () => {
  it('are known as soon as the hero has written them, at no cost, and stay known from a distance', async () => {
    const { out, c, d } = await carve([...k('h'), ...write('Elbereth'), ...k('l', 'l')]); const first = out.findIndex((o) => o.on.length), here = d.state.here.level, x = out[1].x, y = d.state.hero.y;
    expect(first).toBeGreaterThan(0); expect(out[first].turn).toBe(out[first - 1].turn); expect(out[first].on[0][1]).toMatchObject({ on: 'dust' }); expect(out[first].on[0][1].text).toMatch(/^.{6,8}$/); expect(d.state.hero.x).toBe(x + 2);
    expect(c.get(here, x, y).text).toBe(out[first].on[0][1].text); expect(c.get(here + 1, x, y)).toBeNull(); expect(new Atlas(structuredClone(Object.assign(new Atlas(), { carvings: c }).save())).carvings.get(here, x, y)).toEqual(c.get(here, x, y));
  });
  it('are not looked at by a blind hero, who would have to feel for them', async () => {
    const seen = await carve([...k('h'), ...write('Elbereth')]); expect(seen.looks).toBe(1);
    const blind = await carve([...k('h', '\x17'), { text: 'blindfold' }, ...k('P'), (ask) => ({ key: /\[(\w+)/.exec(ask.query)[1].at(-1) }), ...write('Elbereth'), ...k('s')]); expect(blind.d.state.gear.flags).toContain('blind');
    expect(blind.asks.some((a) => /in the dust here\?$/.test(a.query || ''))).toBe(true); expect(blind.looks).toBe(0); expect(blind.c.save()).toEqual([]);
  });
  it('are not known until they are read, change when they are read again, and go when they are rubbed out', () => {
    const c = new Carvings(), cells = new Map(), cell = (x, sym, more) => cells.set(x, { x, y: 3, thing: null, terrain: { sym }, ...more }); let there = null;
    const state = { here: { level: 2, hidden: false }, hero: { x: 5, y: 3 }, cell: (x) => cells.get(x), creatureAt: (x) => (x === there ? {} : undefined) }, read = (text, on = 'dust') => [{ on, from: '', words: [text] }]; cell(5, 'S_engroom', { stood: true });
    expect(c.note(state, [])).toEqual([]); expect(c.get(2, 5, 3)).toBeNull(); expect(c.note(state, read('Elbereth'))).toEqual([245]); expect(c.note(state, read('Elbereth'))).toEqual([]); expect(c.note(state, read('Elb?reth'))).toEqual([245]);
    expect(c.note(state, read('They say', 'paper'))).toEqual([]); expect(c.note(state, read('RIP', 'grave'))).toEqual([]); expect(c.get(2, 5, 3).text).toBe('Elb?reth');
    state.hero.x = 6; cell(5, 'S_engroom'); c.note(state, []); expect(c.get(2, 5, 3)).toBeTruthy(); there = 5; cell(5, 'S_room', { stood: true }); c.note(state, []); expect(c.get(2, 5, 3)).toBeTruthy();
    there = null; cell(5, 'S_room', { thing: { kind: 'object' } }); c.note(state, []); expect(c.get(2, 5, 3)).toBeTruthy(); state.here.hidden = true; cell(5, 'S_room'); c.note(state, []); state.here.hidden = false; expect(c.get(2, 5, 3)).toBeTruthy(); expect(c.note(state, [])).toEqual([245]); expect(c.get(2, 5, 3)).toBeNull();
  });
  it('fit on one tile, however many there are', () => {
    for (const text of ['x', 'Elbereth', 'ad aerarium', 'Closed for inventory', 'They say that a dog knows more than it lets on.', 'word '.repeat(50), 'x'.repeat(90)]) { const { size, lines } = fitted(text); expect(lines.join(' ')).toBe(text.trim()); expect(lines.length * size * 1.3).toBeLessThanOrEqual(0.76); if (size > 0.03) for (const l of lines) expect(wideOf(l) * 0.7 * size).toBeLessThanOrEqual(0.8); }
    expect(fitted('Elbereth').size).toBeGreaterThan(0.18); expect(broken('  a   b ', 99)).toEqual(['a b']);
  });
});
