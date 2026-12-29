import { describe, expect, it } from 'vitest';
import { Director } from '../src/game/director.js';
import { MOST, lasts, pocket, trip } from '../src/view/pocket.js';
import { play } from './player.mjs';

const FRAMES = Array.from({ length: 60 }, (_, i) => (i + 0.5) / 12), numbers = (p) => Object.values(p).flat();
describe('picking things up', () => {
  it('starts and ends at rest, and is soon over', () => {
    for (let n = 1; n <= MOST; n++) for (const free of ['right', 'left']) for (const up of [false, true]) {
      for (const t of [0, lasts(n)]) for (const [k, v] of Object.entries(pocket(t, n, { free, up }))) for (const x of [v].flat()) expect(x, `${k} at ${t}`).toBeCloseTo(k === 's' ? 1 : 0, 5);
      for (const t of FRAMES) { const p = pocket(t, n, { free, up }); expect(numbers(p).every(Number.isFinite)).toBe(true); expect(p.s).toBeGreaterThan(0.6); expect(Math.abs(p.lean)).toBeLessThan(0.7); }
    }
    expect(lasts(1)).toBeLessThan(1.15); expect(lasts(MOST)).toBeLessThan(2);
  });
  it('takes each from the floor to the pocket once, the last by way of the hand', () => {
    for (let n = 1; n <= MOST; n++) {
      const home = []; for (let i = 0; i < n; i++) { const way = FRAMES.map((t) => trip(t, i, n)), gone = way.indexOf(null); home.push(gone); expect(way[0]).toMatchObject({ held: false, off: 0, home: 0, size: 1 }); expect(gone).toBeGreaterThan(0); expect(way.slice(gone).every((k) => k === null)).toBe(true); expect(FRAMES[gone]).toBeLessThan(lasts(n)); expect(way.some((k) => k?.off === 1 && k.home === 0)).toBe(i === n - 1); }
      expect(home).toEqual([...home].sort((a, b) => a - b)); expect(new Set(home).size).toBe(n);
    }
  });
  it('mirrors for the other hand', () => { const r = pocket(0.5, 1), l = pocket(0.5, 1, { free: 'left' }); l.left.forEach((v, i) => expect(v).toBeCloseTo(i ? -r.right[i] : r.right[i])); expect(l.head[2]).toBeCloseTo(-r.head[2]); });
});

const hero = { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' };
// Answers in turn whatever is asked, and counts the pickups there have been by then.
async function game(answers, options = {}) { const left = [...answers], log = await play((ask) => (left.length ? left.shift()(ask) : null), { options: { playmode: 'debug', ...hero, ...options }, seed: 1 }); expect(log.crash).toBeNull(); return log; }
const key = (k) => () => ({ key: k }), all = (a) => ({ picks: a.items.filter((i) => i.pick).map((i) => ({ index: i.index, count: -1 })) }), names = (log) => log.events.filter((e) => e.t === 'pickup').map((e) => e.thing?.name);
describe('NetHack says what is taken off the floor', () => {
  it('one thing, or several at once, in the order they are taken, and nothing for what is dropped or worn', async () => {
    const log = await game([key('d'), key('b'), key(','), key('d'), key('a'), key('d'), key('b'), key(','), all, key('w'), key('b'), key('s')]); expect(names(log)[0]).toBe('dagger'); expect(names(log).slice(1).sort()).toEqual(['dagger', 'spear']);
    const e = log.events.find((x) => x.t === 'pickup'), at = log.events.findLast((x) => x.t === 'cell' && x.who?.hero); expect([e.x, e.y]).toEqual([at.x, at.y]); expect(e.thing).toMatchObject({ kind: 'object', cls: 'weapon' });
  });
  it('gold that is walked onto, once the hero is there', async () => {
    const wish = (t) => [key('\x17'), () => ({ text: t })], log = await game([key('l'), ...wish('20 gold pieces'), key('d'), key('$'), key('h'), key('l'), key('s')], { dropped_nopick: false }); expect(names(log)).toEqual(['gold piece']);
    const d = new Director(), turns = log.turns.map((t) => d.take(t.events).steps), step = turns.flat().find((s) => s.some((c) => c.do === 'pickup')), order = step.map((c) => c.do); expect(order).toContain('move'); expect(order.indexOf('move')).toBeLessThan(order.indexOf('pickup')); expect(step.findLast((c) => c.do === 'cell' && c.cell.stood).cell.thing).toBeNull();
  });
});
