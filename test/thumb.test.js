// Playing with fingers: where a thumb takes the hero, when it stops, what two fingers do, and what is under the other thumb.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bend, footing, stops, watch } from '../src/game/footing.js';
import { State } from '../src/game/state.js';
import { Fingers } from '../src/ui/controls/fingers.js';
import { AGAIN, FIRST, REACH, SETTLE, SLOW, Thumb, wayOf } from '../src/ui/controls/thumb.js';
import { quick } from '../src/ui/prompts.js';

const [N, NE, E, SE, S, SW, W, NW] = [0, 1, 2, 3, 4, 5, 6, 7], Q = Math.PI / 4, at = (deg, r = 40) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const SYM = { '.': 'S_room', '#': 'S_corr', '|': 'S_vwall', '-': 'S_hwall', ' ': 'S_stone', '+': 'S_vcdoor', o: 'S_vodoor', n: 'S_ndoor', '}': 'S_water', '^': 'S_pit', '<': 'S_upstair', '>': 'S_dnstair', _: 'S_throne' };
// A little map. @ is the hero, on `under`; m is somebody, and d the hero's dog, both on a floor; 0 is a boulder.
function world(rows, { under = '.', thing = null, hp = 10, place = 'Dlvl:2' } = {}) {
  const s = new State(); s.status.hp = hp; s.place = place; rows.forEach((r, y) => [...r].forEach((c, x) => {
    const who = c === '@' ? { id: 1, name: 'valkyrie', hero: true } : c === 'm' ? { id: 7, name: 'jackal' } : c === 'd' ? { id: 8, name: 'little dog', pet: true } : null; if (c === '@') s.cursor = { x, y };
    s.apply({ t: 'cell', x, y, terrain: { sym: c === '@' ? SYM[under] : SYM[c] || 'S_room' }, who, thing: c === '@' ? thing : c === '0' ? { kind: 'object', name: 'boulder' } : null });
  })); return s;
}

describe('where a thumb points', () => {
  it('is one of eight ways on the map, whichever way the camera looks', () => {
    for (let w = 0; w < 8; w++) { expect(wayOf(...at(w * 45)).way).toBe(w); expect(wayOf(...at(w * 45 + 15)).way).toBe(w); expect(wayOf(...at(0), w * Q).way).toBe(w); } expect(wayOf(...at(15)).lean).toBeGreaterThan(0); expect(wayOf(...at(-15)).lean).toBeLessThan(0);
  });
  it('does not flutter between two of them', () => { expect(wayOf(...at(24), 0, N).way).toBe(N); expect(wayOf(...at(21), 0, NE).way).toBe(NE); expect(wayOf(...at(40), 0, N).way).toBe(NE); });
});

describe('where that takes the hero', () => {
  it('goes along a wall, to the side the thumb leans to, and never round a corner', () => {
    const s = world(['---', '.@.', '...']); expect(bend(s, NE, 0.2)).toBe(E); expect(bend(s, NW, -0.2)).toBe(W); expect(bend(s, N, 0.2)).toBe(N); expect(bend(s, E, -0.3)).toBe(E);
    const hall = world(['  #', ' @ ', '#  ']); expect(bend(hall, N, 0.1)).toBe(NE); expect(bend(hall, E, -0.1)).toBe(NE); expect(bend(hall, W, 0.1)).toBe(SW); expect(bend(hall, NW, 0.1)).toBe(NW);
  });
  it('goes straight through a doorway, but aslant where there is no door in it', () => {
    const s = world(['|..', 'o@.', '|..']); expect(footing(s, W)).toBe('yes'); expect(bend(world(['.|.', '.o@', '.|.'].map((r) => r)), SW, 0.2)).toBe(W); expect(bend(world(['...', '-@-', '...'], { under: 'o' }), NE, 0.1)).toBe(N); expect(bend(world(['...', '-@-', '...'], { under: 'n' }), NE, 0.1)).toBe(NE);
  });
  it('never bends into anything there is to think about', () => { for (const c of ['}', '^', 'm', '0', '+']) expect(bend(world([` ${c} `, ' @ ', '   ']), NE, -0.2), c).toBe(NE); const s = world([' m ', ' @ ', '   ']); expect(bend(s, N, 0)).toBe(N); expect(bend(world([' d ', ' @ ', '   ']), NE, -0.2)).toBe(N); });
  it('leaves a blind hero alone', () => { const s = world(['---', '.@.', '...']); s.conditions = ['blind']; expect(bend(s, NE, 0.2)).toBe(NE); });
});

describe('a walk ends', () => {
  const go = (s, x, y) => { s.cursor = { x, y }; return s; };
  it('not while the hero gets somewhere', () => { const s = world(['...', '.@.', '...']), was = watch(s, E); expect(stops(was, go(s, 2, 1))).toBeNull(); });
  it('when they do not, except that a door has opened', () => { const s = world(['...', '.@|', '...']); expect(stops(watch(s, E), s)).toBe('bump'); const d = world(['...', '.@+', '...']), was = watch(d, E); d.apply({ t: 'cell', x: 2, y: 1, terrain: { sym: 'S_vodoor' } }); expect(stops(was, d)).toBeNull(); });
  it('when something hurts, somebody turns up, or comes right up to them, but not because of a pet or of one who was there', () => {
    const hurt = world(['...', '.@.', '...']), a = watch(hurt, E); hurt.status.hp = 9; expect(stops(a, go(hurt, 2, 1))).toBe('danger'); const s = world(['.....', '.@...', '.....']), b = watch(s, E), come = (who, x) => s.apply({ t: 'cell', x, y: 1, terrain: { sym: 'S_room' }, who });
    come({ id: 8, name: 'little dog', pet: true }, 4); expect(stops(b, go(s, 2, 1))).toBeNull(); come({ id: 7, name: 'jackal' }, 4); expect(stops(b, s)).toBe('danger'); go(s, 1, 1); const c = watch(s, E); expect(stops(c, go(s, 2, 1))).toBeNull(); const d = watch(s, E); expect(stops(d, go(s, 3, 1))).toBe('danger'); expect(stops(watch(s, W), s)).toBe('bump');
  });
});

describe('a thumb', () => {
  let t, went, aimed, now, seen; const wait = (ms) => vi.advanceTimersByTime(ms);
  beforeEach(() => { vi.useFakeTimers(); went = []; aimed = []; now = { does: 'walk', ready: true, bearing: 0 }; t = new Thumb({ now: () => now, go: (w) => went.push(w), aim: (w) => aimed.push(w), show: (a) => { seen = a; } }); }); afterEach(() => vi.useRealTimers());
  it('takes one step for a flick, and goes on while it is held', () => { t.down(0, 0); expect(went).toEqual([]); t.move(5, 0); expect(went).toEqual([]); t.move(40, 0); expect(went).toEqual([E]); wait(100); t.up(); wait(2000); expect(went).toEqual([E]); expect(seen).toBeNull(); t.down(0, 0); t.move(0, 46); wait(FIRST + AGAIN * 2 + 5); expect(went).toEqual([E, S, S, S, S]); });
  it('never goes faster than a square takes to walk, and slower for a thumb that hardly pushes', async () => {
    const src = (await import('node:fs')).readFileSync(new URL('../src/view/actors.js', import.meta.url), 'utf8'), walk = +/LAST = \{ move: ([\d.]+)/.exec(src)[1] * 1000; expect(walk).toBeGreaterThan(0); for (const ms of [FIRST, SLOW, AGAIN]) expect(ms).toBeGreaterThan(walk * 1.1);
    const steps = (far) => { went.length = 0; t.down(0, 0); t.move(far, 0); wait(5000); t.up(); return went.length; }; expect(steps(46)).toBeGreaterThan(steps(18) * 1.2);
  });
  it('goes the way of the push, and not of how the thumb came down', () => { t.down(0, 0); t.move(15, 0); expect(went).toEqual([]); t.move(6, 32); expect(went).toEqual([S]); t.up(); went.length = 0; t.down(0, 0); t.move(18, 0); expect(went).toEqual([]); t.up(); expect(went).toEqual([E]); went.length = 0; t.down(0, 0); t.move(18, 0); wait(SETTLE + 1); expect(went).toEqual([E]); t.up(); expect(went).toEqual([E]); });
  it('turns without being lifted, even right round, and stands still in the middle', () => { t.down(0, 0); t.move(200, 0); expect(t.x).toBe(200 - REACH); wait(AGAIN); t.move(200 - REACH * 2, 0); expect(went).toEqual([E, W]); t.move(t.x + 3, t.y); wait(2000); expect(went).toEqual([E, W]); });
  it('waits for NetHack, and never answers what it asks meanwhile', () => { t.down(0, 0); now.ready = false; t.move(40, 0); wait(500); expect(went).toEqual([]); now.ready = true; wait(30); expect(went).toEqual([E]); now.does = null; wait(2000); now.does = 'walk'; wait(2000); t.move(0, 40); wait(2000); expect(went).toEqual([E]); });
  it('goes on another way after a bump, but has to be lifted after danger', () => { t.down(0, 0); t.move(40, 0); t.halt('bump'); wait(1000); expect(went).toEqual([E]); t.move(0, 40); expect(went).toEqual([E, S]); t.halt('danger'); wait(500); t.move(-40, 0); wait(1000); expect(went).toEqual([E, S]); t.up(); t.down(0, 0); t.move(-40, 0); expect(went).toEqual([E, S, W]); });
  it('goes on along the wall when the camera comes round behind the hero, and straight on is always straight on', () => {
    t.down(0, 0); t.move(46, 0); expect(went).toEqual([E]); now.bearing = Math.PI / 2; now.lags = true; wait(FIRST + 5); now.lags = false; wait(AGAIN * 4); expect(new Set(went)).toEqual(new Set([E]));      // a push to the right is not a walk in a circle
    t.move(0, 0); t.move(46, 0); wait(AGAIN + 5); expect(went.at(-1)).toBe(S); t.up(); went.length = 0;      // but a new one goes by the picture as it is now
    t.down(0, 0); t.move(0, -46); expect(went).toEqual([E]); now.bearing = Math.PI; wait(FIRST + 5); expect(went.at(-1)).toBe(S);
  });
  it('is not turned by a camera that is still on its way', () => { t.down(0, 0); t.move(46, 0); now.bearing = Math.PI / 2; now.lags = true; t.move(0, 40); expect(went.at(-1)).toBe(E); now.lags = false; });
  it('aims while it is down, and chooses when it is lifted', () => { now.does = 'aim'; t.down(0, 0); t.move(40, 0); t.move(0, 40); wait(1000); expect([went, aimed]).toEqual([[], [E, S]]); t.up(); expect([went, aimed.at(-1)]).toEqual([[S], null]); t.down(0, 0); t.move(40, 0); t.up(true); t.down(0, 0); t.move(40, 0); t.move(2, 0); t.up(); expect(went).toEqual([S]); });
});

describe('fingers', () => {
  let f, log, walks, thumb; const e = (pointerId, clientX, clientY) => ({ pointerId, clientX, clientY }), say = (n) => (...a) => log.push([n, ...a]), did = () => [...new Set(log.map((l) => l[0]))];
  beforeEach(() => { vi.useFakeTimers(); log = []; walks = true; thumb = { down: say('down'), move: say('push'), up: say('up') }; f = new Fingers({ thumb, walks: () => walks, tap: say('tap'), hold: say('hold'), look: say('look'), zoom: say('zoom'), twist: say('twist') }); }); afterEach(() => vi.useRealTimers());
  const two = (path) => { const [a, b] = path(0); f.down(e(1, ...a)); f.down(e(2, ...b)); for (let i = 1; i <= 20; i++) { const [c, d] = path(i / 20); f.move(e(1, ...c)); f.move(e(2, ...d)); } f.up(e(1, 0, 0)); f.move(e(2, 300, 300)); f.up(e(2, 0, 0)); };
  it('tap, hold and push, each only that', () => { f.down(e(1, 50, 50)); f.move(e(1, 54, 50)); f.up(e(1, 54, 50)); expect(did()).toEqual(['tap']); log = []; f.down(e(1, 50, 50)); vi.advanceTimersByTime(600); f.move(e(1, 90, 50)); f.up(e(1, 90, 50)); expect(did()).toEqual(['hold']); log = []; f.down(e(1, 50, 50)); f.move(e(1, 90, 50)); vi.advanceTimersByTime(900); f.up(e(1, 90, 50)); expect(did()).toEqual(['down', 'push', 'up']); });
  it('pinch without turning, twist, and slide without coming closer', () => {
    two((k) => [[100 - 40 * k, 100 + 3 * k], [160 + 40 * k, 100]]); expect(did()).toEqual(['zoom']); expect(log.every((l) => l[1] < 1)).toBe(true); log = []; two((k) => [[100 + 40 * k, 100], [160 + 40 * k, 100 + 2 * k]]); expect(did()).toEqual(['look']); expect(log[0][1]).toBeLessThan(0);
    log = []; two((k) => [[130 - 60 * Math.cos(k), 100 - 60 * Math.sin(k)], [130 + 60 * Math.cos(k), 100 + 60 * Math.sin(k)]]); expect(did()).toContain('twist'); expect(did()).not.toContain('look'); expect(log.filter((l) => l[0] === 'twist').reduce((n, l) => n + l[1], 0)).toBeCloseTo(1, 0);
  });
  it('take a walk back when the second one comes down, and nothing is tapped by the way', () => { f.down(e(1, 50, 50)); f.move(e(1, 90, 50)); f.down(e(2, 150, 50)); expect(log.at(-1)).toEqual(['up', true]); f.up(e(2, 150, 50)); f.up(e(1, 90, 50)); expect(did()).not.toContain('tap'); });
  it('do not walk where nobody is to walk', () => { walks = false; f.down(e(1, 50, 50)); f.move(e(1, 50, 10)); f.up(e(1, 50, 10)); expect(did()).toEqual([]); });
});

describe('the button under the other thumb', () => {
  const what = (o) => quick(world(['@'], o)).map((b) => b.what), apple = { kind: 'object', name: 'apple', cls: 'food' };
  it('is for what is at the hero’s feet, and otherwise for searching', () => {
    expect(what()).toEqual(['Search']); expect(what({ under: '>' })).toEqual(['Go down']); expect(what({ thing: apple })).toEqual(['Pick up', 'Eat']); expect(what({ under: '>', thing: apple })).toEqual(['Pick up', 'Eat', 'Go down']); expect(what({ thing: { kind: 'object', name: 'chest', cls: 'tool' } })).toEqual(['Open', 'Pick up']); expect(what({ under: '_' })).toEqual(['Sit']);
  });
  it('does not offer the way out of the game', () => { expect(what({ under: '<' })).toEqual(['Go up']); expect(what({ under: '<', place: 'Dlvl:1' })).toEqual(['Search']); });
});
