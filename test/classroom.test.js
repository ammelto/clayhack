// The clay class of the title: a hero for each role, somebody who makes it, room for all of it, and a way for the camera from each to each.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { propNamed } from '../src/models/registry.js';
import { boxer, called, together } from './placed.js';

let C, TitleSet, all, room;
beforeAll(async () => {
  globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; C = await import('../src/view/classroom.js'); ({ TitleSet } = await import('../src/view/title.js')); room = C.classOf(); const boxOf = await boxer(); all = room.things.map((t) => [called(t), boxOf(t), t]);
}, 60000);
// The title without a page: only what decides where the camera is.
const camera = (aspect, low = false) => { const t = Object.create(TitleSet.prototype); return Object.assign(t, { stage: { camera: { aspect }, calm: false }, low, heroes: [], seat: null, now: 0 }); };
const eyeOf = ({ x, y, z, yaw, tilt, far }) => new THREE.Vector3(x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far);

describe('the clay class', () => {
  it('makes every hero there is to be, each at a place of its own', () => {
    ROLES.forEach((role, n) => { const s = C.seatOf(n), h = room.things.find((t) => t.hero === n); expect(h.creature).toBe(role.model); expect([h.x, h.z]).toEqual([s.x, s.z]); expect(room.things.filter((t) => t.student === n).length, role.model).toBe(1); });
    expect(new Set(ROLES.map((_, n) => { const s = C.seatOf(n); return `${s.x} ${s.z}`; })).size).toBe(ROLES.length);
  });
  it('has a model for all of it', () => { for (const t of room.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  it('has room for all of it', () => {
    const inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3), bad = [];
    all.forEach(([a, p, t], i) => { if (!inside.containsBox(p)) bad.push(`${a} is not in the room: ${JSON.stringify([p.min, p.max, t.x])}`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)} and ${u.x.toFixed(1)}, ${u.z.toFixed(1)}`); }); expect(bad).toEqual([]);
  });
  it('has nothing on its tables that hides a hero, or hangs over the edge', () => {
    const tables = all.filter(([, , t]) => t.make === 'table').map(([, b]) => b);
    for (const [a, b, t] of all) if (t.y === 4.6 && !t.make) { const mid = b.getCenter(new THREE.Vector3()), on = tables.find((o) => mid.x > o.min.x && mid.x < o.max.x && mid.z > o.min.z && mid.z < o.max.z); expect(on, `${a} is on a table`).toBeTruthy(); }
  });
  // On a phone it starts from so far away that it is outside the room, and what hangs on a wall is left out with that wall.
  for (const [name, aspect, low] of [['wide', 1.6, false], ['tall', 0.46, true]]) it(`${name}: the camera sees every hero, and goes from any to any through nothing`, () => {
    const solid = all.filter(([, , t]) => !low || !t.walls.length).map(([a, b]) => [a, b.clone().expandByScalar(0.1)]), bad = new Set(), spots = [null, ...ROLES.keys()], look = (eye, what) => { for (const [a, b] of solid) if (b.containsPoint(eye)) bad.add(`${what}: in ${a}`); if (eye.y < 1) bad.add(`${what}: in the floor`); };
    for (const n of ROLES.keys()) { const v = camera(aspect, low).view(n), eye = eyeOf(v), s = C.seatOf(n), to = new THREE.Vector3(s.x, s.y + 0.8, s.z), ray = new THREE.Ray(eye, to.clone().sub(eye).normalize()), hit = new THREE.Vector3(); for (const [a, b, t] of all) if (t.hero !== n && t.student !== n && ray.intersectBox(b, hit) && hit.distanceTo(eye) < to.distanceTo(eye) - 1.1) bad.add(`${n}: behind ${a}`); }
    for (const from of spots) for (const to of spots) { if (from === to) continue; const t = camera(aspect, low); t.go(from, true); t.go(to); for (let i = 0; i < 60 && t.trip; i++) { t.step(0.04); look(eyeOf(t.at), `${from} to ${to}`); } expect(t.trip).toBe(null); }
    expect([...bad]).toEqual([]);
  });
  it('works for a moment and then rests', () => { for (const n of ROLES.keys()) { let busy = 0, both = 0; for (let i = 0; i < 1200; i++) { const [a, b] = [-1, 1].map((side) => C.working(i / 12, n, side).lift); if (a || b) busy++; if (a && b) both++; } expect(both).toBe(0); expect(busy).toBeGreaterThan(60); expect(busy).toBeLessThan(600); } });
});
