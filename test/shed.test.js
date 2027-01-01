// The shed that it all begins in: the same heroes in the same places as in the class, everything stands on something, where it drips there is a pail, and nobody else is there. What it has become is only told by what is in it.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { build, propNamed } from '../src/models/registry.js';
import { KILN as MODEL } from '../src/models/props/mini.js';
import { BY, K, KILN, SPOT } from '../src/view/desk.js';
import { partsOf, sorted } from '../src/view/kept.js';
import { HERO } from '../src/view/size.js';
import { BENCH } from '../src/view/specs.js';
import { boxer, called, together } from './placed.js';

const SHAPES = { wide: [1.6], 'very wide': [2.37], square: [1, { under: 0.18 }], 'the closed Duo': [382 / 580, { small: true, under: 0.2 }], 'a tall phone': [390 / 844, { small: true, under: 0.17 }] };      // under: what the buttons cover there
const MADE = [['valkyrie', 'burst', 2], ['wizard', 'cracked', 8], ['samurai', 'burst', 4], ['healer', 'glazed', 20], ['rogue', 'cracked', 11], ['tourist', 'burst', 1], ['knight', 'glazed', 14]].map(([who, fate, xl]) => ({ who, fate, xl, step: 1, kin: { race: 'human', gender: 'female', align: 'neutral' } }));
let S, C, TitleSet, KilnFace, Yonder, sheds, boxOf;      // sheds: the rack at each step (room), and the shed round it (round)
beforeAll(async () => {
  globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; S = await import('../src/view/shed.js'); C = await import('../src/view/classroom.js'); ({ TitleSet } = await import('../src/view/title.js')); ({ KilnFace } = await import('../src/view/kiln.js')); ({ Yonder } = await import('../src/view/yonder.js')); boxOf = await boxer();
  sheds = [[1, 0], [2, 1], [3, 3], [4, 4], [5, 7], [5, 0]].flatMap(([step, many]) => [1.6, 0.6].map((aspect) => { const p = S.placeAt(step, aspect, MADE.slice(0, many)), room = p.room(), round = p.round(), boxed = (r) => r.things.map((t) => [called(t), boxOf(t), t]); return { ...p, many, what: `${step} ${aspect} with ${many}`, room, round, places: [[room, boxed(room)], [round, boxed(round)]] }; }));
}, 120000);
const title = (aspect, home, more = {}) => Object.assign(Object.create(TitleSet.prototype), { stage: { camera: { aspect }, calm: false }, home, small: false, under: 0, beside: 0, on: true, seat: null, made: [], pieces: () => [], kept: new Map(), ...more });
const pictured = (aspect, home, more) => { const v = title(aspect, home, more).view(null), c = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(v.lens)), aspect, 0.1, 300); c.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.tilt) * v.far, v.y + Math.sin(v.tilt) * v.far, v.z + Math.cos(v.yaw) * Math.cos(v.tilt) * v.far); c.lookAt(v.x, v.y, v.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); return (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(c); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1; }; };

describe('the shed', () => {
  it('has the heroes in the same places as the class, and the letters of the name on boards it has', () => { for (const { rack, room, what } of sheds) { const own = rack.tall ? C.TALL : C.RACK; for (const n of ROLES.keys()) { expect(C.seatOf(n, rack), what).toEqual(C.seatOf(n, own)); const h = room.things.filter((t) => t.hero === n), s = C.seatOf(n, rack); expect(h.map((t) => [t.x, t.y, t.z]), what).toEqual([[s.x, s.y, s.z]]); } for (const l of C.lettersOf(rack)) expect(rack.boards[l.board], what).toBe(own.boards[l.board]); } });
  it('has nothing on its rack that comes through the cards, which hang before it', async () => { const { CLEAR } = await import('../src/view/title.js'), { FURNITURE } = await import('../src/view/room.js'); for (const { rack, what } of sheds) for (const neat of [false, true]) { const far = Math.max(...FURNITURE.stand({ ...rack, neat }).map(([g]) => { g.computeBoundingBox(); return g.boundingBox.max.z; })); expect(far - rack.d / 2, what).toBeGreaterThan(0.1); expect(far - rack.d / 2, what).toBeLessThan(CLEAR - 0.05); } });
  it('has a model for all of it', () => { for (const { room, round } of sheds) for (const t of [...room.things, ...round.things, BY]) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  it('has room for all of it', () => {
    for (const { what, places } of sheds) for (const [room, all] of places) { const inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3), bad = []; all.forEach(([a, p, t], i) => { if (!inside.containsBox(t.make === 'bulb' ? new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(t.x, t.y, t.z), new THREE.Vector3(1, 1, 1)) : p)) bad.push(`${a} is not in the room`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b}`); }); expect(bad, what).toEqual([]); }
  });
  it('has nothing that floats: what is not on the floor is on a board, on the crate or the bench or on a wall, or it is the bulb on its cord', () => {
    for (const { what, places } of sheds) for (const [, all] of places) { const bases = all.filter(([, , t]) => t.make); for (const [a, b, t] of all) { if (!t.y || t.make === 'bulb' || t.sign || t.z < 0.3) continue; if (t.name === 'mini-kiln-door') { expect(t.y, what).toBeCloseTo(BENCH + MODEL.SHUT[0] * MODEL.size); continue; }      // on the ledge of the kiln
      const mid = b.getCenter(new THREE.Vector3()); expect(bases.some(([, o, u]) => (u.boards || [u.make === 'trestle' ? BENCH : u.y + u.high]).some((y) => Math.abs(y - t.y) < 1e-6) && mid.x > o.min.x && mid.x < o.max.x && mid.z > o.min.z && mid.z < o.max.z), `${what}: ${a}`).toBe(true); expect(Math.abs(b.min.y - t.y), `${what}: ${a}`).toBeLessThan(0.1); } }
  });
  it('leaks at first, with a pail wherever it drips, and only the stains are left once the roof is mended', () => {
    for (const { step, round } of sheds) { const pails = round.things.filter((t) => t.name === 'shed-pail'), drops = round.leaks.filter(([, z]) => z); expect(round.leaks.length).toBeGreaterThan(1); expect(round.leaks.every((l) => l[3] === (step < 2 ? 1 : 0))).toBe(true); expect(pails.map((t) => [t.x, t.z])).toEqual(step < 2 ? drops.map(([x, z]) => [x, z]) : []); }
  });
  it('shows its bulb in a window of any shape, and the pail in a wide one', () => { for (const [name, [aspect, more]] of Object.entries(SHAPES)) { const on = pictured(aspect, 1, more), { things } = S.placeAt(1, aspect).round(), far = (x, y, z) => on((x - SPOT.x) * K, (y - SPOT.y) * K, (z - SPOT.z) * K), b = things.find((t) => t.make === 'bulb'), p = things.find((t) => t.name === 'shed-pail'); expect(far(b.x, b.y, b.z), name).toBe(true); if (aspect > 1.2) expect(far(p.x, p.y + 0.8, p.z), name).toBe(true); } });
  it('has a flyer whose corner curls a little more at each step', () => { const far = [1, 2, 3, 4, 5].map((step) => { const t = S.placeAt(step, 1.6).round().things.find((o) => /^shed-flyer/.test(o.name)); return new THREE.Box3().setFromObject(build({ kind: 'prop', name: t.name }), true).max.z; }); for (let i = 1; i < 5; i++) expect(far[i], `${i + 1}`).toBeGreaterThan(far[i - 1]); });
  it('belongs to one person: nothing that anybody left, no window to walk past yet, and no lamp but the bulb', () => { const { round } = sheds[0], many = (n) => round.things.filter((t) => t.name === n || t.make === n).length; expect([many('bulb'), many('lamp'), many('shed-key')]).toEqual([1, 0, 1]); expect(round.things.some((t) => /window|cardigan|specs/.test(t.name || ''))).toBe(false); });
  it('changes a few things at each step, and what was there stays', () => {
    for (const aspect of [1.6, 0.6]) { const rooms = [1, 2, 3, 4, 5].map((step) => new Set(S.placeAt(step, aspect).round().things.map(called))); for (let i = 1; i < 5; i++) { const gone = [...rooms[i - 1]].filter((n) => !rooms[i].has(n) && !/^shed-flyer/.test(n)), come = [...rooms[i]].filter((n) => !rooms[i - 1].has(n) && !/^shed-flyer/.test(n)); expect(gone.sort(), `${i + 1}`).toEqual({ 1: ['crate', 'shed-pail'], 2: ['trestle'] }[i] || []); expect(come.sort(), `${i + 1}`).toEqual([['ledge', 'shed-patch', 'shop-bags'], ['bench', 'mini-helper', 'shop-bucket-glaze'], ['mini-palette', 'shop-window'], ['POTTERY', 'mini-magnifier', 'shed-sign']][i - 1]); } }
    for (const name of ['shed-key', 'mini-kiln', 'mini-brushes', 'mini-paints']) expect(new Set([1, 2, 3, 4, 5].map((step) => { const t = S.placeAt(step, 1.6).round().things.find((o) => o.name === name); return JSON.stringify([t.x, t.y, t.z]); })).size, name).toBe(1);
  });
  it('keeps the games that were lost on the whoops shelf, the newest first, and gives whoever got out alive a better place', () => {
    for (const { room, rack, many, what } of sheds) { const { lost, won } = sorted(MADE.slice(0, many), rack.tall ? 5 : 6, rack.tall ? 1 : 2), out = room.things.filter((t) => t.piece), low = out.filter((t) => t.piece.fate !== 'glazed'), best = out.filter((t) => t.piece.fate === 'glazed'); expect(low.map((t) => t.piece), what).toEqual(lost); expect(best.map((t) => t.piece), what).toEqual(won); expect(low.every((t) => t.y === rack.boards[rack.kept ?? 0]), what).toBe(true); expect(best.every((t) => t.y > rack.boards[rack.cast.at(-1)]), what).toBe(true); for (let i = 1; i < low.length; i++) expect(low[i].x).toBeGreaterThan(low[i - 1].x); expect(room.things.filter((t) => t.sign?.[0].text === 'WHOOPS SHELF').length, what).toBe(1); expect(room.things.some((t) => t.name === 'class-whoops'), what).toBe(lost.length < (rack.tall ? 3 : 4)); }
    for (const step of [5, 6]) for (const a of [1.6, 0.6]) { const list = S.sculptsAt(step, a, MADE).map((s) => JSON.stringify(s)), { things } = S.placeAt(step, a, MADE).room(); for (const t of things.filter((o) => o.piece)) for (const p of partsOf(t.piece)) expect(list).toContain(JSON.stringify(p)); }
  });
  it('shows them in a window of any shape, clear of the cards', () => { for (const [name, [aspect, more]] of Object.entries(SHAPES)) for (const home of [1, 6]) { const on = pictured(aspect, home, { made: MADE, ...more }), p = S.placeAt(home, aspect, MADE), out = p.room().things.filter((t) => t.piece), lost = out.filter((t) => t.piece.fate !== 'glazed'), won = out.filter((t) => t.piece.fate === 'glazed'); for (const t of [lost[0], won[0]]) expect(on(t.x, t.y + 0.1, t.z) && on(t.x - 0.9, t.y + 1, t.z), `${name} ${home} ${t.piece.who}`).toBe(true); if (p.rack.tall) expect(lost.every((t) => on(t.x, t.y, t.z + 0.6)), `${name} ${home}`).toBe(true); } });
  it('goes on to the class, just as it was, and is the class for whoever says nothing else', () => { for (const a of [1.6, 0.6]) for (const step of [6, 7, undefined, NaN]) { const p = S.placeAt(step, a); expect([p.step, p.rack, p.light, p.top]).toEqual([6, C.rackFor(a), null, 'canvas']); expect(p.round()).toEqual(C.roundOf()); expect(p.room()).toEqual(C.classOf(C.rackFor(a))); expect(S.placeAt(step, a, MADE).room()).toEqual(C.classOf(C.rackFor(a), MADE)); expect(S.sculptsAt(step, a)).toEqual(S.sculptsAt(6, a)); } expect(title(1.6).view(null)).toEqual(title(1.6, 6).view(null)); });
  it('asks where one is each time the title comes up, and puts up that place', () => {
    const at = [], t = Object.assign(title(1.6), { on: false, home: 6, root: {}, furnish() { at.push(this.where().step); this.now = this.where(); }, veil() {} }); Object.defineProperty(t, 'whole', { value: true }); t.stage.lens = { set() {} };
    for (const n of [1, 1, 5, null, 6]) { t.venue = () => n; t.open(); t.open(); t.on = false; } expect(at).toEqual([1, 1, 5, 5, 6]);      // null: not known, so it stays as it was
  });
  it('clears away what it was before, once there is something new to see', () => {
    const at = [], t = Object.assign(title(1.6), { on: false, home: 1, root: {}, venue: () => 1, veil() {}, furnish() { const { like } = this; this.now = this.where(); if (!this.kept.has(like)) this.kept.set(like, { like, set: { clear() { at.push(like); } }, far: { clear() {}, g: { removeFromParent() {} } }, g: { removeFromParent() {} } }); } }); Object.defineProperty(t, 'whole', { value: true }); t.stage.lens = { set() {} };
    const come = (list) => { t.pieces = () => list; t.open(); t.on = false; return t.kept.size; }; expect(come([])).toBe(1); expect(come([])).toBe(1); expect(at.length).toBe(0); expect(come(MADE.slice(0, 1))).toBe(1); expect(at.length).toBe(1); t.venue = () => 2; expect(come(MADE.slice(0, 1))).toBe(1); expect(at.length).toBe(2);
  });
  it('is a title that still does all it has to: nothing it is given hides what it can do by itself', () => {
    const stage = { onPose: [], camera: { aspect: 1.6 }, scene: new THREE.Scene(), renderer: {}, set: {} }, t = new TitleSet(stage), own = Object.keys(t).filter((k) => k in TitleSet.prototype); expect(own).toEqual([]); expect([t.venue(), t.pieces(), t.home]).toEqual([null, [], 6]);      // until the saved games are read
   
    let waited = 0; Object.assign(t, { veiled: true, wait() { waited++; } }); t.step(0.1); expect(waited).toBe(1);      // the stage says so for each picture, and the lump of clay goes on until all is there
  });
  it('has the box with the settings on the side of the small kiln, which is the same in every place', () => {
    for (const home of [1, 6]) {
      const t = S.placeAt(home, 1.6).round().things.find((o) => o.name === 'mini-kiln'), b = boxOf(t), f = Object.assign(Object.create(KilnFace.prototype), { set: {}, root: new THREE.Group(), w: 10, h: 12 }); f.stand(); const { position: p, scale: { x: s } } = f.root, { x, y, z, w, h } = f.frame;
      expect(p.x).toBeGreaterThan(b.min.x); expect(p.x + 10 * s).toBeLessThan(b.max.x); expect(p.y).toBeLessThan(b.max.y); expect(p.y - 12 * s).toBeGreaterThan(b.min.y); expect(Math.abs(p.z - b.max.z)).toBeLessThan(0.25);
      const mid = Yonder.at(x, y, z); expect(mid.x).toBeCloseTo(p.x + 5 * s); expect(mid.y).toBeCloseTo(p.y - 6 * s); expect(mid.z).toBeCloseTo(p.z); expect([w / K, h / K]).toEqual([expect.closeTo(10 * s), expect.closeTo(12 * s)]);
    }
  });
});
describe('the workshop behind the rack', () => {
  const stage = (aspect) => ({ onPose: [], camera: new THREE.PerspectiveCamera(30, aspect, 0.1, 300), scene: new THREE.Scene(), renderer: {}, set: {} });
  it('is seen from the very place from which the heroes are, so that a thing on the bench is where it would be beside them', () => {
    for (const aspect of [1.6, 0.66]) { const s = stage(aspect), y = new Yonder(s), c = s.camera; c.position.set(-157, 9, 31); c.lookAt(-160, 7, 1.5); c.updateMatrixWorld(); y.aim(c, -160, 29); for (const [a, b, d] of [[0, 0, 0], [7.8, 14, 1.5], [-40, 30, -200]]) { const here = new THREE.Vector3(a - 160, b, d).project(c), there = Yonder.at(a, b, d).project(y.camera); expect(there.x).toBeCloseTo(here.x, 5); expect(there.y).toBeCloseTo(here.y, 5); } }
  });
  it('has everything in the one size of the workshop, where a hero is as high as in play', () => { expect(1.4 / K).toBeCloseTo(HERO); expect(KILN.size).toBe(MODEL.size); expect(KILN.shut).toEqual(MODEL.SHUT); for (const { round } of sheds) for (const t of round.things) if (/^mini-/.test(t.name || '')) expect(t.size, t.name).toBe(/^mini-kiln/.test(t.name) ? MODEL.size : 1); expect(BY.size).toBe(K); });
  it('has as many lamps as the stage, or nothing made of clay could share its program with what is there', async () => {
    const src = (await import('node:fs')).readFileSync(new URL('../src/view/stage.js', import.meta.url), 'utf8'), y = new Yonder(stage(1)); let points = 0; y.scene.traverse((o) => { if (o.isPointLight) points++; }); const [, many] = src.match(/this\.lamps = Array\.from\({ length: (\d+) }, \(\) => { const l = new THREE\.PointLight/); expect(points).toBe(1 + +many);
  });
  it('has a brush beside the rack that touches nothing of it', () => { for (const { places: [[, all]] } of sheds) { const b = boxOf(BY); expect(Math.abs(b.min.y)).toBeLessThan(0.1); for (const [name, o] of all) expect(b.intersectsBox(o), name).toBe(false); } });
});
