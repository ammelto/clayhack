// What keys mean in each control scheme, and how two of them make a diagonal.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameKey, useDigits } from '../src/ui/input.js';
import { Pair } from '../src/ui/controls/keyboard.js';
import { DELTA, RING, asksWay, begins, read, stepKey } from '../src/ui/controls/schemes.js';

const ev = (key, more = {}) => ({ key, code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key, shiftKey: /^[A-Z]$/.test(key), ctrlKey: false, altKey: false, metaKey: false, ...more });
const printable = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), special = ['Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'F5', 'Shift'];
const ASKS = [{ kind: 'command' }, { kind: 'position', open: true }, { kind: 'key', way: true, open: true }, { kind: 'key', open: true }, { kind: 'menu', open: true }, { kind: 'text', open: true }, { kind: 'pause', open: true }];
afterEach(() => useDigits(false));

describe('classic controls', () => {
  it('are exactly NetHack\'s keys, whatever is being asked', () => {
    for (const digits of [false, true]) for (const ask of ASKS) for (const k of [...printable, ...special]) for (const mod of [{}, { ctrlKey: true }, { altKey: true }, { shiftKey: true }]) {
      useDigits(digits); const e = ev(k, mod), was = gameKey(e); expect(read(e, { scheme: 'classic', ...ask }), `${k} ${JSON.stringify(mod)} ${ask.kind}`).toEqual(was === null ? null : { do: 'key', key: was });
    }
  });
});
describe('ClayHack controls', () => {
  const now = { scheme: 'clayhack', kind: 'command' };
  it('walk with W A S D, and leave every letter alone where letters are answers', () => {
    expect(['w', 'd', 's', 'a'].map((k) => stepKey(read(ev(k), now).step))).toEqual(['k', 'l', 'j', 'h']);
    expect(['W', 'D', 'S', 'A'].map((k) => { const a = read(ev(k), now); return stepKey(a.step, a.run); })).toEqual(['K', 'L', 'J', 'H']);
    for (const kind of ['menu', 'key', 'text', 'pause']) for (const k of printable) expect(read(ev(k), { ...now, kind, open: true })).toEqual({ do: 'key', key: k });
    for (const ask of ASKS.slice(1, 3)) expect(read(ev('d'), { ...now, ...ask })).toMatchObject({ do: 'walk', step: 2 });
  });
  it('change nothing else NetHack listens to', () => {
    for (const k of printable) if (!/^[wasd ]$/i.test(k)) expect(read(ev(k), now)).toEqual({ do: 'key', key: k });
    expect(read(ev('d', { ctrlKey: true }), now)).toEqual({ do: 'key', key: '\x04' });
  });
  it('keep the four letters they took on Alt, also where Alt types something odd', () => {
    expect(read({ ...ev('w'), key: '∑', altKey: true }, now)).toEqual({ do: 'key', key: 'w' }); expect(read({ ...ev('W'), key: '„', altKey: true }, now)).toEqual({ do: 'key', key: 'W' });
  });
  it('have keys for the bag, for here, and for waiting, but only when a command is wanted', () => {
    expect([' ', 'Tab', 'Enter'].map((k) => read(ev(k), now))).toEqual([{ do: 'key', key: 's' }, { do: 'bag' }, { do: 'here' }]);
    expect(read(ev(' '), { ...now, kind: 'text', open: true })).toEqual({ do: 'key', key: ' ' }); expect(read(ev('Tab', { shiftKey: true }), now)).toBeNull();
  });
});
describe('either way', () => {
  it('Escape opens the settings only when there is nothing else to leave', () => {
    for (const scheme of ['classic', 'clayhack']) {
      expect(read(ev('Escape'), { scheme })).toEqual({ do: 'settings' }); expect(read(ev('Escape'), { scheme, half: true })).toEqual({ do: 'key', key: '\x1b' });
      for (const ask of ASKS.slice(1)) expect(read(ev('Escape'), { scheme, ...ask })).toEqual({ do: 'key', key: '\x1b' });
    }
    expect([...'5mFg'].every(begins)).toBe(true); expect([...'hiksZ'].some(begins)).toBe(false); useDigits(true); expect(begins('n')).toBe(true); expect(begins('8')).toBe(false);
  });
  it('first person counts steps from where the hero looks', () => {
    for (let facing = 0; facing < 8; facing++) for (const [key, step] of [['ArrowUp', 0], ['ArrowDown', 4], ['h', 6], ['u', 1]]) {
      const a = read(ev(key), { scheme: 'classic', facing }); expect(a.do).toBe('walk'); expect(stepKey(a.step, a.run, facing)).toBe(RING[(step + facing) % 8]);
    }
    expect(read(ev('ArrowLeft'), { scheme: 'clayhack', facing: 3 })).toEqual({ do: 'turn', by: -1 }); expect(stepKey(read(ev('w'), { scheme: 'clayhack', facing: 2 }).step, false, 2)).toBe('l');
    expect(read(ev('L'), { scheme: 'classic', facing: 0 })).toMatchObject({ step: 2, run: true }); expect(read(ev('i'), { scheme: 'classic', facing: 0 })).toEqual({ do: 'key', key: 'i' });
    expect(read(ev('k', { ctrlKey: true }), { scheme: 'classic', facing: 2 })).toEqual({ do: 'key', key: '\x0c' }); expect(read(ev('d', { ctrlKey: true }), { scheme: 'classic', facing: 2 })).toEqual({ do: 'key', key: '\x04' });
    useDigits(true); const a = read(ev('8', { code: 'Digit8' }), { scheme: 'classic', facing: 2 }); expect(stepKey(a.step, a.run, 2)).toBe('6'); expect(stepKey(1, true)).toBe('9');
    expect(DELTA[1]).toEqual([1, -1]); expect(asksWay({ kind: 'key', query: 'In what direction?' })).toBe(true); expect(asksWay({ kind: 'line', query: 'direction' })).toBe(false);
  });
});
describe('two keys at once', () => {
  let went, pair, ready; const W = 0, D = 2, S = 4, A = 6, wait = (ms) => vi.advanceTimersByTime(ms);
  beforeEach(() => { vi.useFakeTimers(); went = []; ready = true; pair = new Pair((s, run) => went.push(run ? -s : s), () => ready); }); afterEach(() => vi.useRealTimers());
  it('a tap is one step, taken the moment it ends', () => { pair.down(W); wait(20); expect(went).toEqual([]); pair.up(W); expect(went).toEqual([0]); wait(900); expect(went).toEqual([0]); });
  it('a slower tap is still one step', () => { pair.down(W); wait(180); pair.up(W); wait(900); expect(went).toEqual([0]); });
  it('two together are one diagonal, in either order and however they are let go', () => {
    for (const [a, b, to] of [[W, D, 1], [D, W, 1], [S, D, 3], [A, S, 5], [W, A, 7], [A, W, 7]]) for (const skew of [0, 25, 55]) for (const off of [0, 40, 120, 220]) {
      went = []; pair.down(a); wait(skew); pair.down(b); wait(70); pair.up(a); wait(off); pair.up(b); wait(900); expect(went, `${a}${b} ${skew} ${off}`).toEqual([to]);
    }
  });
  it('holding goes on, bends when a second key joins, and straightens when it leaves', () => {
    pair.down(W); wait(60); expect(went).toEqual([0]); wait(240 + 130 * 2); expect(went).toEqual([0, 0, 0, 0]); pair.down(D); expect(went.at(-1)).toBe(1); wait(300); expect(went.at(-1)).toBe(1); pair.up(D); const n = went.length; wait(250); expect(went.length).toBe(n); wait(20); expect(went.at(-1)).toBe(0); pair.up(W); wait(900); expect(went.length).toBe(n + 1);
  });
  it('opposite keys do not cancel or add up, and it waits for NetHack', () => {
    pair.down(A); wait(100); pair.down(D); wait(70); expect(went).toEqual([6, 2]); ready = false; wait(2000); expect(went).toEqual([6, 2]); ready = true; wait(30); expect(went).toEqual([6, 2, 2]); pair.clear(); wait(900); expect(went.length).toBe(3);
  });
});
