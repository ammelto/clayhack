// Going round the hero (view/stage.js), what gets out of the way then (view/dig.js), and what is up on the keys.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

globalThis.Worker ??= class { postMessage() {} addEventListener() {} terminate() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { Stage } = await import('../src/view/stage.js'), { RIGS, OFF, facingOf } = await import('../src/view/rigs.js'), { Dial, IN, OUT } = await import('../src/view/zoom.js'), { SOUTH, TOP, heightAt, leftOf, lowAt, nearOf, sunkOf } = await import('../src/view/dig.js'), { decorFor, themeFor } = await import('../src/view/themes.js'), { read, stepKey } = await import('../src/ui/controls/schemes.js');

function stage(over = {}) {
  const at = new THREE.Vector3(4, 0, 7); return Object.assign(Object.create(Stage.prototype), { camera: new THREE.PerspectiveCamera(30, 1.6, 0.5, 180), scene: { fog: new THREE.Fog(0, 17, 32) }, dial: new Dial(), play: 1, at, goal: at.clone(), wide: 1.05, room: 0, rig: RIGS.third, heading: false, deep: 0, yaw: 0, yawGoal: 0, angle: 0, angleGoal: 0, tip: 0, tipGoal: 0, swung: false, lens: { set() {} }, renderer: { domElement: { clientWidth: 1280, clientHeight: 800 } }, ...over });
}
const there = (s) => { s.angle = s.angleGoal; s.tip = s.tipGoal; s.rig.place(s); return s.camera; }, Q = Math.PI / 2;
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
  it('goes into the hero’s head in the direction one was looking, and leaves their eyes alone if nobody turned the camera', () => {
    const s = stage(); s.swing(2, 0); s.inward(); expect(s.yaw).toBeCloseTo(-3 * Q / 2); s.yaw = s.yawGoal = 1; s.inward(); expect(s.yaw).toBe(1);
  });
});

describe('the keys', () => {
  const up = (a) => { const s = stage(); s.swing(a, 0); return stepKey(0, false, s.facing); };
  it('go away from the camera with up, from every side', () => { expect(stage().facing).toBeNull(); expect([0, Q, 2 * Q, -Q, Q / 2].map(up)).toEqual(['k', 'h', 'j', 'l', 'y']); expect(facingOf(-Q)).toBe(6); });
  it('turn the hero’s head only from inside it', () => {
    const ev = { key: 'ArrowLeft', code: 'ArrowLeft', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }, now = { scheme: 'clayhack', kind: 'command', facing: 6 };
    expect(read(ev, { ...now, eyes: true })).toMatchObject({ do: 'turn' }); expect(read(ev, { ...now, eyes: false })).toMatchObject({ do: 'walk' });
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
    for (let x = 5; x < 20; x += 0.4) for (let z = 5; z < 18; z += 0.4) expect(heightAt(x, z, cell)).toBe(heightAt(x, z, cell, false, nearOf(0))); const open = (x, y) => (x > 9 && x < 15 && y > 9 && y < 13 ? { terrain: { sym: 'S_room' } } : null);
    expect(heightAt(12, 13.2, open)).toBeLessThan(TOP - 0.15); expect(heightAt(12, 8.8, open)).toBeCloseTo(TOP, 5); expect(heightAt(12, 13.2, open, false, nearOf(2 * Q))).toBeCloseTo(TOP, 5); expect(heightAt(12, 8.8, open, false, nearOf(2 * Q))).toBeCloseTo(heightAt(12, 13.2, open), 5); expect(heightAt(15.2, 11, open, false, nearOf(Q))).toBeLessThan(TOP - 0.15);
  });
  it('has something on its other side to look at, once one is there', () => {
    const at = (x, y) => { const { sym } = cell(x, y).terrain; return { sym, thing: null }; }; let some = 0; for (const [style, name] of [['main', 'Dlvl:2'], ['mines', 'Dlvl:3'], ['main', 'Dlvl:12']]) for (let x = 9; x < 16; x++) for (let y = 9; y < 14; y++) { const t = themeFor(style, name); expect(decorFor(x, y, at, t)).toEqual(decorFor(x, y, at, t, null, -1)); for (const d of decorFor(x, y, at, t, null, 1)) if (y === 13 && d.z !== 13) { some++; expect(d.z).toBeLessThan(13); } } expect(some).toBeGreaterThan(0);
  });
});
