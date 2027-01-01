// The shed that it all begins in: the same heroes in the same places as in the class, everything stands on something, where it drips there is a pail, and nobody else is there. What it has become is only told by what is in it.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { build, propNamed } from '../src/models/registry.js';
import { boxer, called, together } from './placed.js';

const SHAPES = { wide: [1.6], 'very wide': [2.37], square: [1], 'the closed Duo': [382 / 580, { small: true, under: 0.2 }], 'a tall phone': [390 / 844, { small: true, under: 0.17 }] };      // under: what the buttons cover there
const MADE = [['valkyrie', 'burst', 2], ['wizard', 'cracked', 8], ['samurai', 'burst', 4], ['healer', 'glazed', 20], ['rogue', 'cracked', 11], ['tourist', 'burst', 1], ['knight', 'glazed', 14]].map(([who, fate, xl]) => ({ who, fate, xl, step: 1, kin: { race: 'human', gender: 'female', align: 'neutral' } }));
let S, C, TitleSet, KilnFace, sheds;
beforeAll(async () => {
  globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; S = await import('../src/view/shed.js'); C = await import('../src/view/classroom.js'); ({ TitleSet } = await import('../src/view/title.js')); ({ KilnFace } = await import('../src/view/kiln.js')); const boxOf = await boxer();
  sheds = [[1, 0], [2, 1], [3, 3], [4, 4], [5, 7], [5, 0]].flatMap(([step, many]) => [1.6, 0.6].map((aspect) => { const p = S.placeAt(step, aspect, MADE.slice(0, many)), room = p.room(); return { ...p, many, what: `${step} ${aspect} with ${many}`, room, all: room.things.map((t) => [called(t), boxOf(t), t]) }; }));
}, 120000);
const title = (aspect, home, more = {}) => Object.assign(Object.create(TitleSet.prototype), { stage: { camera: { aspect }, calm: false }, home, small: false, under: 0, beside: 0, on: true, seat: null, made: [], pieces: () => [], kept: new Map(), ...more });
const pictured = (aspect, home, more) => { const v = title(aspect, home, more).view(null), c = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(v.lens)), aspect, 0.1, 300); c.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.tilt) * v.far, v.y + Math.sin(v.tilt) * v.far, v.z + Math.cos(v.yaw) * Math.cos(v.tilt) * v.far); c.lookAt(v.x, v.y, v.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); return (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(c); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1; }; };

describe('the shed', () => {
  it('has the heroes in the same places as the class, and the letters of the name on boards it has', () => { for (const { rack, room, what } of sheds) { const own = rack.tall ? C.TALL : C.RACK; for (const n of ROLES.keys()) { expect(C.seatOf(n, rack), what).toEqual(C.seatOf(n, own)); const h = room.things.filter((t) => t.hero === n), s = C.seatOf(n, rack); expect(h.map((t) => [t.x, t.y, t.z]), what).toEqual([[s.x, s.y, s.z]]); } for (const l of C.lettersOf(rack)) expect(rack.boards[l.board], what).toBe(own.boards[l.board]); } });
  it('has a model for all of it', () => { for (const { room } of sheds) for (const t of room.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  it('has room for all of it', () => {
    for (const { what, room, all } of sheds) { const inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3), bad = []; all.forEach(([a, p, t], i) => { if (!inside.containsBox(p)) bad.push(`${a} is not in the room`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b}`); }); expect(bad, what).toEqual([]); }
  });
  it('has nothing that floats: what is not on the floor is on a board, on the crate or the bench or on a wall, or it is the bulb on its cord', () => {
    for (const { what, all } of sheds) { const bases = all.filter(([, , t]) => t.make); for (const [a, b, t] of all) { if (!t.y || t.make === 'bulb' || t.z < 0.3) continue; const mid = b.getCenter(new THREE.Vector3()); expect(bases.some(([, o, u]) => (u.boards || [u.high]).some((y) => Math.abs(y - t.y) < 1e-6) && mid.x > o.min.x && mid.x < o.max.x && mid.z > o.min.z && mid.z < o.max.z), `${what}: ${a}`).toBe(true); expect(Math.abs(b.min.y - t.y), `${what}: ${a}`).toBeLessThan(0.1); } }
  });
  it('leaks at first, with a pail wherever it drips, and only the stains are left once the roof is mended', () => {
    for (const { step, room } of sheds) { const pails = room.things.filter((t) => t.name === 'shed-pail'), drops = room.leaks.filter(([, z]) => z); expect(room.leaks.length).toBeGreaterThan(1); expect(room.leaks.every((l) => l[3] === (step < 2 ? 1 : 0))).toBe(true); expect(pails.map((t) => [t.x, t.z])).toEqual(step < 2 ? drops.map(([x, z]) => [x, z]) : []); }
  });
  it('shows its bulb, and a pail, in a window of any shape', () => { for (const [name, [aspect, more]] of Object.entries(SHAPES)) { const on = pictured(aspect, 1, more), { things } = S.placeAt(1, aspect).room(), b = things.find((t) => t.make === 'bulb'); expect(on(b.x, b.y - 0.5, b.z) && on(b.x, b.y + 0.5, b.z), name).toBe(true); expect(things.some((t) => t.name === 'shed-pail' && on(t.x, 0.9, t.z)), name).toBe(true); } });
  it('has a flyer whose corner curls a little more at each step', () => { const far = [1, 2, 3, 4, 5].map((step) => { const t = S.placeAt(step, 1.6).room().things.find((o) => /^shed-flyer/.test(o.name)); return new THREE.Box3().setFromObject(build({ kind: 'prop', name: t.name }), true).max.z; }); for (let i = 1; i < 5; i++) expect(far[i], `${i + 1}`).toBeGreaterThan(far[i - 1]); });
  it('belongs to one person: one stool and one mug, no window to walk past yet, and no lamp but the bulb', () => { const { room } = sheds[0], many = (n) => room.things.filter((t) => t.name === n || t.make === n).length; expect([many('shop-stool'), many('class-mug'), many('bulb'), many('lamp'), many('shed-key')]).toEqual([1, 1, 1, 0, 1]); expect(room.things.some((t) => /window|cardigan|specs/.test(t.name || ''))).toBe(false); });
  it('changes a few things at each step, and what was there stays', () => {
    for (const aspect of [1.6, 0.6]) { const rooms = [1, 2, 3, 4, 5].map((step) => new Set(S.placeAt(step, aspect).room().things.map(called))); for (let i = 1; i < 5; i++) { const gone = [...rooms[i - 1]].filter((n) => !rooms[i].has(n) && !/^shed-flyer/.test(n)), come = [...rooms[i]].filter((n) => !rooms[i - 1].has(n) && !/^shed-flyer/.test(n)); expect(gone, `${i + 1}`).toEqual({ 1: ['shed-pail'], 2: ['crate'] }[i] || []); expect(come, `${i + 1}`).toEqual([['shed-patch', 'ledge', 'shop-bags'], ['bench', 'shop-bucket-glaze'], ['shop-window'], ['shed-sign', 'POTTERY', 'shed-rug']][i - 1]); } }
    for (const name of ['shop-stool', 'shed-key', 'shed-door', 'shed-kiln']) expect(new Set([1, 2, 3, 4, 5].map((step) => { const t = S.placeAt(step, 1.6).room().things.find((o) => o.name === name); return JSON.stringify([t.x, t.y, t.z]); })).size, name).toBe(1);
  });
  it('keeps what came out of the kiln on its lowest board, the newest last, and as many as there is room for', () => {
    for (const { room, rack, many, what } of sheds) { const out = room.things.filter((t) => t.piece); expect(out.map((t) => t.piece), what).toEqual(S.shown(MADE.slice(0, many), rack.tall)); expect(out.every((t) => t.y === rack.boards[0]), what).toBe(true); for (let i = 1; i < out.length; i++) expect(out[i].x).toBeGreaterThan(out[i - 1].x); expect(room.things.some((t) => t.name === 'class-whoops'), what).toBe(many <= (rack.tall ? 0 : 3)); }
    expect(S.shown(MADE).at(-1)).toBe(MADE.at(-1)); expect(S.shown(MADE).length).toBe(6); expect(S.shown()).toEqual([]); expect(S.shown([{ who: 'nobody', fate: 'burst' }])).toEqual([]); for (const a of [1.6, 0.6]) { const list = S.sculptsAt(5, a, MADE).map((s) => JSON.stringify(s)); for (const p of S.shown(MADE, a < 1)) expect(list).toContain(JSON.stringify(S.specOfPiece(p))); }
  });
  it('shows them as the kiln left them: whole and glazed, standing but split, or a face among shards, on the board and next to each other', async () => {
    const { pieceOf } = await import('../src/view/pieces.js'), { isWet } = await import('../src/view/sculpture/glaze.js');
    for (const p of [MADE[0], MADE[1], MADE[3]]) { const model = build(S.specOfPiece(p)), had = new Set(); model.traverse((o) => { if (o.isMesh) had.add(o.geometry); }); const o = pieceOf(model, p, 1, 5), b = new THREE.Box3().setFromObject(o, true), wet = []; o.traverse((m) => { if (m.isMesh) wet.push(isWet(m.material)); });
      expect(Math.abs(b.min.y), p.fate).toBeLessThan(0.03); expect((b.max.x - b.min.x) * 1.25, p.fate).toBeLessThan(1.72); expect((b.max.z - b.min.z) * 1.25, p.fate).toBeLessThan(2.5); if (p.fate === 'burst') expect(b.max.y).toBeLessThan(0.75); else expect(b.max.y).toBeCloseTo(1, 0); expect(wet.every((w) => w === (p.fate === 'glazed')), p.fate).toBe(true);
      expect(o.userData.made.some((g) => had.has(g)), p.fate).toBe(false); expect(o.userData.made.length > 0, p.fate).toBe(p.fate !== 'glazed'); }
  }, 60000);
  it('goes on to the class, just as it was, and is the class for whoever says nothing else', () => { for (const a of [1.6, 0.6]) for (const step of [6, 7, undefined, NaN]) { const p = S.placeAt(step, a); expect([p.step, p.rack, p.kiln, p.light]).toEqual([6, C.rackFor(a), C.KILN, null]); expect(p.room()).toEqual(C.classOf(C.rackFor(a))); expect(S.sculptsAt(step, a)).toEqual(C.onRack(C.rackFor(a))); } expect(title(1.6).view(null)).toEqual(title(1.6, 6).view(null)); });
  it('asks where one is each time the title comes up, and puts up that place', () => {
    const at = [], t = Object.assign(title(1.6), { on: false, home: 6, root: {}, furnish() { at.push(this.where().step); this.now = this.where(); }, veil() {} }); Object.defineProperty(t, 'whole', { value: true }); t.stage.lens = { set() {} };
    for (const n of [1, 1, 5, null, 6]) { t.venue = () => n; t.open(); t.open(); t.on = false; } expect(at).toEqual([1, 1, 5, 5, 6]);      // null: not known, so it stays as it was
  });
  it('clears away what it was before, once there is something new to see', () => {
    const at = [], t = Object.assign(title(1.6), { on: false, home: 1, root: {}, venue: () => 1, veil() {}, furnish() { const { like } = this; this.now = this.where(); if (!this.kept.has(like)) this.kept.set(like, { like, set: { clear() { at.push(like); } }, g: { removeFromParent() {} } }); } }); Object.defineProperty(t, 'whole', { value: true }); t.stage.lens = { set() {} };
    const come = (list) => { t.pieces = () => list; t.open(); t.on = false; return t.kept.size; }; expect(come([])).toBe(1); expect(come([])).toBe(1); expect(at.length).toBe(0); expect(come(MADE.slice(0, 1))).toBe(1); expect(at.length).toBe(1); t.venue = () => 2; expect(come(MADE.slice(0, 1))).toBe(1); expect(at.length).toBe(2);
  });
  it('is a title that still does all it has to: nothing it is given hides what it can do by itself', () => {
    const stage = { onPose: [], camera: { aspect: 1.6 }, scene: new THREE.Scene(), renderer: {}, set: {} }, t = new TitleSet(stage), own = Object.keys(t).filter((k) => k in TitleSet.prototype); expect(own).toEqual([]); expect([t.venue(), t.pieces(), t.home]).toEqual([null, [], 6]);      // until the saved games are read
   
    let waited = 0; Object.assign(t, { veiled: true, wait() { waited++; } }); t.step(0.1); expect(waited).toBe(1);      // the stage says so for each picture, and the lump of clay goes on until all is there
  });
  it('has the box with the settings on the front of its own kiln', () => { for (const [home, kiln] of [[1, S.DRUM], [6, C.KILN]]) { const f = Object.assign(Object.create(KilnFace.prototype), { set: { now: S.placeAt(home, 1.6) }, root: new THREE.Group(), w: 10, h: 12 }); f.stand(); const { x, y, z, w, h } = f.frame; expect([x, f.root.position.z]).toEqual([kiln.x, z]); expect(f.root.position.x + w / 2).toBeCloseTo(x); expect(f.root.position.y - h / 2).toBeCloseTo(y); expect(y - h / 2).toBeGreaterThan(0.3); } });
});
