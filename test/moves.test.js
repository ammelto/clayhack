// The one way through every view, from right behind the hero to the slab on the table and the Slab Rack (view/zoom.js, view/rigs.js, view/tower.js, ui/tower.js). test/browser-moves.js films it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { SIZE } from '../src/view/tablet.js';

globalThis.Worker ??= class { postMessage() {} addEventListener() {} terminate() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { FOV, WIDER, place: put } = await import('../src/view/rigs.js'), { Stage } = await import('../src/view/stage.js'), { TowerView } = await import('../src/view/tower.js'), { TowerMap } = await import('../src/ui/tower.js'), { Dial, FORGET, HEAD, IN, OUT, SLAB, closeAt } = await import('../src/view/zoom.js');

let now = 0; beforeEach(() => { now = 1000; vi.spyOn(performance, 'now').mockImplementation(() => now); }); afterEach(() => vi.restoreAllMocks());
function stage(over = {}) {
  const s = Object.create(Stage.prototype), camera = new THREE.PerspectiveCamera(30, 1.6, 0.5, 180), at = new THREE.Vector3(4, 0, 7);
  return Object.assign(s, { camera, scene: { fog: new THREE.Fog(0, 17, 32) }, dial: new Dial(), play: 1, lead: null, covered: false, at, goal: at.clone(), room: 0, following: false, close: 0, angle: 0, angleGoal: 0, tip: 0, tipGoal: 0, pace: 0, trailing: false, wake: [], backs: 0, rest: null, kept: null, time: 0, heat: {}, lens: { set() {} }, renderer: { domElement: { clientWidth: 1280, clientHeight: 800 } }, mood() {}, air() {}, dirty: false, ...over });
}
// So many seconds of the game's clock, without the drawing.
const run = (s, seconds, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { now += 1000 / 60; if (!s.lead?.(1 / 60)) { s.settle(); s.dial.step(1 / 60); } s.nears(); each(); } };
const turn = (s, f, n, may = true) => { let said = null; for (let i = 0; i < n; i++) { said = s.zoomBy(f, may) || said; run(s, 0.05); } return said; };
const place = (s) => { put(s); return s.camera.position.clone(); };

describe('in the game', () => {
  it('goes from above to right behind the hero with no jump, and back to where it was', () => {
    const s = stage(); s.zoom = 0.8; let was = place(s), most = 0, lens = s.camera.fov; const each = () => { const p = place(s); most = Math.max(most, p.distanceTo(was)); expect(Math.abs(s.camera.fov - lens)).toBeLessThan(2.5); was = p; lens = s.camera.fov; };
    s.follow(true); expect(s.following).toBe(true); run(s, 3, each); expect(s.dial.z).toBe(HEAD); expect(s.close).toBe(1); expect(s.camera.fov).toBeCloseTo(WIDER); expect(most).toBeLessThan(1.6); expect(was.distanceTo(s.at)).toBeLessThan(6);
    s.follow(false); run(s, 3, each); expect(s.dial.z).toBeCloseTo(0.8, 5); expect(s.close).toBe(0); expect(s.camera.fov).toBeCloseTo(FOV); expect(most).toBeLessThan(1.6);
  });
  it('is there at once with reduced motion, or when somebody else has the camera', () => { for (const o of [{ calm: true }, { shot: {} }]) { const s = stage(o); s.follow(true); s.nears(); expect([s.following, s.dial.z, s.close]).toEqual([true, HEAD, 1]); } });
  it('leaves the lens to whoever has the picture', () => { const s = stage({ shot: {} }); s.camera.fov = 41; s.follow(true); s.nears(); expect(s.camera.fov).toBe(41); });
  it('takes a nudge at either end for what it is: it yields, and comes back', () => {
    for (const [end, f] of [[IN, 0.83], [OUT, 1.2]]) { const s = stage(); s.zoom = end; expect(turn(s, f, 1)).toBeNull(); expect(s.dial.goal).not.toBe(end); run(s, 1.5); expect(s.dial.z).toBeCloseTo(end, 5); expect(s.following).toBe(false); expect(s.play).toBeCloseTo(end, 5); }
    const s = stage(); s.zoom = OUT; for (let i = 0; i < 6; i++) { expect(turn(s, 1.2, 1)).toBeNull(); run(s, FORGET / 1000 + 0.1); } expect(s.dial.goal).toBeCloseTo(OUT, 5);
  });
  it('lets whoever goes on through, and goes the rest of the way by itself', () => { const s = stage(); expect(turn(s, 0.83, 14)).toBe('follow'); run(s, 2); expect(s.dial.z).toBe(HEAD); expect(turn(s, 1.2, 8)).toBe('third'); const out = stage(); expect(turn(out, 1.2, 14)).toBe('map'); });
  it('does not go to the map, or in behind the hero, while something is being asked', () => { const s = stage(); expect(turn(s, 1.2, 30, false)).toBeNull(); expect(s.dial.goal).toBeCloseTo(OUT); expect(turn(s, 0.83, 40, false)).toBeNull(); expect(s.dial.goal).toBeCloseTo(IN); });
  it('comes back when the map did not open', () => { const s = stage(); expect(turn(s, 1.2, 14)).toBe('map'); run(s, 3); expect(s.dial.z).toBeCloseTo(OUT, 5); });
});

describe('the map', () => {
  // The map as it is over the game, without a picture or a page.
  function map() {
    const v = new TowerView({ picture: false }), s = stage(), style = {}; Object.assign(v, { canvas: { style }, renderer: null, stock: () => false, look() {}, plan: { floors: [{ here: true, level: 1, dungeon: 'The Dungeons of Doom', title: 'Level 1', row: 1, col: 0 }], joins: [] }, land: { flow: 1 }, out: true, open: true, work: new THREE.Vector3(0, 2, 6), spot: { x: 40, y: 10, at: new THREE.Vector3(0, 0.2, 0) }, w: 1280, h: 800, cx: 640, cy: 330, chosen: 0 }); v.span = v.spanGoal = 6; v.tick = (dt) => { v.rest(); s.dial.step(dt); v.home += Math.max(-dt * 3, Math.min(dt * 3, v.homing - v.home)); v.follow(); }; v.heroAt = () => [640, 400];
    const m = Object.create(TowerMap.prototype); Object.assign(m, { game: s, view: v, plan: v.plan, over: true, chosen: 0, box: { classList: { toggle() {} }, style: { setProperty() {} } }, held: 0, wheeled: 0, topped: 0, leaving: null }); m.cancel = vi.fn(() => { m.box = null; m.leaving = 'down'; v.leaving = true; }); m.tower = vi.fn(() => { m.over = false; }); m.finish = vi.fn(() => { m.leaving = null; v.game = null; s.covered = false; });
    s.dial.set(OUT); v.study(true, true); v.share(s); s.dial.set(v.most); v.follow(); s.lead = (dt) => m.drive(dt); return { m, v, s };
  }
  const wheel = ({ m, s }, f, n, at = [640, 400]) => { for (let i = 0; i < n && m.box && m.over; i++) { m.nearer(f, ...at); run(s, 0.05); } };
  it('sees the hero from just where the game sees them, where the one turns into the other', () => {
    const { v, s } = map(); s.dial.set(SLAB); v.follow(); const b = v.between(); expect(b.lens).toBe(30); expect(b.yaw).toBeCloseTo(0); expect(b.shift).toEqual(s.middle); expect(b.at.distanceTo(v.hold())).toBeLessThan(1e-9); expect(v.there).toBe(1); s.dial.set(OUT); expect(v.there).toBe(0);
    let was = null; for (let z = OUT; z < v.most; z *= 1.02) { s.dial.set(z); v.follow(); const { at, tilt, shift } = v.between(), one = [at.x, at.y, at.z, tilt, shift[1] / 100]; if (was) one.forEach((x, i) => expect(Math.abs(x - was[i])).toBeLessThan(0.25)); was = one; }
  });
  it('leads back into the game when one zooms in on the hero, and on to right behind them', () => { const k = map(); wheel(k, 0.83, 40); expect(k.m.cancel).toHaveBeenCalledTimes(1); expect(k.s.dial.goal).toBeLessThan(SLAB); run(k.s, 2); expect(k.m.finish).toHaveBeenCalled(); expect(k.s.dial.z).toBeCloseTo(OUT, 5); });
  it('holds where the game begins, against a nudge', () => { const k = map(); k.s.dial.set(SLAB); k.v.follow(); wheel(k, 0.83, 1); run(k.s, 1.5); expect(k.m.cancel).not.toHaveBeenCalled(); expect(k.s.dial.z).toBeCloseTo(SLAB, 4); });
  // One pinch of two fingers, in n small steps of f.
  const pinch = ({ m, s }, f, n, at = [640, 400]) => { m.hold(); for (let i = 0; i < n && m.box && m.over && m.grip; i++) { m.squeeze(f, ...at); run(s, 0.05); } };
  it('does not end by accident: one pinch, however long, stays on the map', () => { const k = map(); pinch(k, 0.95, 120); run(k.s, 1); expect(k.m.cancel).not.toHaveBeenCalled(); const o = map(); pinch(o, 0.95, 20); pinch(o, 1.05, 160); run(o.s, 1); expect(o.m.tower).not.toHaveBeenCalled(); });
  it('leads on to whoever pinches again at the end of it: into the game, or out to the Slab Rack', () => { const k = map(); pinch(k, 0.95, 120); run(k.s, 2); pinch(k, 0.95, 2); expect(k.m.cancel).not.toHaveBeenCalled(); pinch(k, 0.95, 20); expect(k.m.cancel).toHaveBeenCalledTimes(1); const o = map(); pinch(o, 1.05, 2); expect(o.m.tower).not.toHaveBeenCalled(); pinch(o, 1.05, 20); expect(o.m.tower).toHaveBeenCalledTimes(1); });
  it('keeps to the clay, wherever the fingers come down beside it', () => { for (const at of [[640, 790], [5, 5], [1275, 790]]) { const { m, v, s } = map(); pinch({ m, s }, 0.95, 60, at); const rim = 0.3 * v.spanGoal * Math.min(1, v.room[1] / v.room[0]), { x0, x1, z0, z1 } = SIZE; expect(v.goal.x).toBeGreaterThan(v.work.x + x0 + rim); expect(v.goal.x).toBeLessThan(v.work.x + x1 - rim); expect(v.goal.z).toBeGreaterThan(v.work.z + z0 + rim - 1e-6); expect(v.goal.z).toBeLessThan(v.work.z + z1 - rim + 1e-6); } });
  it('stays the map when one looks closely at some other part of it', () => { const k = map(); wheel(k, 0.83, 60, [60, 60]); expect(k.m.cancel).not.toHaveBeenCalled(); expect(k.s.dial.goal * k.v.unit).toBeCloseTo(1.8, 1); expect(k.v.there).toBe(1); });
  it('goes out to the Slab Rack for whoever goes on past the whole of the slab', () => { const k = map(); wheel(k, 1.2, 1); run(k.s, 1); wheel(k, 1.2, 1); expect(k.m.tower).not.toHaveBeenCalled(); wheel(k, 1.2, 30); expect(k.m.tower).toHaveBeenCalledTimes(1); expect(closeAt(k.s.dial.z)).toBe(0); });
});
