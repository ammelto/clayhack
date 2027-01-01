// The end of a game must never leave the player looking at a screen where nothing happens: the sculpture is made whatever is on the shelf already, and if it can't be, they are told.
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KINDS } from '../src/game/atlas.js';
import { JOINT, TAIL } from '../src/models/props/carry.js';
import { CROOK, HOLDS, HOOK_END, ROD } from '../src/models/props/hook.js';
import { COLS } from '../src/protocol.js';
import { KILN } from '../src/models/props/mini.js';
import { place } from '../src/view/rigs.js';
import { HERO, MINI } from '../src/view/size.js';
import { BENCH } from '../src/view/specs.js';
import { OUT, tiltAt, closeAt } from '../src/view/zoom.js';
import { GAMES, dungeon } from './dungeon.js';

// There is no page to write a card on.
vi.mock('../src/view/plaque.js', async (real) => ({ ...(await real()), plaque: () => new THREE.Mesh() }));
// Every model is there already, as those are that were on the screen a moment ago.
let there = null; vi.mock('../src/models/shelf.js', async (real) => { const was = await real(); return { ...was, get: (spec, ready) => there || was.get(spec, ready) }; });
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ??= class { postMessage() {} terminate() {} };
const { View } = await import('../src/view/sculpture/view.js'), { Ending, grasp } = await import('../src/view/ending.js'), { lowest } = await import('../src/view/stage.js');
const stage = () => ({ dirty: false, onPose: [], lent: [], lend(g) { this.lent.push(g); }, renderer: { domElement: { clientWidth: 900, clientHeight: 600 } } });
afterEach(() => { there = null; vi.restoreAllMocks(); });

describe('the end of a game', () => {
  it('can show those that were slain, though their models are there before its lamps are', () => {
    there = new THREE.Group(); there.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); const g = dungeon(GAMES.middle), [[at, { squares }]] = [...g.atlas.levels], i = squares.indexOf(KINDS.indexOf('floor')), st = stage(), v = new View(st); g.atlas.deeds.levels.set(at, { glaze: new Set(), scars: new Map(), firsts: [{ x: i % COLS, y: Math.floor(i / COLS), name: 'newt', letter: ':', color: 3 }], taken: [] }); v.open({ m: g.m, atlas: g.atlas }); const { slain } = v.trophy.cave;
    expect(slain.length).toBeGreaterThan(0); expect(slain.every((f) => f.mesh)).toBe(true); expect(v.trio.sun.shadow.needsUpdate).toBe(true); expect(st.lent.at(-1)).toBe(v); v.close(); expect(st.lent.at(-1)).toBeNull();
  });
  it('can be closed when it broke off half way, and opened again', () => {
    const st = stage(), v = new View(st), g = dungeon(GAMES.middle), game = { m: g.m, atlas: g.atlas }; expect(() => v.open({ ...game, get scores() { throw new Error('broken'); } })).toThrow('broken'); expect(() => v.open({ m: null, atlas: null })).toThrow(); expect(v.on).toBe(true); expect(() => v.close()).not.toThrow(); expect(v.on).toBe(false); v.open(game); expect(v.trophy).toBeTruthy(); v.close();
  });
  it('tells the player when it goes wrong, even if it can not be cleared away either', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); for (const bad of [false, true]) for (const later of [false, true]) {
      const e = new Ending(stage()), failed = vi.fn(), why = new Error('no clay'); Object.assign(e, { failed, begins: () => { if (!later) throw why; return { catch: (f) => f(why) }; }, close: () => { if (bad) throw new Error('nor a broom'); } }); e.start(false); expect(failed.mock.calls).toEqual([[why]]);
    }
  });
  it('keeps the fire going for as long as it has to wait for the sculpture', () => {
    const o = () => ({ visible: true, position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1) }), e = new Ending(stage()); let ready = false; Object.defineProperties(e, { whole_: { get: () => ready }, wide: { get: () => true } });
    Object.assign(e, { playing: true, isReady: false, waited: 0, heard: new Set(), sound: () => {}, show: () => {}, fate: () => {}, guest: o(), carry: { g: o() }, hook: o(), door: new THREE.Group(), shop: o(), oven: o(), lamp: {}, glow: {} }); e.enter('kiln');
    const seen = [], step = () => { e.go_(1 / 12); e.draw(); seen.push(`${e.lamp.intensity.toFixed(3)} ${e.oven.position.y.toFixed(4)}`); }; for (let i = 0; i < 75; i++) step(); const at = e.t; seen.length = 0; for (let i = 0; i < 60; i++) step(); expect(e.t).toBe(at);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]); expect(new Set(seen).size).toBeGreaterThan(20); ready = true; for (let i = 0; i < 5; i++) step(); expect(e.t).toBeGreaterThan(at);
  });
});

// ---- what holds the hero ----
const SHAPES = { wide: [1440, 900], 'very wide': [2560, 1080], square: [1000, 1000], phone: [390, 844], 'phone on its side': [844, 390], folded: [382, 580] }, V = (...p) => new THREE.Vector3(...p);
const line = (pts) => pts.slice(1).flatMap((b, i) => Array.from({ length: 24 }, (_, k) => V(...pts[i]).lerp(V(...b), k / 24))).concat(V(...pts.at(-1))), LEGS = [line([[0, 0, 0], [0, 0.36, 0.07], [0, 0.6, 0.32], [0, 0.84, 1.05], [0, 1.28, 3], JOINT, TAIL]), line([...CROOK, HOOK_END])];
// Whoever is looking, and whether a point is in the picture.
const sees = (camera) => { camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const q = V(); return (p) => { q.copy(p).applyMatrix4(camera.matrixWorldInverse); if (q.z > -camera.near) return false; q.applyMatrix4(camera.projectionMatrix); return Math.abs(q.x) < 1 && Math.abs(q.y) < 1; }; };
const body = (w = 0.5, h = 1, d = 0.4, x = 0, y = 0, z = 0) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()); m.position.set(x, y + h / 2, z); g.add(m); return g; };
const tall_ = (e) => e.trophy.plan.big / e.k;      // how high the hero is, in the sizes of the workshop
// What is wrong with a tool at this moment: its far end is in the picture, or it is not there though some of it would be.
class Watch {
  constructor() { this.bad = new Set(); this.was = new Map(); }
  tool(name, g, pts, camera, when) { const inside = sees(camera); g.updateWorldMatrix(true, false); const all = pts.map((p) => p.clone().applyMatrix4(g.matrixWorld)), now = { on: g.visible, part: all.some(inside) }, was = this.was.get(name); if (g.visible && inside(all.at(-1))) this.bad.add(`the end of the ${name} is seen ${when}`); if (was && was.on !== now.on && (now.on ? was : now).part) this.bad.add(`the ${name} ${now.on ? 'comes' : 'goes'} in the picture ${when}`); this.was.set(name, now); }
}
// Plays the kiln and the sculpture as they are played, with boxes for models, and looks at every moment of it.
function acted(wide, high, { game = 'middle', fate = 'cracked', share = 0, each = () => {} } = {}) {
  there = body(); const g = dungeon(GAMES[game]), e = new Ending({ ...stage(), renderer: { domElement: { clientWidth: wide, clientHeight: high } } }), m = { ...g.m, text: ['Goodbye Clay the Demigod...', '', 'You died in The Dungeons of Doom on dungeon level 4 with 9 points,', 'You were level 9 with a maximum of 9 hit points when you died.'] };
  Object.assign(e, { game: { m, atlas: g.atlas }, me: body(), run: {}, heard: new Set(), sound: () => {}, clear: () => {}, done: () => {}, failed: (err) => { throw err; }, models: Object.fromEntries(['kiln', 'board', 'cones', 'bent', 'door', 'hook', 'tweezer'].map((k) => [k, body()])) }); Object.defineProperties(e, { built: { get: () => true }, whole_: { get: () => true } }); e.make(false); e.fateOf = fate; e.share = share; e.camera.aspect = wide / high; e.camera.updateProjectionMatrix();
  const { plan, room } = e.trophy, top = plan.F + plan.rings * 0.085, statue = body(0.5 * plan.big, plan.big, 0.4 * plan.big, plan.hx, top, plan.hz); e.plan = { ...plan, burst: fate === 'burst' }; if (fate === 'burst') { const f = body(0.3, 0.3, 0.3); f.name = 'face'; f.position.set(plan.hx - 0.3, plan.F, plan.hz + 0.3); statue.add(f); } statue.userData.box = new THREE.Box3().setFromObject(statue); e.things = room.things = new Map([['hero', statue]]); e.trophy.look = () => {}; e.finish = () => { e.playing = false; }; e.isReady = true;
  e.begins(false); const w = new Watch(); for (let i = 0; i < 48 * 30 && e.playing; i++) { e.step(1 / 48); if (!e.playing) break; if (i % 4 === 0) e.draw(); e.place(); e.scene.updateMatrixWorld(true); const when = `${e.phase} ${e.t.toFixed(2)}`, c = e.camera; if (e.phase === 'kiln') { w.tool('tweezers', e.carry.g, LEGS[0], c, when); w.tool('hook', e.hook, LEGS[1], c, when); } else if (e.phase === 'set') w.tool('tweezers there', e.setter.g, LEGS[0], c, when); each(e, statue, when); }
  const out = { bad: [...w.bad], e, statue, top }; e.playing = false; there = null; return out;
}

describe('what holds the hero', () => {
  afterEach(() => { there = null; });
  for (const [name, [w, h]] of Object.entries(SHAPES)) for (const game of ['short', 'middle', 'wide', 'whole']) it(`has its far end out of the picture, and comes from there: ${name}, after a ${game} game`, () => { expect(acted(w, h, { game }).bad).toEqual([]); }, 60000);
  it('sets down the face of whoever burst, where the shards lie already', () => {
    let first = null; const { bad, statue } = acted(1440, 900, { fate: 'burst', each: (e, s) => { if (e.phase === 'set') first ??= { on: s.visible, face: s.getObjectByName('face').visible }; } }); expect(bad).toEqual([]); expect(first).toEqual({ on: true, face: false }); expect(statue.getObjectByName('face').visible).toBe(true); expect(statue.position.toArray()).toEqual([0, 0, 0]);
  });
  it('never lets go of the hero before they stand, in the kiln or in the sculpture', () => {
    const bad = new Set(), box = new THREE.Box3(), tips = (t) => V().setFromMatrixPosition(t.g.matrixWorld); acted(1440, 900, { each: (e, s, when) => {
      if (e.phase === 'kiln' && (e.t < 3.5 || e.t > 8)) { box.setFromObject(e.guest); const stands = Math.abs(box.min.y - BENCH - KILN.SHELF.y * KILN.size) < 0.002, by = tips(e.carry); if (!stands && !(e.carry.g.visible && box.containsPoint(by))) bad.add(`hangs in the air ${when}`); }
      if (e.phase === 'set' && s.visible) { const stands = s.position.length() < 0.02; box.setFromObject(s); if (!stands && !(e.setter.g.visible && box.containsPoint(tips(e.setter)))) bad.add(`hangs in the air ${when}`); }
    } }); expect([...bad]).toEqual([]);
  });
  it('carries the hero into the mouth of the kiln and out again, and touches none of it', () => {
    // The bricks round the mouth, as in models/props/mini.js, for anything so thick.
    const { size: K, MOUTH: M, FRONT, w, h } = KILN, hits = (p, r) => { const [x, y, z] = [(p.x - 600) / K, (p.y - BENCH) / K, p.z / K], R = r / K; return z < FRONT + R && Math.abs(x) < w / 2 + R && y < h + 0.14 + R && !(Math.abs(x) < M.w / 2 - R && y > M.y + R && y < M.y + M.h - R); }, bad = new Set();
    acted(1440, 900, { each: (e, s, when) => { if (e.phase !== 'kiln' || !e.carry.g.visible) return; for (const leg of e.carry.legs) for (const p of LEGS[0]) { if (hits(p.clone().sub(V(...JOINT)).applyMatrix4(leg.matrixWorld), 0.02)) bad.add(`tweezers ${when}`); } const b = new THREE.Box3().setFromObject(e.guest); for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) if (hits(V(x, y, z), 0)) bad.add(`hero ${when}`); } }); expect([...bad]).toEqual([]);
  });
  it('has a hero in the kiln who is as small as on a slab, is seen from close by while anything happens to them, and a kiln that is seen whole while it is shut', () => {
    const size = new THREE.Box3(), seen = { set: [], shut: [], made: [] }; for (const [w, h] of Object.values(SHAPES)) acted(w, h, { each: (e) => { if (e.phase !== 'kiln') return; const high = 2 * e.at.far * Math.tan(THREE.MathUtils.degToRad(e.camera.fov / 2)), { t } = e; size.setFromObject(e.guest); if (t > 0.9 && t < 1.5) { const tall = e.trophy.plan.big / e.k; expect(tall).toBeCloseTo(HERO, 6); expect(size.max.y - size.min.y).toBeCloseTo(tall, 3); seen.set.push(tall / high); } if (t > 2.65 && t < 5.9) seen.shut.push(high); if (t > 7.2) seen.made.push(tall_(e) / high); } });
    for (const k of ['set', 'made']) { expect(seen[k].length).toBeGreaterThan(20); expect(Math.min(...seen[k])).toBeGreaterThan(0.11); } expect(seen.shut.length).toBeGreaterThan(20); expect(Math.min(...seen.shut)).toBeGreaterThan((KILN.h + 0.14) * KILN.size);
  }, 60000);
  it('is done with one pair of tweezers, which is as big next to the hero in the dungeon as in the kiln and on the sculpture', () => {
    const big = {}; acted(1440, 900, { each: (e) => { if (e.phase === 'kiln') big.kiln = e.carry.g.scale.x / tall_(e); else if (e.setter.g.visible) big.set = e.setter.g.scale.x / e.trophy.plan.big; } }); expect(big.set).toBeCloseTo(big.kiln, 5); expect(big.kiln / MINI).toBeGreaterThan(0.75); expect(big.kiln / MINI).toBeLessThan(1.25);
  });
  it('shows the hero in the kiln as large in the picture as they were in the dungeon just before', () => {
    for (const share of [0.14, 0.18]) { const at = []; acted(1440, 900, { share, each: (e) => { if (e.phase === 'kiln' && e.t < 1.4) at.push(tall_(e) / (2 * e.at.far * Math.tan(THREE.MathUtils.degToRad(e.camera.fov / 2)))); } }); expect(at.length).toBeGreaterThan(20); for (const s of at) expect(s).toBeCloseTo(share, 4); }
  });
  it('has the door hang in the hook whenever it moves', () => {
    const bad = new Set(), at = V(); let was = null, moved = 0; acted(1440, 900, { each: (e, s, when) => { if (e.phase !== 'kiln') return; const now = [...e.door.position.toArray(), e.door.rotation.x, e.door.rotation.y]; if (was && now.some((v, i) => Math.abs(v - was[i]) > 1e-6)) { moved++; at.set(...KILN.HANDLE).applyMatrix4(e.door.matrixWorld); const q = V().setFromMatrixPosition(e.hook.matrixWorld); if (!e.hook.visible || Math.hypot(q.x - at.x, q.z - at.z) > 1e-3 || Math.abs(q.y - at.y) > 0.05) bad.add(when); } was = now; } });
    expect(moved).toBeGreaterThan(8); expect([...bad]).toEqual([]); const low = Math.min(...CROOK.map((p) => p[1])); expect(-low - ROD).toBeGreaterThan(HOLDS);      // and the handle fits in it
  });
  // The camera of the game, wherever the player has left it.
  for (const [name, [w, h]] of Object.entries(SHAPES)) it(`comes into the dungeon from out of the picture, however one looks: ${name}`, () => {
    const bad = new Set(); for (const zoom of [0.33, 0.45, 0.6, 1, 1.6, OUT]) for (const angle of [0, 1, 2.5, -2]) for (const tip of [-0.3, 0, 0.3]) for (const limp of [false, true]) {
      const camera = new THREE.PerspectiveCamera(30, w / h, 0.5, 400), st = { ...stage(), camera, scene: new THREE.Scene(), angle, slope: Math.max(lowest(zoom), Math.min(1.42, tiltAt(zoom) + tip)), close: closeAt(zoom), zoom, wide: w < h ? 1.31 : 1.05, at: V(40, 0, 10), room: 0, time: 0 }; st.scene.fog = {}; st.renderer.domElement.clientWidth = w; camera.fov = 30 + 20 * st.close ** 2 * (3 - 2 * st.close);
      const e = new Ending(st); Object.assign(e, { me: body(), limp, spotAt: { x: 40, z: 10 }, stood: { turn: 0.7 }, heard: new Set(), sound: () => {}, start() {} }); e.out(); place(st); st.scene.updateMatrixWorld(true); const watch = new Watch(); watch.was.set('tweezers', { on: false, part: false }); for (let i = 0; i < 48 && e.taking; i++) { st.time = i / 12; e.take(); if (!e.taking) break; st.scene.updateMatrixWorld(true); watch.tool('tweezers', e.grip.g, LEGS[0], camera, `at ${zoom} from ${angle} and ${tip}`); } for (const b of watch.bad) bad.add(b);
    } expect([...bad]).toEqual([]);
  });
  it('takes hold of a body where it is narrow, and not of what it has in its hands', () => {
    const o = body(0.8, 0.5, 0.5), head = body(0.3, 0.5, 0.3, 0, 0.5), sword = body(0.1, 2, 0.1, 0.9, 0.4); sword.name = 'weapon'; o.add(head, sword); const { at, wide } = grasp(o, 0); expect(wide).toBeCloseTo(0.3, 3); expect(at.x).toBeCloseTo(0, 3); expect(at.y).toBeGreaterThan(0.5); expect(at.y).toBeLessThan(1);
  });
});
