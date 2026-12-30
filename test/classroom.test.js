// The clay class of the title: every hero there is to be stands on the rack, there is room for all of it, the camera gets from each to each, and nobody of the class is ever seen but for an arm.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { build, propNamed } from '../src/models/registry.js';
import { boxer, called, together } from './placed.js';

let C, TitleSet, all, room;
beforeAll(async () => {
  globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; C = await import('../src/view/classroom.js'); ({ TitleSet } = await import('../src/view/title.js')); room = C.classOf(); const boxOf = await boxer(); all = room.things.map((t) => [called(t), boxOf(t), t]);
}, 60000);
// The title without a page: only what decides where the camera is, and who has been chosen.
const title = (aspect, low = false) => Object.assign(Object.create(TitleSet.prototype), { stage: { camera: { aspect }, calm: false }, low, on: true, heroes: ROLES.map(() => ({ o: null })), seat: null });
const eyeOf = ({ x, y, z, yaw, tilt, far }) => new THREE.Vector3(x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far);

describe('the clay class', () => {
  it('has every hero there is to be on the rack, in the order of the form, each at a place of its own', () => {
    ROLES.forEach((role, n) => { const s = C.seatOf(n), h = room.things.filter((t) => t.hero === n); expect(h.length, role.model).toBe(1); expect([h[0].creature, h[0].x, h[0].y, h[0].z]).toEqual([role.model, s.x, s.y, s.z]); expect(C.RACK.cast.map((i) => C.RACK.boards[i])).toContain(s.y); if (n && C.seatOf(n - 1).row === s.row) expect(s.x).toBeGreaterThan(C.seatOf(n - 1).x); });
    expect(new Set(ROLES.map((_, n) => { const s = C.seatOf(n); return `${s.x} ${s.y}`; })).size).toBe(ROLES.length);
  });
  it('keeps every hero on its board, between those above and below', () => {
    const { boards, z, d, w } = C.RACK; for (const [a, b, t] of all) if (t.hero !== undefined) { const up = boards[boards.indexOf(t.y) + 1] - 0.42; expect(b.max.y, a).toBeLessThan(up); expect(b.max.z, a).toBeLessThan(z + d / 2 + 0.1); expect(Math.max(-b.min.x, b.max.x), a).toBeLessThan(w / 2); }
  });
  it('has a model for all of it', () => { for (const t of room.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  it('has room for all of it', () => {
    const inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3), bad = [];
    all.forEach(([a, p, t], i) => { if (!inside.containsBox(p)) bad.push(`${a} is not in the room: ${JSON.stringify([p.min, p.max, t.x])}`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)} and ${u.x.toFixed(1)}, ${u.z.toFixed(1)}`); }); expect(bad).toEqual([]);
  });
  it('has nothing on its tables that hangs over the edge', () => {
    const tables = all.filter(([, , t]) => t.make === 'table').map(([, b]) => b); for (const [a, b, t] of all) if (t.y === 4.6 && !t.make) { const mid = b.getCenter(new THREE.Vector3()); expect(tables.some((o) => mid.x > o.min.x && mid.x < o.max.x && mid.z > o.min.z && mid.z < o.max.z), `${a} is on a table`).toBe(true); }
  });
  // On a phone it starts from so far away that it is outside the room, and what hangs on a wall is left out with that wall.
  for (const [name, aspect, low] of [['wide', 1.6, false], ['tall', 0.46, true]]) it(`${name}: the camera sees every hero, and goes from any to any through nothing`, () => {
    const solid = all.map(([a, b]) => [a, b.clone().expandByScalar(0.1)]), bad = new Set(), spots = [null, ...ROLES.keys()], look = (eye, what) => { for (const [a, b] of solid) if (b.containsPoint(eye)) bad.add(`${what}: in ${a}`); if (eye.y < 1) bad.add(`${what}: in the floor`); };
    const seen = (v, n, what) => { const eye = eyeOf(v), s = C.seatOf(n), to = new THREE.Vector3(s.x, s.y + 0.8, s.z), ray = new THREE.Ray(eye, to.clone().sub(eye).normalize()), hit = new THREE.Vector3(); for (const [a, b, t] of all) if (t.hero !== n && t.make !== 'rack' && ray.intersectBox(b, hit) && hit.distanceTo(eye) < to.distanceTo(eye) - 0.8) bad.add(`${what} ${n}: behind ${a}`); };
    for (const n of ROLES.keys()) { seen(title(aspect, low).view(n), n, 'close by'); seen(title(aspect, low).view(null), n, 'on the title'); }
    for (const from of spots) for (const to of spots) { if (from === to) continue; const t = title(aspect, low); t.go(from, true); t.go(to); for (let i = 0; i < 60 && t.trip; i++) { t.step(0.04); look(eyeOf(t.at), `${from} to ${to}`); } expect(t.trip).toBe(null); }
    expect([...bad]).toEqual([]);
  });
  it('has nothing on its shelves that moves by itself, whoever is chosen: only an arm does', () => {
    const t = title(1.6), root = new THREE.Group(), stand = (x) => { const o = new THREE.Group(); o.position.set(x, 1, 2); o.scale.setScalar(1.3); const eye = new THREE.Group(); eye.userData.pupil = true; o.add(eye); root.add(o); return o; }, look = (l) => JSON.stringify(l.map((o) => { o.updateMatrixWorld(true); return [o.matrixWorld.elements, o.children[0].matrixWorld.elements]; }));
    Object.assign(t, { root, hands: new Map(), since: null, put: () => {} }); t.heroes.forEach((h, n) => Object.assign(h, { o: stand(n), x: n, y: 1, z: 2, size: 1.3 })); const all = t.heroes.map((h) => h.o), was = look(all); let arms = 0;
    for (const n of [null, 3, 11]) { t.seat = n; t.since = null; for (let i = 0; i < 12 * 40; i++) { t.pose(i / 12); if ([...t.hands.values()].some((g) => g.visible)) arms++; if (i % 5 === 0) expect(look(all)).toBe(was); } } expect(arms).toBeGreaterThan(20);
  });
});

describe('those who take the class', () => {
  it('are never seen anywhere: there is no model of them', async () => {
    const { shopOf } = await import('../src/view/shop.js'), { plinthOf } = await import('../src/view/plinth.js'), shop = shopOf({ x0: -5, x1: 5, y0: 0, y1: 0, z0: -10, boards: [0, 0] }, new THREE.Vector3()); for (const t of [...room.things, ...shop.things, ...plinthOf(40, 40).room.things]) expect(t.name || '').not.toMatch(/^student/); expect(propNamed('student-0')).toBeFalsy();
    for (const [where, things] of [['title', room.things], ['workshop', shop.things], ['sculpture', plinthOf(40, 40).room.things]]) for (const left of ['shop-stool', 'class-cardigan', 'class-mug', 'class-specs', 'class-sketch']) expect(things.some((t) => t.name === left), `${left} in the ${where}`).toBe(true);
  });
  it('put in an arm now and then, for a moment, and all of it comes and goes from outside of the picture', () => {
    let there = 0, before = null; const n = 12 * 260; for (let i = 0; i < n; i++) { const v = C.visit(i / 12); if (v) { there++; if (!before) expect(v.off).toBe(1); } else if (before) expect(before.off).toBeGreaterThan(0.6); before = v; } expect(C.visit(0)).toBe(null); expect(C.visit(-1)).toBe(null); expect(there / n).toBeGreaterThan(0.15); expect(there / n).toBeLessThan(0.35);
  });
  it('take turns, so that everybody has been here before anybody comes again', () => { const all = ROLES.map((_, n) => C.whose(n)); expect(new Set(all).size).toBe(ROLES.length); expect(C.whose(ROLES.length)).toBe(all[0]); });
  it('have something to do at each place', () => { for (const w of C.WORKS) { expect(room.things.some((t) => t.creature === w.creature && t.x === w.x && t.z === w.z && t.raw)).toBe(true); } });
});
