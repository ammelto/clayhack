// The tower as a rack of slabs, and the sculptor putting slabs on the table and away again when the hero takes some stairs.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { KINDS } from '../src/game/atlas.js';
import { ROLES } from '../src/game/roles.js';
import { SCULPTORS } from '../src/models/props/hands.js';
import { propNamed } from '../src/models/registry.js';
import { COLS, ROWS } from '../src/protocol.js';
import { FRONT, STOREY, WING, placeOf, rackOf } from '../src/view/rack.js';
import { BROAD, REACH } from '../src/view/person.js';
import { mateOf } from '../src/view/sculptor.js';
import { SIZE, tablet } from '../src/view/tablet.js';
import { themeFor } from '../src/view/themes.js';

let TowerView, HANDS;
beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ TowerView } = await import('../src/view/tower.js')); ({ HANDS } = await import('../src/view/journey.js')); });

const MAIN = 'The Dungeons of Doom', MINES = 'The Gnomish Mines', SKY = 'The Elemental Planes';
const floor = (dungeon, n, col, here = false, level = n + (col ? 50 : 0)) => ({ level, index: 1, dungeon, n, title: `Level ${n}`, note: '', lines: [], here, blank: false, old: false, col, row: n });
const plan = (deep, here, mines = []) => { const floors = [...Array.from({ length: deep }, (_, i) => floor(MAIN, i + 1, 0)), ...mines.map((n) => floor(MINES, n, 1))]; for (const f of floors) f.here = f.level === here; return { floors, joins: mines.length ? [{ from: 2, to: deep, up: false, kind: 'stairs' }] : [] }; };
const level = (x0, y0, x1, y1) => { const squares = new Uint8Array(COLS * ROWS); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) squares[y * COLS + x] = KINDS.indexOf(x === x0 || x === x1 || y === y0 || y === y1 ? 'wall' : 'floor'); return { style: 'main', name: 'Dlvl:2', squares, items: new Uint8Array(COLS * ROWS) }; };
const atlas = { seed: 7, levels: new Map(), get: (l) => atlas.levels.get(l) }; for (const l of [1, 2, 3, 4, 5, 53, 54]) atlas.levels.set(l, level(5 + l % 9, 4, 30 + l % 9, 15));
const who = { name: 'valkyrie', letter: '@', color: 7 };
const boxOf = (s, dy = 0) => new THREE.Box3(new THREE.Vector3(SIZE.x0, SIZE.y0 + dy, SIZE.z0), new THREE.Vector3(SIZE.x1, SIZE.y1, SIZE.z1)).translate(s.g.position);

describe('the tower', () => {
  it('has level 1 at the top, under the grass, and a place for every level', () => {
    const p = plan(5, 5, [4]), r = rackOf(p.floors); expect(placeOf(p.floors[0]).y).toBeGreaterThan(placeOf(p.floors[4]).y); expect(r.lawn).toBe(0); expect(r.y1).toBeGreaterThan(0); expect(r.y0).toBeLessThan(placeOf(p.floors[4]).y); expect(r.posts.length).toBe(3); expect(r.bars.length).toBe(13);      // the bars of two neighbours on the same post are one each
    for (const f of p.floors) { const q = placeOf(f); for (const s of [-1, 1]) expect(r.bars.some(([x, y]) => Math.abs(x - q.x - (s * WING) / 2) < 1e-6 && Math.abs(y - q.y - SIZE.y0) < 1e-6)).toBe(true); }
  });
  it('makes room for the grass under the Planes', () => { const sky = [0, 1].map((n) => ({ ...floor(SKY, n, 0), row: n - 1 })), p = plan(3, 3), r = rackOf([...p.floors, ...sky]), ys = [...p.floors, ...sky].map((f) => placeOf(f).y); expect(ys).not.toContain(-r.lawn * STOREY); expect(new Set(ys).size).toBe(5); });
  it('leaves the place of the level being played empty, unless the game is over', () => {
    const v = new TowerView({ picture: false }), p = plan(4, 2); v.fit = () => {}; Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 300 }); v.stand(who, 8, 6, 'floor'); v.build(p, atlas, 1, { quick: true }); while (v.stock());
    expect(v.slab(1).g.position.z).toBeGreaterThan(FRONT - SIZE.z0); expect(v.slab(1).g.position.y + SIZE.y0).toBeCloseTo(v.rack.desk); expect(v.slab(0).g.position.z).toBe(0); expect(v.hero.parent).toBe(v.slab(1).g);
    v.build(p, atlas, 1, { quick: true, out: false }); while (v.stock()); expect(v.slab(1).g.position).toEqual(placeOf(p.floors[1]));
  });
  it('knows which slab a line meets', () => {
    const v = new TowerView({ picture: false }), p = plan(4, 2); Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 300 }); v.build(p, atlas, 1, { quick: true }); const from = new THREE.Vector3(0, 6, 40), to = (x, y, z) => new THREE.Ray(from, new THREE.Vector3(x, y, z).sub(from).normalize());
    for (const i of [0, 2, 3]) { const q = placeOf(p.floors[i]); expect(v.floorAt(to(1, q.y + 0.3, FRONT))).toBe(i); } expect(v.floorAt(to(0, v.work.y, v.work.z))).toBe(1); expect(v.floorAt(to(60, 0, 0))).toBeNull(); expect(v.floorAt(to(0, placeOf(p.floors[1]).y + 0.6, FRONT))).toBe(1);
  });
  it('can be left for the slab on the table, seen whole from above, and come back to', () => {
    const v = new TowerView({ picture: false }), p = plan(4, 2); Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 250 }); v.stand(who, 8, 6, 'floor'); v.build(p, atlas, 1, { quick: true }); const tower = v.whole(), turn = v.turn;
    v.study(true, true); v.zoom(1e3); expect(v.spanGoal).toBe(v.slabSpan); expect(v.spanGoal).toBeGreaterThan(SIZE.x1 - SIZE.x0); expect(v.spanGoal).toBeLessThan(tower); expect(v.goal.x).toBeCloseTo(v.work.x); expect(v.goal.z).toBeCloseTo(v.work.z + (SIZE.z0 + SIZE.z1) / 2); v.pan(500, 500); expect(v.goal.x).toBeCloseTo(v.work.x);
    v.study(true, true); v.zoom(3); expect(v.goal.x).toBeCloseTo(v.work.x + v.spot.at.x); v.pan(1e5, 0); expect(v.goal.x).toBeCloseTo(v.work.x + SIZE.x1); v.pan(-1e5, 0); expect(v.goal.x).toBeCloseTo(v.work.x + SIZE.x0);
    v.study(false); expect(v.turn).toBe(turn); expect(v.whole()).toBeCloseTo(tower);
  });
  it('lets the camera go all the way round the slab on the table', () => {
    const v = new TowerView({ picture: false }), p = plan(4, 2); Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 250 }); v.stand(who, 8, 6, 'floor'); v.build(p, atlas, 1, { quick: true }); v.study(true, true); const there = () => { v.yaw = v.turn; v.tilt = v.lean; };
    for (let i = 0; i < 24; i++) {      // all of it stays in the picture, from every side
      v.spin(Math.PI / 12, i % 2 ? 0.4 : -0.4); there(); const [w, h] = v.room, e = v.bounds([[SIZE.x0, SIZE.x1, SIZE.y0, SIZE.y1, SIZE.z0, SIZE.z1]]); expect(e.x1 - e.x0).toBeLessThan(v.spanGoal); expect(e.y1 - e.y0).toBeLessThan((v.spanGoal * h) / w); expect(v.aside).toBe(Math.cos(v.turn) < 0.3);
    }
    v.spin(0, 9); expect(v.lean).toBeLessThan(Math.PI / 2); v.spin(0, -9); expect(v.lean).toBeGreaterThan(0);
    v.study(true, true); v.zoom(3); const at = v.goal.clone(); v.spin(2, -0.3); there(); expect(v.goal).toEqual(at); expect(v.spanGoal).toBe(3);      // what is looked at stays there
    const [r] = v.axes(); v.eye.copy(v.work); v.aim(); const from = v.goal.clone(); v.pan(50, 0); expect(v.goal.clone().sub(from).normalize().dot(r)).toBeCloseTo(1);      // across is across the picture, from any side
    v.spin(9); there(); v.study(true); expect(Math.abs(v.yaw)).toBeLessThanOrEqual(Math.PI);
  });
  it('is made of the same slabs as the map in the corner', () => { const v = new TowerView({ picture: false }), p = plan(3, 1); Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 300 }); v.build(p, atlas, 0, { quick: true }); while (v.stock(() => 2)); const own = v.slab(2).mesh.geometry.attributes, one = tablet(atlas.get(3).squares, v.themeAt(p.floors[2]), { n: 2 }).attributes; expect(own.position.array).toEqual(one.position.array); expect(own.color.array).toEqual(one.color.array); expect(themeFor('main', 'Dlvl:2').wall).toBe(v.themeAt(p.floors[2]).wall); });
});

// Whether a shoulder of somebody is in the picture, when the camera is as far out as it goes.
const seenBy = (j, who) => { const c = j.lens(); c.position.add(j.rise); c.updateMatrixWorld(); return who.arms.some((o) => { const { up, aside } = j.over_(c, o); return up > 1e-6 && aside > 1e-6; }); };
// Every pose of the way from one level to another, with what is in the picture.
function film(p, from, to, first, [w, h] = [1440, 900], left = { x: 12, y: 8 }, spot = 10) {
  const v = new TowerView({ picture: false }), was = { level: from, ...left, kind: 'down' }; Object.assign(v, { w, h, cx: w / 2, cy: h / 2 }); v.stand(who, spot, 6, 'floor'); let over = 0; expect(v.travel(p, atlas, { from, to, was, first }, { done: () => { over++; } })).toBe(true);
  const j = v.journey, poses = []; for (let t = 0; !over && t < 9; t += 1 / 12) { while (v.stock(j.fine)); j.pose = -1; j.t = t; j.frame(t); poses.push({ t, a: boxOf(j.a), b: j.b.g.visible ? boxOf(j.b) : null, others: [...v.slabs.values()].filter((s) => s !== j.a && s !== j.b && s.g.visible).map((s) => boxOf(s)), hero: v.hero.position.clone(), far: j.o * (1 - j.i), rise: j.rise, people: [['the sculptor', j.sculptor], ['the other one', j.mate]].filter(([, q]) => q.g.visible).map(([name, q]) => ({ name, middle: q.middle.clone(), seen: seenBy(j, q), arms: q.arms.map((o) => ({ palm: o.to.at.clone().add(new THREE.Vector3(0, 0.1, 0.4).applyQuaternion(o.turn)), carry: o.to.name === 'carry', wrist: o.wrist.clone(), elbow: o.elbow.clone(), shoulder: o.shoulder.clone() })) })) }); j.t = t; if (t >= j.end) j.finish(); }
  return { v, j, poses, over };
}
const WAYS = { 'a new level': [plan(4, 4), 3, 4, true], 'back up': [plan(4, 3), 4, 3, false], 'back down': [plan(5, 3), 2, 3, false], 'a new branch': [plan(4, 54, [4]), 3, 54, true], 'back from a branch': [plan(5, 3, [4, 5]), 54, 3, false], 'the top of it': [plan(3, 1), 2, 1, false] };
describe('taking some stairs', () => {
  for (const [name, args] of Object.entries(WAYS)) it(`${name}: puts one slab on the table and the other away`, () => {
    const { v, j, poses, over } = film(...args), end = poses.at(-1), start = poses[0]; expect(over).toBe(1); expect(start.a).toEqual(new THREE.Box3(new THREE.Vector3(SIZE.x0, SIZE.y0, SIZE.z0), new THREE.Vector3(SIZE.x1, SIZE.y1, SIZE.z1)).translate(v.work));
    expect(j.a.g.position.distanceTo(placeOf(j.from))).toBeLessThan(1e-6); expect(j.b.g.position.y + SIZE.y0).toBeCloseTo(v.rack.desk); expect(j.b.g.position.z).toBeGreaterThan(v.work.z + 2); expect(end.hero.distanceTo(j.came)).toBeLessThan(1e-6); expect(start.hero.distanceTo(j.left)).toBeLessThan(1e-6); expect(end.people).toEqual([]);
    if (args[3]) expect(start.b).toBeNull(); else expect(start.b.min.z).toBeCloseTo(SIZE.z0);      // a new one was nowhere before; an old one comes from its place
  });
  for (const [name, args] of Object.entries(WAYS)) it(`${name}: nothing goes through anything else`, () => {
    const { v, poses } = film(...args), slack = 0.02; const hits = (p, q) => p.clone().expandByScalar(-slack).intersectsBox(q);
    for (const { t, a, b, others, hero } of poses) {
      const at = `at ${t.toFixed(2)}`; for (const m of [a, b].filter(Boolean)) { for (const o of others) expect(hits(m, o), `slab ${at}`).toBe(false); expect(m.min.y, at).toBeGreaterThan(v.rack.desk - 1e-6); } if (b) expect(hits(a, b), `the two slabs ${at}`).toBe(false);
      const body = new THREE.Box3(hero.clone().add(new THREE.Vector3(-0.1, 0.02, -0.1)), hero.clone().add(new THREE.Vector3(0.1, 0.3, 0.1))); for (const m of [a, b, ...others].filter(Boolean)) if (hero.y - v.rack.desk > 0.35) expect(m.intersectsBox(body), `the hero ${at}`).toBe(false);
    }
  });
  const along = (a, b, f) => { for (let k = 0; k <= 1.0001; k += 0.1) f(a.clone().lerp(b, k)); };
  for (const [name, args] of Object.entries(WAYS)) it(`${name}: no arm goes through a slab`, () => {
    const { poses } = film(...args);
    for (const { t, a, b, others, people } of poses) for (const { name: whose, arms } of people) for (const o of arms) for (const [what, m] of [['the old slab', a], ['the new slab', b], ...others.map((m) => ['another slab', m])]) {
      if (!m) continue; const at = `${whose}, ${what}, ${t.toFixed(2)}`; if (!o.carry) expect(m.distanceToPoint(o.palm), `palm: ${at}`).toBeGreaterThan(0.1); along(o.wrist, o.elbow, (p) => expect(m.distanceToPoint(p), `forearm: ${at}`).toBeGreaterThan(0.2)); along(o.elbow, o.shoulder, (p) => expect(m.distanceToPoint(p), `upper arm: ${at}`).toBeGreaterThan(0.3));
    }
  });
  const SCREENS = { desktop: [1440, 900], square: [1000, 1000], 'an old one': [1024, 768], 'a wide one': [1920, 1080], 'a very wide one': [2560, 1080], 'a phone': [390, 844], 'a phone on its side': [844, 390] }, SPOTS = [[{ x: 3, y: 1 }, 70], [{ x: 40, y: 1 }, 40], [{ x: 76, y: 1 }, 5], [{ x: 40, y: 20 }, 74]];
  for (const [screen, size] of Object.entries(SCREENS)) it(`shows nobody on ${screen}, and only arms that are as long as arms are`, () => {
    for (const [name, args] of Object.entries(WAYS)) for (const [left, spot] of SPOTS) for (const { t, far, people } of film(...args, size, left, spot).poses) for (const q of people) {
      const at = `${name}, ${q.name}, from ${left.x} ${left.y} to ${spot}, ${t.toFixed(2)}`; expect(q.arms[0].shoulder.distanceTo(q.arms[1].shoulder), at).toBeCloseTo(2 * BROAD); if (far > 0.95) expect(q.seen, `a shoulder: ${at}`).toBe(false);
      for (const o of q.arms) expect(o.wrist.distanceTo(o.shoulder), at).toBeLessThan(REACH * 1.02);
    }
  }, 60000);
  it('has two people, in different sleeves', () => { for (const r of [...ROLES.map((o) => o.model), undefined]) { expect(mateOf(r)).not.toBe(r); expect(SCULPTORS[mateOf(r)]).toBeTruthy(); } });
  it('is over sooner when the slab was made long ago', () => { const { j } = film(...WAYS['back up']); expect(j.end).toBeLessThan(film(...WAYS['a new level']).j.end); });
  it('leaves the slabs as they were, however soon it is cut short', () => { const { v, j } = film(...WAYS['a new level']); j.frame(0.8); v.journey.clear(); for (const s of [j.a, j.b]) expect(s.mesh.geometry.attributes.position.array).toEqual(tablet(s.level.squares, s.theme, { n: 3 }).attributes.position.array); expect(v.hero.scale.x).toBe(1); });
  it('has its hands', () => { for (const n of HANDS) expect(propNamed(n), n).toBeTruthy(); });
});
