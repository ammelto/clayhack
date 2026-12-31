// Drawers that a finger pulls away (ui/drawer.js). There is no page here, so there are only as many parts of one as it takes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closes, Drawers } from '../src/ui/drawer.js';

let on, shut;
const panel = (more = {}) => { const e = { dataset: {}, style: {}, isConnected: true, offsetHeight: 300, offsetWidth: 380, scrollTop: 0, scrollHeight: 300, clientHeight: 300, scrollLeft: 0, parentElement: null, getBoundingClientRect: () => ({ left: 0, top: 280, right: 380, bottom: 580, width: 380, height: 300 }), getClientRects: () => (e.isConnected ? [1] : []), closest: (s) => (s === '.panel' ? e : null), ...more }; return e; };
const make = (kind = {}, calm = false) => { on = new EventTarget(); shut = vi.fn((e) => { e.isConnected = false; }); return new Drawers([{ on: '.panel', shut, ...kind }], { on, calm: () => calm }); };
let clock; const send = (type, from, points, more = {}) => { const e = new Event(type, { cancelable: true }); Object.defineProperties(e, { target: { value: from }, timeStamp: { value: clock }, touches: { value: points.map(([x, y]) => ({ clientX: x, clientY: y })) }, ...Object.fromEntries(Object.entries(more).map(([k, value]) => [k, { value }])) }); on.dispatchEvent(e); return e; };
// A finger that goes so far in so many ms, and lets go, perhaps after a rest.
const drag = (e, dx, dy, ms = 400, { rest = 0, from = e, end = 'touchend' } = {}) => { send('touchstart', from, [[190, 300]]); let last; for (let i = 1; i <= 10; i++) { clock += ms / 10; last = send('touchmove', from, [[190 + (dx * i) / 10, 300 + (dy * i) / 10]]); } clock += rest; const half = e.style.translate; send(end, from, []); return { half, last }; };
beforeEach(() => { vi.useFakeTimers(); clock = 1000; vi.stubGlobal('innerHeight', 580); vi.stubGlobal('innerWidth', 382); vi.stubGlobal('getComputedStyle', (e) => ({ overflowY: e.overflow || 'visible', overflowX: 'visible' })); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('pulling a drawer', () => {
  it('goes along with the finger, and is closed when it was pulled far enough', () => {
    make(); const e = panel(), { half, last } = drag(e, 0, 150); expect(half).toBe('0px 150px'); expect(last.defaultPrevented).toBe(true); expect(shut).not.toHaveBeenCalled(); expect(e.dataset.drawer).toBe('away');
    vi.runAllTimers(); expect(shut).toHaveBeenCalledTimes(1); expect(e.style.translate).toBe(''); expect(e.dataset.drawer).toBeUndefined();
  });
  it('springs back when it was pulled only a little', () => { make(); const e = panel(); drag(e, 0, 40, 400, { rest: 200 }); expect(e.dataset.drawer).toBe('free'); expect(e.style.translate).toBe('0px 0px'); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); expect(e.style.translate).toBe(''); });
  it('is closed by a short flick, but not by a finger that stopped before it let go', () => { make(); drag(panel(), 0, 60, 80); vi.runAllTimers(); expect(shut).toHaveBeenCalledTimes(1); make(); drag(panel(), 0, 60, 80, { rest: 300 }); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); });
  it('needs less of a pull the smaller it is', () => { expect(closes(60, 0, 150)).toBe(true); expect(closes(60, 0, 400)).toBe(false); expect(closes(110, 0, 900)).toBe(true); expect(closes(10, 5, 900)).toBe(false); });
  it('leaves a tap, a push to the side and a push the other way alone', () => { make(); for (const [x, y] of [[0, 2], [90, 20], [0, -90]]) { const e = panel(), { last } = drag(e, x, y); expect(last.defaultPrevented).toBe(false); expect(e.style.translate).toBeUndefined(); } vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); });
  it('lets a list that is scrolled down go back up first', () => {
    make(); const e = panel(), list = { overflow: 'auto', scrollTop: 40, parentElement: e, closest: e.closest }; expect(drag(e, 0, 150, 400, { from: list }).half).toBeUndefined(); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled();
    list.scrollTop = 0; drag(e, 0, 150, 400, { from: list }); vi.runAllTimers(); expect(shut).toHaveBeenCalledTimes(1);
  });
  it('springs back when a second finger comes down, or when the phone takes the touch away', () => {
    make(); const e = panel(); send('touchstart', e, [[190, 300]]); clock += 50; send('touchmove', e, [[190, 420]]); expect(e.dataset.drawer).toBe('held'); send('touchmove', e, [[190, 430], [90, 300]]); expect(e.dataset.drawer).toBe('free'); send('touchend', e, []); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled();
    drag(e, 0, 200, 400, { end: 'touchcancel' }); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); expect(e.style.translate).toBe('');
  });
  it('leaves what is dragged for something else alone, like a thing in the bag', () => { make({ but: '.thing' }); const e = panel(), thing = { closest: (s) => (s === '.panel' ? e : /\.thing/.test(s) ? thing : null), parentElement: e }; drag(e, 0, 150, 400, { from: thing }); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); });
  it('does not close twice, nor what something else has closed meanwhile', () => { make(); const e = panel(); drag(e, 0, 150); drag(e, 0, 150); vi.runAllTimers(); expect(shut).toHaveBeenCalledTimes(1); make(); const f = panel(); drag(f, 0, 150); f.isConnected = false; vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); });
  it('closes at once for those who want no motion', () => { make({}, true); drag(panel(), 0, 150); expect(shut).toHaveBeenCalledTimes(1); });
});
describe('drawers that are not at the bottom', () => {
  it('go back to the side they came from', () => { make({ way: () => 'right' }); const e = panel(); expect(drag(e, 0, 200).half).toBeUndefined(); expect(drag(e, 150, 0).half).toBe('150px 0px'); vi.runAllTimers(); expect(shut).toHaveBeenCalledTimes(1); });
  it('are no drawers when they say so', () => { make({ way: () => null }); drag(panel(), 0, 200); vi.runAllTimers(); expect(shut).not.toHaveBeenCalled(); });
  it('come up again by themselves if there is something smaller in their place', () => { make({ again: true, shut: () => {} }); const e = panel(); drag(e, 0, 200); vi.advanceTimersByTime(170); expect(e.dataset.drawer).toBe('free'); vi.runAllTimers(); expect(e.dataset.drawer).toBeUndefined(); });
  it('can be pulled open, and a short pull is enough', () => { make({ way: () => 'up', stays: true }); const e = panel(); expect(drag(e, 0, -40).half).toBe('0px -12px'); expect(shut).toHaveBeenCalledTimes(1); });
});
