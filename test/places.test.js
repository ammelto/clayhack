// The places after the clay class (src/view/places.js), at every step and in every room: the title, the workshop round the map, the room of the finished sculpture and the corner with the kiln.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CLASS, DOORS, LAST, isShed, kindOf } from '../src/game/venue.js';
import { propNamed } from '../src/models/registry.js';
import { rackOf } from '../src/view/rack.js';
import { REAL } from '../src/view/size.js';
import { BENCH } from '../src/view/specs.js';
import { SIZE } from '../src/view/tablet.js';
import { boxer, called, together } from './placed.js';

const STEPS = Array.from({ length: LAST - CLASS + 1 }, (_, i) => i + CLASS), HIGH = /^(bulb|track|lamp|column)$/, FLAT = /^(bunting|festoon|track)$/;
const PIECE = (size) => [{ id: 'p', who: 'valkyrie', fate: 'glazed', xl: 9, size }], floors = (n) => Array.from({ length: n }, (_, i) => ({ level: i + 1, dungeon: 'The Dungeons of Doom', n: i + 1, col: 0, row: i + 1 }));
let boxOf, V, P, S, W, H, WORK;
beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ WORK } = await import('../src/view/tower.js')); V = await import('../src/view/shed.js'); P = await import('../src/view/plinth.js'); S = await import('../src/view/shop.js'); W = await import('../src/view/store.js'); H = await import('../src/view/places.js'); boxOf = await boxer(); });
const shop = (step, n = 1) => { const rack = rackOf(floors(n), { legs: true }), work = new THREE.Vector3(0, rack.desk - SIZE.y0, WORK), room = S.shopOf(rack, work, step), d = S.deskAt(work).map((v) => v / REAL); return { room, more: [['the table', new THREE.Box3(new THREE.Vector3(d[0], room.y0, d[2]), new THREE.Vector3(d[1], room.y0 + BENCH, d[3]))]] }; };
const ROOMS = {
  title: (step) => ({ room: V.placeAt(step, 1.6, PIECE([3, 0.5, 2])).round() }), 'title with the largest piece': (step) => ({ room: V.placeAt(step, 1.6, PIECE([7.9, 0.7, 4.4])).round() }), 'title, upright': (step) => ({ room: V.placeAt(step, 0.6, PIECE([1.7, 0.4, 1.2])).round() }),
  workshop: (step) => shop(step), 'workshop with a tall tower': (step) => shop(step, 48), sculpture: (step) => ({ room: P.plinthOf(30, 22, step).room }), 'small sculpture': (step) => ({ room: P.plinthOf(8, 6, step).room }),
  kiln: (step) => ({ room: P.kilnCorner(step), more: [['the kiln', new THREE.Box3(new THREE.Vector3(-2, BENCH + 0.02, -0.7), new THREE.Vector3(0.78, 7, 1.1))]] }),
};
function wrong(room, more = []) {
  const all = room.things.map((t) => [called(t), boxOf(t), t]), inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.35), out = [], ok = (t, u) => together(t, u) || [[t, u], [u, t]].some(([a, b]) => FLAT.test(a.make) && FLAT.test(b.make) || a.make === 'rope' && b.make === 'rack');
  all.forEach(([a, p, t], i) => { const q = p.clone().expandByScalar(-0.12); if (HIGH.test(t.make)) p = new THREE.Box3(p.min, p.max.clone().setY(Math.min(p.max.y, t.y + 1))); if (!inside.containsBox(p)) out.push(`${a} is not in the room${process.env.WHY ? JSON.stringify([p, room.x0, room.x1, room.y0, room.y1, room.z0, room.z1]) : ''}`); for (const [b, o] of more) if (q.intersectsBox(o)) out.push(`${a} and ${b}`); for (const [b, o, u] of all.slice(i + 1)) if (!ok(t, u) && q.intersectsBox(o)) out.push(`${a} and ${b}`); }); return out;
}

describe('the places after the class', () => {
  for (const name of Object.keys(ROOMS)) it(`has room for everything at every step: ${name}`, () => { const bad = {}; for (const step of STEPS) { const { room, more } = ROOMS[name](step), l = wrong(room, more); if (l.length) bad[step] = l; } expect(bad).toEqual({}); });
  it('has a model for all of it', () => { for (const [name, of] of Object.entries(ROOMS)) for (const step of STEPS) for (const t of of(step).room.things) if (t.name) expect(propNamed(t.name), `${name} ${step}: ${t.name}`).toBeTruthy(); });
  it('is somewhere else at each of the doors, and the shed again at the end', () => { const built = (step) => V.placeAt(step, 1.6).round().built; expect([6, 11, 16, 21, 26, 30].map(kindOf)).toEqual(['class', 'fair', 'gallery', 'museum', 'hall', 'home']); expect(Object.keys(DOORS).map(Number).every((n) => kindOf(n) !== kindOf(n - 1))).toBe(true); expect(new Set([6, 11, 16, 21, 26].map(built)).size).toBe(5); expect(built(30)).toBe('planks'); expect(isShed(30)).toBe(true); });
  it('is the same kind of place in every room', () => { for (const step of STEPS) { const built = V.placeAt(step, 1.6).round().built; for (const [name, of] of Object.entries(ROOMS)) expect(of(step).room.built, `${name} ${step}`).toBe(built); expect(W.storeOf(step, -12.5, []).built, `storeroom ${step}`).toBe(built); } });
  it('has something new at every step, and keeps what was there until one moves on', () => {
    for (const [name, of] of Object.entries(ROOMS)) for (const step of STEPS.slice(1)) { const list = (n) => of(n).room.things.map((t) => `${called(t)} ${t.make === 'crate' || t.make === 'plinth' || t.make === 'podium' || t.make === 'bench' ? '' : [t.x, t.y, t.z].map((v) => v.toFixed(2))}`), now = list(step), was = list(step - 1), come = now.filter((t) => !was.includes(t)); expect(come.length, `${name} ${step}`).toBeGreaterThan(0); if (kindOf(step) === kindOf(step - 1)) expect(was.filter((t) => !now.includes(t)), `${name} ${step}`).toEqual([]); }
  });
  it('has nothing between the sculpture and whoever looks at it', () => { for (const step of STEPS) for (const [w, d] of [[8, 6], [60, 48]]) for (const t of P.plinthOf(w, d, step).room.things) if (!/^(tables|trestle|plinth|podium|board)$/.test(t.make) && t.name !== 'shed-rug' || t.walls.length) expect(t.walls.length, `${step}: ${called(t)}`).toBeGreaterThan(0); });
  it('has the sculpture on something that is larger than it, and as high as any table', () => { for (const step of STEPS) { const { k, room } = P.plinthOf(60, 48, step), t = room.things.find((o) => !o.walls.length && !/board/.test(o.make) && o.make); expect(t.w * k).toBeGreaterThan(60); expect(t.d * k).toBeGreaterThan(48); expect(boxOf(t).max.y).toBeCloseTo(BENCH, 1); } });
  it('has no numbers and never says how far somebody has come', () => { for (const of of Object.values(ROOMS)) for (const step of STEPS) for (const t of of(step).room.things) if (t.sign && !t.goes) expect(t.sign.map((l) => l.text).join(' ')).not.toMatch(/\d|level|tier|step|unlock/i); });
  it('knows all of its things, and each in the steps of its own place', () => { for (const table of [H.WALLS, H.FLOORS, H.STRUNG]) for (const [kind, list] of Object.entries(table)) for (const [from] of list) expect(kindOf(from), `${kind} ${from}`).toBe(kind); });
});
