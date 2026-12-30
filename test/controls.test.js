// What keys mean in each control scheme, and how two of them make a diagonal.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameKey, useDigits } from '../src/ui/input.js';
import { Keyboard, Pair } from '../src/ui/controls/keyboard.js';
import { Gamepad } from '../src/ui/controls/gamepad.js';
import { nearest } from '../src/ui/focus.js';
import { DELTA, RING, asksWay, begins, hotkey, read, stepKey, stepLabel } from '../src/ui/controls/schemes.js';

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
  it('walk with the arrows just as with W A S D', () => {
    for (const ask of ASKS.slice(0, 3)) for (const shiftKey of [false, true]) for (const [arrow, k] of [['ArrowUp', 'w'], ['ArrowRight', 'd'], ['ArrowDown', 's'], ['ArrowLeft', 'a']])
      expect(read(ev(arrow, { shiftKey }), { ...now, ...ask })).toEqual(read(ev(k, { shiftKey }), { ...now, ...ask }));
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
describe('the labels on buttons', () => {
  const NAMED = { Esc: 'Escape', Enter: 'Enter', Space: ' ', Tab: 'Tab' };
  const press = (label) => { const parts = label.split('+'), k = parts.length > 1 && parts.at(-1) ? parts.pop() : label, mods = k === label ? [] : parts, letter = /^[A-Z]$/.test(k), shiftKey = mods.includes('Shift'); return ev(NAMED[k] || (letter && !shiftKey ? k.toLowerCase() : k), { shiftKey, ctrlKey: mods.includes('Ctrl'), altKey: mods.includes('Alt') }); };
  it('name a key that really does it, in both schemes, on the map and in answers', () => {
    for (const scheme of ['classic', 'clayhack']) for (const facing of [null, 3]) for (const k of [...'i,fZs<>#S:;eqcaAwWdDtr', '\x04', '\x0f']) {
      const a = read(press(hotkey(k, scheme)), { scheme, kind: 'command', facing }); expect(k === 'i' && a.do === 'bag' ? 'i' : a.key, `${scheme} ${k} ${hotkey(k, scheme)}`).toBe(k);
    }
    for (const scheme of ['classic', 'clayhack']) for (const k of ['m', 'o', 'd', '<', '>', '@']) expect(read(press(hotkey(k, scheme)), { scheme, kind: 'position', open: true })).toEqual({ do: 'key', key: k });
    for (const scheme of ['classic', 'clayhack']) for (const k of [...printable, '\x1b', '\r']) { const l = hotkey(k, scheme, true), e = l.length === 1 ? ev(l) : press(l); expect(read(e, { scheme, kind: 'menu', open: true }), `${scheme} ${l}`).toEqual({ do: 'key', key: k }); }
  });
  it('name the steps', () => {
    for (const digits of [false, true]) { useDigits(digits); for (const scheme of ['classic', 'clayhack']) for (let step = 0; step < 8; step++) expect(read(press(stepLabel(step, scheme)), { scheme, kind: 'key', way: true, open: true, facing: 2 })).toMatchObject({ do: 'walk', step }); }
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
describe('the keyboard', () => {
  let on, did, now; const wait = (ms) => vi.advanceTimersByTime(ms), send = (type, k) => on[type]({ ...ev(k), repeat: false, target: {}, preventDefault() {} }), down = (k) => send('keydown', k), up = (k) => send('keyup', k);
  beforeEach(() => { vi.useFakeTimers(); on = {}; did = []; now = { scheme: 'clayhack', kind: 'command', facing: null, ready: true }; vi.stubGlobal('addEventListener', (type, f) => { on[type] = f; }); new Keyboard({ now: () => now, act: (a) => did.push(a.do === 'walk' ? a.step : a.do), arrow: () => false }); });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('makes one diagonal of two arrows, as of two letters', () => {
    for (const [a, b, to] of [['ArrowUp', 'ArrowRight', 1], ['ArrowRight', 'ArrowDown', 3], ['ArrowDown', 'ArrowLeft', 5], ['ArrowLeft', 'ArrowUp', 7], ['w', 'd', 1], ['a', 's', 5], ['w', 'ArrowRight', 1]]) {
      did = []; down(a); wait(30); down(b); wait(70); up(a); wait(40); up(b); wait(900); expect(did, `${a} ${b}`).toEqual([to]);
    }
  });
  it('goes on walking when an arrow only turned in first person', () => {
    now.facing = 0; down('a'); wait(60); expect(did).toEqual([6]); down('ArrowLeft'); up('ArrowLeft'); expect(did).toEqual([6, 'turn']); wait(240); expect(did).toEqual([6, 'turn', 6]); up('a'); wait(900); expect(did.length).toBe(3);
  });
});
describe('a gamepad', () => {
  const setup = (mode = 'play', first = false) => {
    const log = [], pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }, say = (n) => (...a) => { log.push([n, ...a]); }, s = { mode, t: 0, log, pad, first, ready: true };
    s.wheel = { open: false, at: null, show() { this.open = true; }, point(i) { this.at = i ?? this.at; }, hide() { this.open = false; const a = this.at; this.at = null; return a === null ? null : `item ${a}`; } };
    s.g = new Gamepad({ mode: () => s.mode, ready: () => s.ready, act: (a) => log.push(a), menu: say('menu'), cancel: say('cancel'), point: say('point'), look: say('look'), move: say('move'), press: say('press'), wheel: s.wheel, pair: { down: say('down'), up: say('up'), clear() {} }, first: () => s.first, used() {}, pads: () => [null, pad] });
    s.run = (ms = 16) => { for (const end = s.t + ms; s.t < end;) s.g.poll(s.t += 16); return log.splice(0); }; s.set = (i, on) => { pad.buttons[i].pressed = on; }; s.tap = (i) => { s.set(i, true); const a = s.run(); s.set(i, false); return [...a, ...s.run()]; }; s.stick = (x, y) => { pad.axes[0] = x; pad.axes[1] = y; }; s.run(); return s;
  };
  it('points without moving, and steps on A', () => {
    const s = setup(); s.stick(0.8, -0.8); expect(s.run(200)).toEqual([['point', 1]]); expect(s.tap(0)).toEqual([{ do: 'walk', step: 1, run: false }]); s.set(6, true); expect(s.tap(0)).toEqual([{ do: 'walk', step: 1, run: true }]);
    s.set(6, false); s.set(0, true); expect(s.run(700).length).toBe(1 + 3); s.ready = false; expect(s.run(700)).toEqual([]);
  });
  it('does the common things, and what can be done here or there', () => {
    const s = setup(); expect([2, 3, 0, 1, 9].map((b) => s.tap(b)[0])).toEqual([{ do: 'key', key: 's' }, { do: 'bag' }, { do: 'here' }, ['menu', null], { do: 'settings' }]); s.stick(1, 0); s.run(); expect(s.tap(1)).toEqual([['menu', 2]]);
    expect(setup('play', true).tap(0)).toEqual([{ do: 'walk', step: 0, run: false }]);
  });
  it('goes in behind the eyes and out again with a press of the right stick', () => { for (const first of [false, true]) expect(setup('play', first).tap(11)).toEqual([{ do: 'view' }]); });
  it('has a ring: hold, point, let go', () => { const s = setup(); s.set(4, true); s.run(); s.stick(0, 1); s.run(); s.stick(0, 0); s.run(); s.set(4, false); expect(s.run()).toEqual([{ do: 'key', key: 'item 4' }]); s.set(4, true); s.run(); s.set(4, false); expect(s.run()).toEqual([]); });
  it('works dialogs, and what was held before one opened does not press anything in it', () => {
    const s = setup(); s.stick(0, 1); s.set(0, true); s.run(); s.mode = 'dialog'; expect(s.run(900)).toEqual([]); s.stick(0, 0); s.set(0, false); s.run(); expect(s.tap(13)).toEqual([['move', [0, 1]]]); expect(s.tap(0)).toEqual([['press']]); expect(s.tap(1)).toEqual([['cancel']]);
    s.set(15, true); expect(s.run(600).length).toBeGreaterThan(2); s.set(15, false); s.run(); s.mode = 'way'; s.run(); expect(s.tap(14)).toEqual([{ do: 'walk', step: 6 }, ['up', 6]]); s.mode = 'spot'; s.run(); s.set(12, true); s.set(15, true); expect(s.run()).toEqual([{ do: 'walk', step: 1, run: false }]);
  });
  it('goes to the nearest button in a direction', () => {
    const box = (left, top, width = 40, height = 20) => ({ left, top, width, height, right: left + width, bottom: top + height }), at = [box(0, 0), box(50, 0), box(100, 0), box(0, 40, 200), box(60, 80)];
    expect(nearest(at[0], at, [1, 0])).toBe(1); expect(nearest(at[0], at, [0, 1])).toBe(3); expect(nearest(at[3], at, [0, 1])).toBe(4); expect(nearest(at[0], at, [-1, 0])).toBe(-1);
  });
});
