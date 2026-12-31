// The end of a game must never leave the player looking at a screen where nothing happens: the sculpture is made whatever is on the shelf already, and if it can't be, they are told.
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KINDS } from '../src/game/atlas.js';
import { COLS } from '../src/protocol.js';
import { GAMES, dungeon } from './dungeon.js';

// Every model is there already, as those are that were on the screen a moment ago.
let there = null; vi.mock('../src/models/shelf.js', async (real) => { const was = await real(); return { ...was, get: (spec, ready) => there || was.get(spec, ready) }; });
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ??= class { postMessage() {} terminate() {} };
const { View } = await import('../src/view/sculpture/view.js'), { Ending } = await import('../src/view/ending.js');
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
    Object.assign(e, { playing: true, isReady: false, waited: 0, heard: new Set(), sound: () => {}, show: () => {}, fate: () => {}, guest: o(), carry: o(), carry2: o(), door: o(), shop: o(), lamp: {}, glow: {} }); e.enter('kiln');
    const seen = [], step = () => { e.go_(1 / 12); e.draw(); seen.push(`${e.lamp.intensity.toFixed(3)} ${e.shop.position.y.toFixed(4)}`); }; for (let i = 0; i < 60; i++) step(); const at = e.t; seen.length = 0; for (let i = 0; i < 60; i++) step(); expect(e.t).toBe(at);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]); expect(new Set(seen).size).toBeGreaterThan(20); ready = true; for (let i = 0; i < 5; i++) step(); expect(e.t).toBeGreaterThan(at);
  });
});
