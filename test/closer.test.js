// Zooming on the finished sculpture (view/sculpture/view.js, path.js): from all of it to a level or the trophy room, from there to a figure, and back out; and the tablet of a treasure and the sign of a level, whose pages are turned by clicks on them (ui/trophy.js).
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Path, THERE } from '../src/view/sculpture/path.js';
import { FORGET, HOLD, REST, STIFF } from '../src/view/zoom.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { about } = await import('../src/game/closing.js'), { View, heldAt, leavesOf } = await import('../src/view/sculpture/view.js'), { tour } = await import('../src/ui/trophy.js');
const A = { x: 0, y: 0, z: 0, turn: 0.2, tilt: 0.4, far: 40 }, B = { x: 8, y: 2, z: -4, turn: 1, tilt: 0.8, far: 8 };

describe('the way from one stop to the next', () => {
  it('goes straight from one to the other, a little more with every turn, and ends just there', () => {
    const p = new Path(A, B, { index: 1, was: 0, now: 0 }); expect(p.at(0)).toEqual(A); expect(p.at(1)).toEqual(B); let was = A, n = 0; while (!p.done) { const v = p.by(0.9, (n += 20)); expect(v.far).toBeLessThan(was.far); expect(v.x).toBeGreaterThan(was.x); expect(v.turn).toBeGreaterThanOrEqual(was.turn); expect((v.x - A.x) / (B.x - A.x)).toBeCloseTo((A.far - v.far) / (A.far - B.far), 6); was = v; } expect(was).toEqual(B); expect(n / 20).toBeGreaterThan(10);
  });
  it('is at the next stop from half way on', () => { const p = new Path(A, B, { index: 1, was: 0, now: 0 }); while (p.p < 0.45) p.by(0.95, 1); expect(p.stop).toBe(0); while (p.p < 0.5) p.by(0.95, 1); expect(p.stop).toBe(1); });
  it('stays where it is left, but goes on by itself when it is nearly there', () => { const p = new Path(A, B, { index: 1, was: 0, now: 0 }); p.by(0.6, 0); expect(p.rest(REST - 1)).toBeNull(); expect(p.rest(REST + 1)).toBeNull(); while (p.p < THERE) p.by(0.9, 1000); expect(p.rest(1000 + REST + 1)).toBe('on'); });
  it('gives way only to somebody who means it, and goes back otherwise', () => {
    const p = new Path(B, A, { index: 0, was: 1, stiff: true, now: 0 }); p.by(1.2, 0); expect([p.open, p.stop, p.rest(REST + 1)]).toEqual([false, 1, 'back']); expect(p.at().far).toBeLessThan(B.far * 1.15); for (let i = 0; i < 9; i++) p.by(1.2, 9); expect(p.open).toBe(false);      // a flick
    p.by(1.2, HOLD); expect(p.open).toBe(true); expect(p.push).toBeGreaterThan(STIFF); expect(p.goes(1, HOLD + FORGET)).toBe(true); expect(p.goes(1, HOLD + FORGET + 1)).toBe(false); expect(p.goes(-1, HOLD)).toBe(false);
  });
});

// Two levels, to the left and to the right, and the trophy room in the middle with a hero and a cup in it. What is under the pointer is said by `on`.
const box = (x, y, z, r) => new THREE.Box3(new THREE.Vector3(x - r, y - r, z - r), new THREE.Vector3(x + r, y + r, z + r));
function view({ calm = false } = {}) {
  const one = { s: 1, open: true, at: { turn: 0.5 } }, two = { s: 2, at: { turn: -0.6 } }, things = new Map([['hero', { userData: { box: box(-1, 1, 0, 0.5) } }], ['cup', { userData: { box: box(1, 1, 0, 0.3) } }]]);
  const v = Object.create(View.prototype); Object.assign(v, { over: true, on: true, held: false, tablet: null, leaves: null, asideGoal: 0, aside: 0, path: null, landed: -Infinity, wheeled: -Infinity, camera: { aspect: 1.6 }, whole: box(0, 0, 0, 14), room: box(0, 2, 0, 3), stage: { calm, renderer: { domElement: { clientWidth: 1600, clientHeight: 1000, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 1000 }) } } } });
  v.trophy = { cave: { pieces: [{ storey: one, box: box(-9, 0, 0, 2) }, { storey: two, box: box(9, 0, 0, 2) }] }, room: { things, treasures: new Map([...things.keys()].map((k) => [k, { title: k, lines: [{ text: `a ${k}` }] }])), lift: vi.fn(), move: () => false, spot: (k) => things.get(k).userData.box.getCenter(new THREE.Vector3()) } };
  v.stops = [{ kind: 'level', s: two, name: 'Two', lines: [{ text: 'A fountain.' }] }, { kind: 'level', s: one, name: 'One', lines: [{ text: 'Nothing of note.' }] }, { kind: 'whole', name: 'All' }, { kind: 'room', name: 'Room' }, { kind: 'treasure', key: 'hero', name: 'Hero' }, { kind: 'treasure', key: 'cup', name: 'Cup' }]; v.home = 2; v.index = 2;
  v.holdUp = vi.fn(() => { v.held = true; v.shows = v.index; v.asideGoal = 1; v.leaves = [[]]; }); v.on = null; v.under = vi.fn(() => v.on); v.told = []; v.onMove = (o) => v.told.push(o); v.at = { x: 0, y: 0, z: 0, turn: 0.2, tilt: 0.42, far: 60 }; v.goal = { ...v.at }; v.visit(2, true); return v;
}
const TWO = 0, ONE = 1, WHOLE = 2, ROOM = 3, HERO = 4, CUP = 5; let clock = 1e6;
// Turns the wheel n times, some 50 ms apart, and then leaves it alone until everything is at rest.
const wheel = (v, by, n = 1) => { for (let i = 0; i < n; i++) v.zoom(by, 800, 500, (clock += 50)); }, rest = (v) => { const real = vi.spyOn(performance, 'now').mockImplementation(() => clock); for (let i = 0; i < 200; i++) { clock += 25; v.step(0.025); } real.mockRestore(); }, there = (v) => { const want = v.viewOf(v.stops[v.index]); for (const n of ['x', 'y', 'z', 'far', 'tilt', 'turn']) expect(v.at[n], n).toBeCloseTo(want[n], 2); };
const until = (v, by, index, most = 60) => { let n = 0; while (v.index !== index && n++ < most) wheel(v, by); expect(v.index).toBe(index); return n; };

describe('zooming on the finished sculpture', () => {
  for (const [name, on, index] of [['a level', ONE, ONE], ['another one', TWO, TWO], ['the trophy room', ROOM, ROOM], ['the trophy room, if it is a figure in it', CUP, ROOM]]) it(`goes from all of it to what is under the pointer: ${name}`, () => {
    const v = view(); v.on = { index: on }; until(v, 0.88, index); wheel(v, 0.88, 12); rest(v); expect(v.index).toBe(index); there(v); });
  it('goes on from the room to a figure, and by bare clay only nearer to the room', () => { const v = view(); v.visit(ROOM, true); v.on = { index: CUP }; until(v, 0.88, CUP); wheel(v, 0.88, 4); rest(v); there(v); const w = view(); w.visit(ROOM, true); w.on = { index: ROOM, bare: true }; const { far } = w.goal; wheel(w, 0.88, 2); rest(w); expect(w.index).toBe(ROOM); expect(w.goal.far).toBeLessThan(far * 0.85); });
  it('goes back out one step after the other, and puts down what was held up to read', () => {
    const v = view(); v.visit(CUP, true); v.read(); expect(v.held).toBe(true); until(v, 1.15, ROOM); expect([v.held, v.key]).toEqual([false, null]); expect(v.told.at(-1)).toMatchObject({ kind: 'room', open: false }); while (v.path && !v.path.done) wheel(v, 1.15); rest(v); expect(v.index).toBe(ROOM); there(v); until(v, 1.15, WHOLE); wheel(v, 1.15, 12); rest(v); expect(v.index).toBe(WHOLE); expect(v.goal.far).toBeGreaterThanOrEqual(v.far().far * 0.99); expect(v.goal.far).toBeLessThanOrEqual(v.far().far * 1.4 + 1e-6);
    v.visit(ONE, true); until(v, 1.15, WHOLE); });
  it('does not leave a stop for a nudge', () => { for (const i of [ONE, ROOM, HERO]) { const v = view(); v.visit(i, true); if (i === HERO) v.read(); const { far } = v.goal; wheel(v, 1.15); rest(v); expect(v.index).toBe(i); expect(v.held).toBe(i === HERO); expect(v.goal.far).toBeCloseTo(far, 5); } });
  it('stops at each stop when the wheel runs on by itself', () => { const v = view(); v.on = { index: ONE }; for (let i = 0; i < 30; i++) v.zoom(0.85, 800, 500, (clock += 16)); expect(v.index).toBe(ONE); rest(v); there(v); });
  it('comes back from close by first to where all of a level is seen', () => { const v = view(); v.visit(ONE, true); v.on = { index: ONE }; const { far } = v.goal; wheel(v, 0.88, 5); rest(v); expect(v.goal.far).toBeLessThan(far * 0.6); expect(v.index).toBe(ONE); wheel(v, 1.5, 2); expect([v.goal.far, v.index]).toEqual([far, ONE]); });
  it('goes out to the side one has turned it to, and into a level from its own', () => { const v = view(); v.visit(ONE, true); v.turn(-300, 0); const { turn } = v.goal; until(v, 1.15, WHOLE); wheel(v, 1.15, 12); rest(v); expect(v.at.turn).toBeCloseTo(turn, 3); v.on = { index: TWO }; until(v, 0.88, TWO); wheel(v, 0.88, 9); rest(v); expect(Math.sin(v.at.turn)).toBeCloseTo(Math.sin(-0.6), 2); });
  it('knows where one has slid to', () => { const v = view(); v.visit(HERO, true); v.read(); v.on = { index: ROOM, bare: true }; v.slide(3, 0); rest(v); expect([v.index, v.held]).toEqual([HERO, true]); v.slide(-900, 0); rest(v); expect([v.index, v.held]).toEqual([ROOM, false]); });
  it('takes a slide half way out for no more than that', () => { const v = view(); v.visit(ONE, true); until(v, 1.1, WHOLE); rest(v); expect(v.goal.far).toBeLessThan(v.far().far * 0.7); v.on = { index: TWO }; v.slide(2, 1); rest(v); expect(v.index).toBe(WHOLE); v.on = { index: TWO }; v.goal.far = v.viewOf(v.stops[TWO]).far * 1.2; v.slide(2, 1); rest(v); expect(v.index).toBe(TWO); });
  it('is there at once with reduced motion', () => { const v = view({ calm: true }); v.on = { index: ONE }; until(v, 0.8, ONE); expect(v.at).toEqual(v.goal); });
  it('goes by the arrows only from one level to the next, or one treasure to the next', () => { const v = view(), to = (from, by) => { v.visit(from, true); v.go(by); return v.index; }; expect([to(ONE, 1), to(ONE, -1), to(TWO, -1), to(HERO, -1), to(HERO, 1), to(CUP, 1), to(WHOLE, -1), to(WHOLE, 1), to(ROOM, 1), to(ROOM, -1)]).toEqual([ONE, TWO, TWO, HERO, CUP, CUP, ONE, ROOM, HERO, WHOLE]); });
});

describe('the tablet', () => {
  // As it is with so many pages, 1600 by 1000 dots of picture.
  const paged = (v, many) => { v.holdUp = vi.fn((leaf = 0) => { v.held = true; v.asideGoal = 1; v.shows = v.index; v.leaf = leaf; v.leaves = Array.from({ length: many }, () => []); v.tablet = { userData: { w: 3.3, h: 3.6 } }; }); v.putDown = () => { v.tablet = null; v.held = false; v.asideGoal = 0; v.leaves = null; }; return v; };
  const sides = (v) => { const [l, t, w, h] = v.frame; return [[l + w * 0.1, t + h / 2], [l + w * 0.9, t + h / 2]]; };
  it('is held up by a click on its treasure, from anywhere, and another click there leaves it', () => { for (const from of [WHOLE, ONE, ROOM, HERO, CUP]) { const v = paged(view(), 3); v.visit(from, true); v.holdUp.mockClear(); v.on = { index: CUP }; v.pick(100, 900); expect([v.index, v.held, v.shows, v.leaf]).toEqual([CUP, true, CUP, 0]); expect(v.holdUp).toHaveBeenCalledTimes(1); v.pick(...sides(v)[1]); v.pick(100, 900); expect([v.held, v.leaf]).toEqual([true, 1]); v.on = { index: HERO }; v.pick(100, 900); expect([v.shows, v.leaf]).toEqual([HERO, 0]); } });
  it('turns its pages by a click on either half, as far as there are any, and stays up', () => { const v = paged(view(), 3), seen = []; v.on = { index: CUP }; v.pick(100, 900); const [back, on] = sides(v); for (const p of [back, on, on, on, back, back, back]) { v.pick(...p); seen.push(v.leaf); } expect(seen).toEqual([0, 1, 2, 2, 1, 0, 0]); expect([v.held, v.index]).toEqual([true, CUP]); expect([v.leafAt(...back), v.leafAt(...on), v.leafAt(100, 900)]).toEqual([null, 1, null]); });
  it('tells of a level what NetHack said of it, the note of the player, and whom the hero first slew there', () => {
    const f = (o) => ({ dungeon: 'The Dungeons of Doom', title: 'Level 5', note: '', here: false, lines: [], ...o }); expect(about(f({}))).toEqual(['Nothing of note.']);
    expect(about(f({ note: 'good shop', here: true, lines: ['Oracle of Delphi.', 'Many fountains.', 'Final resting place for', 'Fred, killed by a newt.'] }), ['newt', 'jackal', 'newt'])).toEqual(['"good shop"', 'You were here.', 'Oracle of Delphi.', 'Many fountains.', 'Final resting place for Fred, killed by a newt.', 'First of their kind slain here: newt, jackal.']);
  });
  it('is held where the camera sees it, from however far off', () => { for (let far = 2; far < 900; far *= 1.1) { const near = far > 90 ? far * 0.2 : Math.max(0.1, Math.min(6, far * 0.02)); expect(heldAt(far)).toBeGreaterThan(near * 1.05); expect(heldAt(far)).toBeLessThan(Math.max(1.01, far * 0.4)); } });
  it('keeps what belongs together on one page, and leaves nothing out', () => {
    const short = (n) => ({ text: `line ${n}` }), long = { text: 'a very long line that has to be broken over at least three rows of the tablet, whatever comes' }, words = (all) => all.flat().map((r) => r.text).join(' '); expect(leavesOf([])).toEqual([[]]); expect(leavesOf([short(1), short(2)]).length).toBe(1);
    const some = [...Array.from({ length: 11 }, (_, i) => short(i)), long, short(12)], a = leavesOf(some); expect(a.map((p) => p.length)).toEqual([11, 4]); expect(words(a)).toBe(some.map((l) => l.text).join(' ')); const b = leavesOf([...Array.from({ length: 12 }, (_, i) => short(i)), { text: 'A head', head: true }, short(13)]); expect(b.map((p) => p.length)).toEqual([12, 2]); expect(b[1][0].head).toBe(true);
    const endless = [{ text: 'word '.repeat(200).trim() }], c = leavesOf(endless); expect(c.length).toBeGreaterThan(1); expect(Math.max(...c.map((p) => p.length))).toBeLessThanOrEqual(13); expect(words(c)).toBe(endless[0].text);
  });
  it('has nothing to turn with one page, and does not go away for a click on it', () => { const v = paged(view(), 1); v.on = { index: CUP }; v.pick(100, 900); for (const p of sides(v)) { expect(v.leafAt(...p)).toBeNull(); v.pick(...p); expect(v.held).toBe(true); } });
});

describe('the sign of a level', () => {
  // Beside each of the two levels, with so many pages. Nothing is held up here but by the real thing.
  const signed = (many = 1) => { const v = view(); delete v.holdUp; v.signs = { all: new Map(), read: vi.fn(), leave: vi.fn(), more: () => false, view: (i) => ({ x: i ? -6 : 6, y: 0.5, z: 1, turn: 0, tilt: 0.3, far: 3 }) }; if (many > 1) v.stops[ONE].lines = Array.from({ length: many * 13 }, (_, i) => ({ text: `line ${i}` })); return v; };
  const at = (v) => [v.index, v.held];
  it('is only gone up to when somebody wants to read it, and never held up to the camera', () => {
    const v = signed(); v.on = { index: ONE }; until(v, 0.88, ONE); expect(at(v)).toEqual([ONE, false]); expect(v.told.at(-1)).toMatchObject({ name: 'One', open: false, lines: [{ text: 'Nothing of note.' }] }); v.on = { index: ONE, sign: 1 }; v.pick(100, 900); rest(v);
    expect(at(v)).toEqual([ONE, true]); expect([v.at.x, v.at.far]).toEqual([-6, 3]); expect([v.tablet, v.asideGoal]).toEqual([null, 0]); expect(v.signs.read).toHaveBeenCalledWith(ONE, 0);
  });
  it('can be gone to from anywhere', () => { for (const from of [WHOLE, TWO, ROOM, CUP]) { const v = signed(); v.visit(from, true); v.on = { index: ONE, sign: -1 }; v.pick(100, 900); rest(v); expect([from, ...at(v)]).toEqual([from, ONE, true]); expect(v.at.far).toBe(3); } });
  it('is left for its level, and then for all of it', () => { const v = signed(); v.visit(ONE, true); v.closer(); expect(at(v)).toEqual([ONE, true]); v.back(); rest(v); expect(at(v)).toEqual([ONE, false]); there(v); expect(v.signs.leave).toHaveBeenCalledWith(ONE); v.back(); rest(v); expect(at(v)).toEqual([WHOLE, false]); });
  it('is left by the wheel too', () => { const v = signed(); v.visit(ONE, true); v.read(); rest(v); v.on = { index: ONE, sign: 1 }; wheel(v, 1.15, 14); rest(v); expect(at(v)).toEqual([ONE, false]); there(v); });
  it('leads on to the sign of the next level', () => { const v = signed(); v.visit(ONE, true); v.read(); v.go(-1); rest(v); expect(at(v)).toEqual([TWO, true]); expect(v.at.x).toBe(6); });
  it('turns its pages by a click on either half', () => { const v = signed(3), seen = []; v.visit(ONE, true); for (const sign of [1, 1, 1, 1, -1, -1, -1]) { v.on = { index: ONE, sign }; v.pick(100, 900); seen.push(v.leaf); } expect(seen).toEqual([0, 1, 2, 2, 1, 0, 0]); });
  it('is left by a click on a level', () => { const v = signed(); v.visit(ONE, true); v.read(); v.on = { index: ONE }; v.pick(100, 900); rest(v); expect(at(v)).toEqual([ONE, false]); there(v); });
});

describe('getting round it on the page', () => {
  const page = () => { const all = {}, el = (id) => (all[id] ??= { id, hidden: false, disabled: false, textContent: '', style: {}, dataset: {}, addEventListener() {}, focus: vi.fn(), querySelector: () => el('x'), replaceChildren() {}, setAttribute() {} }); vi.stubGlobal('document', { getElementById: el, querySelector: () => null, body: { dataset: { screen: 'over' } }, activeElement: null }); vi.stubGlobal('addEventListener', () => {}); return el; };
  it('tells those who listen where one is, and what one reads', () => { const $ = page(), v = view(), said = () => $('stopWords').textContent; tour(v); v.tell(); expect(said()).toBe('All'); v.on = { index: CUP }; v.pick(800, 500); expect(said()).toBe('Cup. a cup'); until(v, 1.15, ROOM); expect(said()).toBe('Room'); vi.unstubAllGlobals(); });
  it('takes two fingers that only slide for sliding, and two that part for coming closer', () => {
    const on = {}, $ = page(); $('overScreen').addEventListener = (kind, f) => { on[kind] = f; }; const v = view(), o = $('overScreen'), at = (kind, pointerId, clientX) => on[kind]({ target: o, pointerId, clientX, clientY: 500, buttons: 1 }), slid = vi.spyOn(v, 'slide'), zoomed = vi.spyOn(v, 'zoom'); tour(v); v.on = { index: ONE };
    at('pointerdown', 1, 600); at('pointerdown', 2, 1000); for (let i = 1; i < 9; i++) { at('pointermove', 1, 600 + i * 12 + (i % 3)); at('pointermove', 2, 1000 + i * 12); } expect(slid).toHaveBeenCalled(); expect(zoomed).not.toHaveBeenCalled(); for (let i = 1; i < 90; i++) at('pointermove', 2, 1096 + i * 45); expect(zoomed).toHaveBeenCalled(); expect(v.index).toBe(ONE); vi.unstubAllGlobals();
  });
});
