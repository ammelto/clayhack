// Going round the hero (view/stage.js), what gets out of the way then (view/dig.js), and what is up on the keys.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

globalThis.Worker ??= class { postMessage() {} addEventListener() {} terminate() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { Stage } = await import('../src/view/stage.js'), { OFF, facingOf, fovAt, place } = await import('../src/view/rigs.js'), { Dial, HEAD, IN, OUT } = await import('../src/view/zoom.js'), { SOUTH, TOP, heightAt, leftOf, lowAt, nearOf, sunkOf } = await import('../src/view/dig.js'), { decorFor, themeFor } = await import('../src/view/themes.js'), { read, stepKey } = await import('../src/ui/controls/schemes.js');

function stage(over = {}) {
  const at = new THREE.Vector3(4, 0, 7); return Object.assign(Object.create(Stage.prototype), { camera: new THREE.PerspectiveCamera(30, 1.6, 0.5, 180), scene: { fog: new THREE.Fog(0, 17, 32) }, dial: new Dial(), play: 1, at, goal: at.clone(), room: 0, following: false, close: 0, angle: 0, angleGoal: 0, tip: 0, tipGoal: 0, pace: 0, trailing: false, wake: [], backs: 0, rest: null, kept: null, lens: { set() {} }, renderer: { domElement: { clientWidth: 1280, clientHeight: 800 } }, ...over });
}
const there = (s) => { s.angle = s.angleGoal; s.tip = s.tipGoal; place(s); return s.camera; }, Q = Math.PI / 2;
// A room of 5 by 3 with a wall round it, in rock.
const cell = (x, y) => ({ terrain: { sym: x > 9 && x < 15 && y > 9 && y < 13 ? 'S_room' : (x === 9 || x === 15) && y > 8 && y < 14 ? 'S_vwall' : (y === 9 || y === 13) && x > 8 && x < 16 ? 'S_hwall' : 'S_stone' } });

describe('going round the hero', () => {
  it('goes all the way round, always as far off, and looks at them from every side', () => {
    const s = stage(), seen = []; let far = null; for (let i = 0; i < 16; i++) { const c = there(s), d = c.position.distanceTo(new THREE.Vector3(4, 0.2, 7)); expect(d).toBeCloseTo(far ??= d, 6); expect(c.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(4, 0.2, 7).sub(c.position).normalize())).toBeCloseTo(1, 6); seen.push(Math.atan2(c.position.x - 4, c.position.z - 7)); s.swing(Q / 4, 0); }
    expect(new Set(seen.map((a) => a.toFixed(2))).size).toBe(16); expect(far).toBeGreaterThan(OFF * 0.9);
  });
  it('never goes under the table or over the top, from however far off', () => { for (const z of [IN, 1, OUT]) for (const to of [-9, 9]) { const s = stage(); s.zoom = z; s.swing(0, to); there(s); expect(s.slope).toBeGreaterThan(0.4); expect(s.slope).toBeLessThan(Q); } });
  it('is put back by the button: the side, the tilt and the distance, the short way round', () => {
    const s = stage(); expect(s.astray).toBe(false); s.swing(3 * Q + 4 * Q, 0.3); s.zoom = 1.8; there(s); expect(s.astray).toBe(true); s.home(); expect(Math.abs(s.angle)).toBeCloseTo(Q); expect([s.angleGoal, s.tipGoal, s.dial.goal, s.play]).toEqual([0, 0, 1, 1]); expect(s.astray).toBe(false);
    s.swing(1, 0.2); s.home(true); expect([s.angle, s.tip]).toEqual([0, 0]); const calm = stage({ calm: true }); calm.swing(1, 0); there(calm); calm.home(); expect(calm.angle).toBe(0);
  });
});

describe('behind the hero', () => {
  // The camera behind them, as it is there. A step on the map: to the right, and down.
  const behind = (over = {}) => { const s = stage(over); s.goes(true); s.dial.set(HEAD); s.close = 1; return s; }, UP = [0, -1], RIGHT = [1, 0], DOWN = [0, 1], LEFT = [-1, 0], deg = (s) => { const a = Math.round((s.angleGoal * 180) / Math.PI) % 360; return a < 0 ? a + 360 : a; };
  const settle = (s) => { for (let i = 0; i < 180; i++) s.comes(1 / 60); };
  it('is on their far side from where they are going, whichever of the eight ways that is', () => { for (let w = 0; w < 8; w++) { const [x, z] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]][w], s = behind(); for (let i = 0; i < 3; i++) s.trail(x, z); there(s); expect((s.camera.position.x - 4) * x + (s.camera.position.z - 7) * z, `${w}`).toBeLessThan(-1); expect(s.facing || 0).toBe(w); } });
  it('has them in the lower half of the picture, all of them, with more of the way ahead than of the way behind', () => {
    for (const [w, h] of [[1280, 800], [382, 580], [844, 390]]) { const s = behind(); s.camera.aspect = w / h; s.camera.fov = fovAt(1); s.camera.updateProjectionMatrix(); there(s); s.camera.updateMatrixWorld(); const y = (up, ahead = 0) => new THREE.Vector3(4, up, 7 - ahead).project(s.camera).y; expect(y(0), `${w}`).toBeGreaterThan(-0.75); expect(y(0.5)).toBeLessThan(0); expect(y(1.3)).toBeLessThan(0.6); expect(y(0, -1)).toBeGreaterThan(-1.02); expect(y(0, 4)).toBeLessThan(1); }
  });
  it('comes round as they turn, without a jump and without going too far', () => { const s = behind(); s.trail(...RIGHT); expect(deg(s)).toBe(270); let was = s.angle, n = 0; while (s.trailing && n++ < 300) { s.comes(1 / 60); expect(s.angle).toBeLessThanOrEqual(was + 1e-9); expect(was - s.angle).toBeLessThan(0.09); expect(s.angle).toBeGreaterThan(-Q - 1e-3); was = s.angle; } expect(s.angle).toBeCloseTo(-Q); expect(n).toBeLessThan(120); });
  it('lets them step back without turning round at once, but not walk that way', () => { const s = behind(); s.trail(...UP); settle(s); s.trail(...DOWN); s.trail(...DOWN); expect(deg(s)).toBe(0); s.trail(...UP); s.trail(...DOWN); s.trail(...DOWN); expect(deg(s)).toBe(0); s.trail(...DOWN); expect(deg(s)).toBe(180); });
  it('goes down the middle of a slanting hallway and does not swing to and fro', () => { const s = behind(); for (let i = 0; i < 3; i++) { s.trail(...UP); s.trail(...RIGHT); } const a = deg(s); for (let i = 0; i < 5; i++) { s.trail(...(i % 2 ? RIGHT : UP)); expect(deg(s)).toBe(a); } expect(a).toBe(315); });
  it('knows where they were going before it came, and puts everything back when it leaves', () => { const s = stage(); s.swing(0.4, 0.1); there(s); s.trail(...LEFT); expect(s.angleGoal).toBeCloseTo(0.4); expect(s.goes(true)).toBe(true); expect(s.goes(true)).toBe(false); expect(deg(s)).toBe(90); expect(s.tipGoal).toBe(0); s.trail(...UP); expect(s.goes(false)).toBe(true); expect(s.angleGoal).toBeCloseTo(0.4); expect(s.tipGoal).toBeCloseTo(0.1); });
  it('goes on the way a held key began, however the camera comes round', () => {
    const s = behind(); let t = 1000; expect(stepKey(2, false, s.hold(2, t))).toBe('l'); s.trail(...RIGHT); for (let i = 0; i < 9; i++) { settle(s); expect(stepKey(2, false, s.hold(2, t += 130))).toBe('l'); s.trail(...RIGHT); }      // to the right, all along the wall
    expect(stepKey(0, false, s.hold(0, t += 130))).toBe('l'); expect(stepKey(2, false, s.hold(2, t += 5000))).toBe('j');      // and straight on is where they are going now
  });
  it('takes other keys by the picture the player still has, while it is on its way', () => { const s = behind(); s.hold(2, 1000); s.trail(...RIGHT); expect(s.lags).toBe(true); expect(stepKey(0, false, s.hold(0, 1100))).toBe('k'); settle(s); expect(s.lags).toBe(false); });
  it('can be led round them by hand, and is behind them again when they go on', () => { const s = behind(); s.trail(...UP); settle(s); s.swing(1.2, 0); expect(s.trailing).toBe(false); expect(s.angleGoal).toBeCloseTo(1.2); s.trail(...UP); expect(deg(s)).toBe(0); });
  it('is there at once for whoever wants it calm', () => { const s = behind({ calm: true }); s.trail(...RIGHT); s.home(); expect(s.angle).toBe(s.angleGoal); });
});

describe('the keys', () => {
  const up = (a) => { const s = stage(); s.swing(a, 0); return stepKey(0, false, s.facing); };
  it('go away from the camera with up, from every side', () => { expect(stage().facing).toBeNull(); expect([0, Q, 2 * Q, -Q, Q / 2].map(up)).toEqual(['k', 'h', 'j', 'l', 'y']); expect(facingOf(-Q)).toBe(6); });
  it('turn nobody’s head, wherever the camera is', () => {
    const ev = { key: 'ArrowLeft', code: 'ArrowLeft', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }; for (const facing of [null, 0, 6]) expect(read(ev, { scheme: 'clayhack', kind: 'command', facing })).toMatchObject({ do: 'walk', step: 6 });
  });
});

describe('what is in the way', () => {
  const round = [[12, 13], [12, 9], [15, 11], [9, 11]];      // the walls to the south, north, east and west of the room
  it('is what is between the camera and a floor, and nothing else', () => {
    expect(nearOf(0)).toEqual(SOUTH); [0, 2 * Q, Q, -Q].forEach((a, i) => { const near = nearOf(a); round.forEach(([x, y], n) => expect(sunkOf(x, y, cell, near), `${i} ${n}`).toBeCloseTo(n === i ? 1 : 0, 6)); });
    for (const [x, y] of round) { expect(leftOf(x, y, cell)).toBeLessThan(0.6); expect(sunkOf(x, y, cell, SOUTH) > 0).toBe(!!lowAt(x, y, cell)); }
  });
  it('sinks little by little', () => { const y = 13, x = 12; let was = 1; for (let a = 0; a < Math.PI; a += 0.03) { const now = sunkOf(x, y, cell, nearOf(a)); expect(now).toBeLessThanOrEqual(was + 1e-9); expect(was - now).toBeLessThan(0.16); was = now; } expect(was).toBe(0); });
  it('is the clay too, which is as it always was from where the camera is as a rule', () => {
    for (let x = 5; x < 20; x += 0.4) for (let z = 5; z < 18; z += 0.4) expect(heightAt(x, z, cell)).toBe(heightAt(x, z, cell, nearOf(0))); const open = (x, y) => (x > 9 && x < 15 && y > 9 && y < 13 ? { terrain: { sym: 'S_room' } } : null);
    expect(heightAt(12, 13.2, open)).toBeLessThan(TOP - 0.15); expect(heightAt(12, 8.8, open)).toBeCloseTo(TOP, 5); expect(heightAt(12, 13.2, open, nearOf(2 * Q))).toBeCloseTo(TOP, 5); expect(heightAt(12, 8.8, open, nearOf(2 * Q))).toBeCloseTo(heightAt(12, 13.2, open), 5); expect(heightAt(15.2, 11, open, nearOf(Q))).toBeLessThan(TOP - 0.15);
  });
  it('is never whoever plays, wherever they stand and wherever the camera is behind them', () => {
    // From right behind them it looks down less steeply, so the clay has to be low enough for that, at every angle on its way round.
    const map = ['            ', '  ------    ', '  |....|    ', '  |....+##  ', '  |....|  # ', '  --+---  # ', '    #     # ', '    ####### ', '            '], SIGN = { '-': 'S_hwall', '|': 'S_vwall', '.': 'S_room', '+': 'S_vodoor', '#': 'S_corr' }, at = (x, y) => ({ terrain: { sym: SIGN[map[y]?.[x]] || 'S_stone' } }), s = stage({ close: 1, following: true }); s.dial.set(HEAD);
    for (const aspect of [1.6, 0.66]) { s.camera.aspect = aspect; for (let a = 0; a < 4 * Q - 0.01; a += Q / 9) { s.angle = s.angleGoal = a; s.at.set(0, 0, 0); place(s); const c = s.camera.position, near = nearOf(a); map.forEach((row, y) => [...row].forEach((ch, x) => { if (!/[.+#]/.test(ch)) return; for (let t = 0.05; t < 1; t += 0.03) { const px = x + c.x * t, pz = y + c.z * t, up = 0.5 + (c.y - 0.5) * t; if (up > TOP + 0.3) break; if (Math.max(Math.abs(px - x), Math.abs(pz - y)) > 0.45) expect(heightAt(px, pz, at, near), `${ch} ${x} ${y} ${a.toFixed(2)}`).toBeLessThan(up); } })); } }
  });
  it('has something on its other side to look at, once one is there', () => {
    const at = (x, y) => { const { sym } = cell(x, y).terrain; return { sym, thing: null }; }; let some = 0; for (const [style, name] of [['main', 'Dlvl:2'], ['mines', 'Dlvl:3'], ['main', 'Dlvl:12']]) for (let x = 9; x < 16; x++) for (let y = 9; y < 14; y++) { const t = themeFor(style, name); expect(decorFor(x, y, at, t)).toEqual(decorFor(x, y, at, t, null, -1)); for (const d of decorFor(x, y, at, t, null, 1)) if (y === 13 && d.z !== 13) { some++; expect(d.z).toBeLessThan(13); } } expect(some).toBeGreaterThan(0);
  });
});
