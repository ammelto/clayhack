// The tower as a rack of slabs, and the sculptor putting slabs on the table and away again when the hero takes some stairs.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { KINDS } from '../src/game/atlas.js';
import { ROLES } from '../src/game/roles.js';
import { SCULPTORS } from '../src/models/props/hands.js';
import { propNamed } from '../src/models/registry.js';
import { COLS, ROWS } from '../src/protocol.js';
import { OFF } from '../src/view/rigs.js';
import { tiltAt } from '../src/view/zoom.js';
import { FRONT, STOREY, WING, placeOf, rackOf } from '../src/view/rack.js';
import { BROAD, REACH } from '../src/view/person.js';
import { matesOf } from '../src/view/sculptor.js';
import { SIZE, SQUARE, tablet } from '../src/view/tablet.js';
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
    v.study(true, true); v.zoom(3); expect(v.goal.x).toBeCloseTo(v.work.x + v.spot.at.x);
    // It stops before the edge, with the edge itself still well in the picture, and mostly clay in it.
    for (const [way, edge] of [[1, SIZE.x1], [-1, SIZE.x0]]) { v.pan(way * 1e5, 0); const past = (v.goal.x - v.work.x - edge) * way; expect(past).toBeLessThan(-0.15 * v.spanGoal); expect(past).toBeGreaterThan(-0.4 * v.spanGoal); }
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
  describe('made ready before anybody asks for the map', () => {
    const ready = () => { const v = new TowerView({ picture: false }), drawn = []; Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 300, now: { level: 1 }, look() {}, wake() {}, renderer: { compile() {}, properties: { get: () => ({}) }, getRenderTarget: () => null, setRenderTarget() {}, shadowMap: {}, render: () => drawn.push(1) } }); v.stand(who, 8, 6, 'floor'); return { v, drawn }; };
    it('has all of it drawn once, and is shut again', async () => { const { v, drawn } = ready(); await v.prepare(atlas); expect(drawn.length).toBeGreaterThan(0); expect(v.open).toBe(false); expect(v.plan).toBeNull(); });
    it('leaves the map alone if it is opened meanwhile', async () => { const { v } = ready(), done = v.prepare(atlas), p = plan(4, 2); v.build(p, atlas, 1, { quick: true }); await done; expect(v.open).toBe(true); expect(v.plan).toBe(p); });
  });
  it('is made of the same slabs as the map', () => { const v = new TowerView({ picture: false }), p = plan(3, 1); Object.assign(v, { w: 1000, h: 600, cx: 500, cy: 300 }); v.build(p, atlas, 0, { quick: true }); while (v.stock(() => 2)); const own = v.slab(2).mesh.geometry.attributes, one = tablet(atlas.get(3).squares, v.themeAt(p.floors[2]), { n: 2 }).attributes; expect(own.position.array).toEqual(one.position.array); expect(own.color.array).toEqual(one.color.array); expect(themeFor('main', 'Dlvl:2').wall).toBe(v.themeAt(p.floors[2]).wall); });
});

// Whether a shoulder of somebody is in the picture. The camera is that of view/passage.js on its way out and in again, in the sizes of the tower.
const BIG = 1 / SQUARE, CLOSE = OFF / BIG, STEEP = tiltAt(1);
const inView = (j, [w, h]) => {      // for a place: whether something that is so thick would be seen there
  const far = j.o * (1 - j.i), off = j.span / (w / h) / 2 / Math.tan(Math.PI / 12), d = Math.exp(Math.log(CLOSE) * (1 - far) + Math.log(off) * far), tilt = STEEP + (j.wideTilt - STEEP) * far, at = (j.i > 0 ? j.came : j.left).clone().lerp(j.mid, (d - CLOSE) / (off - CLOSE)).addScaledVector(j.rise, far);
  const c = new THREE.PerspectiveCamera(30, w / h, 0.05, 400), t = Math.tan(Math.PI / 12); c.position.set(at.x, at.y + Math.sin(tilt) * d, at.z + Math.cos(tilt) * d); c.lookAt(at); c.updateMatrixWorld();
  return (place, thick) => { const p = place.clone().applyMatrix4(c.matrixWorldInverse), y = (t * -p.z) / (1 + (j.zoom - 1) * far); return p.z < 0 && Math.abs(p.x) < (y * w) / h + thick && Math.abs(p.y) < y + thick; };
};
// Every pose of the way from one level to another, with what is in the picture.
function film(p, from, to, first, [w, h] = [1440, 900], left = { x: 12, y: 8 }, spot = 10) {
  const v = new TowerView({ picture: false }), was = { level: from, ...left, kind: 'down' }; Object.assign(v, { w, h, cx: w / 2, cy: h / 2 }); v.stand(who, spot, 6, 'floor'); let over = 0; expect(v.travel(p, atlas, { from, to, was, first }, { done: () => { over++; } })).toBe(true);
  const j = v.journey, poses = []; for (let t = 0; !over && t < 9; t += 1 / 12) { while (v.stock(j.fine)); j.pose = -1; j.t = t; j.frame(t); poses.push({ t, a: boxOf(j.a), b: j.b.g.visible ? boxOf(j.b) : null, others: [...v.slabs.values()].filter((s) => s !== j.a && s !== j.b && s.g.visible).map((s) => boxOf(s)), hero: v.hero.position.clone(), wide: v.hero.scale.x, far: j.o * (1 - j.i), rise: j.rise, people: [['the sculptor', j.sculptor], ['the one on the left', j.mates[0]], ['the one on the right', j.mates[1]]].filter(([, q]) => q.g.visible).map(([name, q]) => ({ name, middle: q.middle.clone(), seen: q.arms.some((o) => inView(j, [w, h])(o.shoulder, 0.4)), stray: q.arms.some((o) => inView(j, [w, h])(o.elbow, 0.1) && !inView(j, [w, h])(o.wrist, 0.4)), arms: q.arms.map((o) => ({ palm: o.to.at.clone().add(new THREE.Vector3(0, 0.1, 0.4).applyQuaternion(o.turn)), carry: o.to.name === 'carry', wrist: o.wrist.clone(), elbow: o.elbow.clone(), shoulder: o.shoulder.clone() })) })) }); j.t = t; if (t >= j.end) j.finish(); }
  return { v, j, poses, over };
}
const WAYS = { 'a new level': [plan(4, 4), 3, 4, true], 'back up': [plan(4, 3), 4, 3, false], 'back down': [plan(5, 3), 2, 3, false], 'a new branch': [plan(4, 54, [4]), 3, 54, true], 'back from a branch': [plan(5, 3, [4, 5]), 54, 3, false], 'back into a branch': [plan(5, 54, [4, 5]), 3, 54, false], 'the top of it': [plan(3, 1), 2, 1, false] };
describe('taking some stairs', () => {
  for (const [name, args] of Object.entries(WAYS)) it(`${name}: puts one slab on the table and the other away`, () => {
    const { v, j, poses, over } = film(...args), end = poses.at(-1), start = poses[0]; expect(over).toBe(1); expect(start.a).toEqual(new THREE.Box3(new THREE.Vector3(SIZE.x0, SIZE.y0, SIZE.z0), new THREE.Vector3(SIZE.x1, SIZE.y1, SIZE.z1)).translate(v.work));
    expect(j.a.g.position.distanceTo(placeOf(j.from))).toBeLessThan(1e-6); expect(j.b.g.position.y + SIZE.y0).toBeCloseTo(v.rack.desk); expect(j.b.g.position.z).toBeGreaterThan(v.work.z + 2); expect(end.hero.distanceTo(j.came)).toBeLessThan(1e-6); expect(start.hero.distanceTo(j.left)).toBeLessThan(1e-6); expect(end.people).toEqual([]);
    if (args[3]) expect(start.b).toBeNull(); else if (args[2] < 50) expect(start.b.min.z).toBeCloseTo(SIZE.z0); else expect(start.b.min.z).toBeGreaterThan(SIZE.z1);      // a new one was nowhere before; an old one comes from its place, and has been taken out already if that is in another column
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
    for (const [name, args] of Object.entries(WAYS)) for (const [left, spot] of SPOTS) for (const { t, people } of film(...args, size, left, spot).poses) for (const q of people) {
      const at = `${name}, ${q.name}, from ${left.x} ${left.y} to ${spot}, ${t.toFixed(2)}`; expect(q.arms[0].shoulder.distanceTo(q.arms[1].shoulder), at).toBeCloseTo(2 * BROAD); expect(q.seen, `a shoulder: ${at}`).toBe(false); if (q.name === 'the sculptor') expect(q.stray, `an elbow and no hand: ${at}`).toBe(false);
      for (const o of q.arms) expect(o.wrist.distanceTo(o.shoulder), at).toBeLessThan(REACH * 1.02);
    }
  }, 60000);
  // A slab falls that is held on one side only. There have to be hands, or bars of the tower, under it on both sides of its middle, whichever way one looks.
  for (const [name, args] of Object.entries(WAYS)) it(`${name}: no slab is ever held up on one side only`, () => {
    const { v, j, poses } = film(...args); let up = 0;
    for (const { t, a, b, people } of poses) for (const [what, m, home] of [['the old slab', a, placeOf(j.from)], ['the new slab', b, placeOf(j.to)]]) {
      if (!m || m.min.y - v.rack.desk < 1e-6) continue; const mid = m.getCenter(new THREE.Vector3()), low = home.y + SIZE.y0, at = `${what}, ${t.toFixed(2)}`, on = [];
      if (Math.abs(mid.x - home.x) < 0.01 && Math.abs(m.min.y - low) < 0.04) { const z0 = Math.max(m.min.z, SIZE.z0), z1 = Math.min(m.max.z, SIZE.z1 - 0.22); if (z1 > z0) for (const x of [m.min.x, m.max.x]) on.push([x, z0], [x, z1]); if (z0 < mid.z && z1 > mid.z) continue; }
      up++; for (const q of people) if (q.name !== 'the sculptor') for (const o of q.arms) if (m.distanceToPoint(o.palm) < 0.45) on.push([o.palm.x, o.palm.z]);
      if (b === m && m.min.y - v.rack.desk < 0.25 && !on.length) continue;      // it is let go of from no higher than that
      const x = on.map((o) => o[0]), z = on.map((o) => o[1]); expect(Math.min(...x), `left: ${at}`).toBeLessThan(mid.x - 3); expect(Math.max(...x), `right: ${at}`).toBeGreaterThan(mid.x + 3); expect(Math.min(...z), `behind: ${at}`).toBeLessThan(mid.z - 0.1); expect(Math.max(...z), `in front: ${at}`).toBeGreaterThan(mid.z + 0.1);
    }
    expect(up).toBeGreaterThan(8);
  });
  it('has three people, in different sleeves', () => { for (const r of [...ROLES.map((o) => o.model), undefined]) { const all = [r, ...matesOf(r)]; expect(all.length).toBe(3); expect(new Set(all).size, r).toBe(3); for (const m of matesOf(r)) expect(SCULPTORS[m]).toBeTruthy(); } });
  it('is over sooner when the slab was made long ago', () => { const { j } = film(...WAYS['back up']); expect(j.end).toBeLessThan(film(...WAYS['a new level']).j.end); });
  it('never makes the hero bigger than they are in the game, however far off the camera is', () => {
    for (const [name, args] of Object.entries(WAYS)) { const { poses } = film(...args); expect(Math.max(...poses.map((p) => p.far)), name).toBe(1); for (const { t, wide } of poses) expect(wide, `${name}, ${t.toFixed(2)}`).toBeLessThan(1 / 3 + 1e-6); }
  });
  it('leaves the slabs as they were, however soon it is cut short', () => { const { v, j } = film(...WAYS['a new level']); j.frame(0.8); v.journey.clear(); for (const s of [j.a, j.b]) expect(s.mesh.geometry.attributes.position.array).toEqual(tablet(s.level.squares, s.theme, { n: 3, tiles: 6 }).attributes.position.array); expect(v.hero.scale.x).toBe(1); });
  it('has its hands', () => { for (const n of HANDS) expect(propNamed(n), n).toBeTruthy(); });
});
