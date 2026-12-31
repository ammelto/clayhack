// The map's camera, which never shows where the two students at the table would have to sit, nor on the way to the Slab Rack and back (view/cross.js). test/browser-seats.js does the same with the whole page.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { KINDS } from '../src/game/atlas.js';
import { COLS, ROWS } from '../src/protocol.js';
import { PAST, SEATS, hidden } from '../src/view/cross.js';
import { deskAt } from '../src/view/shop.js';
import { SIZE } from '../src/view/tablet.js';

let TowerView; beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ TowerView } = await import('../src/view/tower.js')); });
// How each kind of window has the map in it: how big it is, where the middle of the picture goes at the slab and at the rack, and how much of it the card covers.
const WINDOWS = { wide: [1280, 800, [640, 290], [465, 400], 0], square: [1024, 768, [512, 280], [337, 384], 0], small: [382, 580, [191, 185], [191, 174], 200], long: [1900, 700, [950, 250], [775, 350], 0] };
const squares = new Uint8Array(COLS * ROWS); for (let y = 4; y < 15; y++) for (let x = 8; x < 30; x++) squares[y * COLS + x] = KINDS.indexOf(x === 8 || x === 29 || y === 4 || y === 14 ? 'wall' : 'floor');
const atlas = { seed: 7, get: () => ({ style: 'main', name: 'Dlvl:2', squares, items: new Uint8Array(COLS * ROWS) }) }, MAIN = 'The Dungeons of Doom';
const plan = (deep, here) => ({ joins: [], floors: Array.from({ length: deep }, (_, i) => ({ level: i + 1, index: 1, dungeon: MAIN, n: i + 1, title: `Level ${i + 1}`, note: '', lines: [], here: i + 1 === here, blank: false, old: false, col: 0, row: i + 1 })) });
// What there is for a picture, without one.
const PICTURE = () => ({ camera: new THREE.PerspectiveCamera(14, 1, 1, 400), set: { key: new THREE.DirectionalLight(), rim: new THREE.DirectionalLight() }, sun: new THREE.Vector3(-3, 4.5, 8.3), back: new THREE.Vector3(3, 4, -5), fog: new THREE.Fog(0, 1, 2) });
// The map with nothing drawn, in such a window, over the slab. at: where along it the hero is.
function map(kind, { deep = 5, here = deep } = {}) {
  const [w, h, slab, rack, covered] = WINDOWS[kind], v = new TowerView({ picture: false }); Object.assign(v, { map: true, ...PICTURE(), wake() {}, w, h, cx: slab[0], cy: slab[1], covered, renderer: { render() {} }, students: { soft: 0, tick: () => false, place() {}, reset() {} }, stock: () => false, table: { visible: true } });
  v.build(plan(deep, here), atlas, here - 1, { quick: true }); v.study(true, true); v.span = 0; let was = null; const seen = { shown: 0, jump: 0, zoom: 1 };
  const go = (secs, each = () => {}) => { for (let i = 0; i < secs * 30; i++) { each(i); v.time += 1 / 30; v.dirty = true; v.tick(1 / 30); v.look(); if (shown(v)) seen.shown++; const { at, one } = v.seen(); if (was) { seen.jump = Math.max(seen.jump, was.at.distanceTo(at) / (one * Math.min(w, h))); seen.zoom = Math.max(seen.zoom, one / was.one, was.one / one); } was = { at: at.clone(), one }; } };
  const to = (on) => { v.keep(); [v.cx, v.cy] = on ? slab : rack; v.covered = on ? covered : 0; v.study(on); v.zoom(on ? v.slabSpan : v.whole()); }; go(0.2); return { v, go, to, seen };
}
// Whether anything of where they would be is in the window, as the camera itself has it.
function shown(v) {
  if (!v.table.visible) return false; const p = new THREE.Vector3(), low = 1 - (2 * (v.h - v.covered)) / v.h, { x, y, z } = v.work, toward = v.camera.getWorldDirection(new THREE.Vector3());
  for (const [X, Y, Z] of SEATS) for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) for (let k = 0; k <= 4; k++) { p.set(x + X[0] + ((X[1] - X[0]) * i) / 4, y + Y[0] + ((Y[1] - Y[0]) * j) / 2, z + Z[0] + ((Z[1] - Z[0]) * k) / 4); if (p.clone().sub(v.camera.position).dot(toward) < 0.1) continue; p.project(v.camera); if (Math.abs(p.x) < 1 && p.y < 1 && p.y > low) return true; }
  return false;
}
const inside = (v, x, y, z) => { const p = new THREE.Vector3(x, y, z).project(v.camera); return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1; };

describe('the camera of the map', () => {
  it('has all of the slab in the picture, and neither of the places at its ends, in any window', () => {
    for (const kind of Object.keys(WINDOWS)) { const { v, go, seen } = map(kind); go(0.5); expect(seen.shown, kind).toBe(0); for (const x of [SIZE.x0, SIZE.x1]) for (const z of [SIZE.z0, SIZE.z1]) expect(inside(v, v.work.x + x, v.work.y + SIZE.y1, v.work.z + z), kind).toBe(true); }
  });
  it('never shows where they sit, however the slab is turned, moved and zoomed', () => {
    for (const kind of Object.keys(WINDOWS)) {
      const { v, go, seen } = map(kind); go(4, (i) => i % 2 || v.spin(0.11)); go(1.5, () => v.spin(0.02, -0.03)); go(1, () => v.spin(-0.08)); v.study(true, true); v.zoom(4);
      for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, -1]]) { go(0.7, () => v.pan(x * 60, y * 60)); go(0.5, () => v.spin(0.05)); } go(1, () => v.zoom(Infinity)); expect(seen.shown, kind).toBe(0);
    }
  });
  it('goes to the rack and back without ever showing it, and nothing jumps, not even for whoever turns back half way', () => {
    for (const kind of Object.keys(WINDOWS)) for (const deep of [1, 5, 14]) {
      const { v, go, to, seen } = map(kind, { deep }); to(false); go(1.4); expect(v.way).toBe(1); to(true); go(1.4); expect(v.way).toBe(0); to(false); go(0.5); to(true); go(1.4); to(false); go(0.9); to(true); go(1.4);
      expect(seen.shown, `${kind} ${deep}`).toBe(0); expect(seen.zoom, `${kind} ${deep}`).toBeLessThan(1.3); expect(seen.jump, `${kind} ${deep}`).toBeLessThan(0.45);
    }
  });
  it('has the table below the picture before it is taken away', () => {
    for (const kind of Object.keys(WINDOWS)) for (const deep of [1, 5, 14]) { const { v, to } = map(kind, { deep }); to(false); v.way = PAST - 1e-6; v.look(); expect(v.table.visible).toBe(true); const [x0, x1, back, front] = deskAt(v.work); for (const x of [x0, 0, x1]) for (const z of [back, back + 1, front]) { const p = new THREE.Vector3(x, v.rack.desk, z); if (p.clone().sub(v.camera.position).dot(v.camera.getWorldDirection(new THREE.Vector3())) > 0) expect(inside(v, x, v.rack.desk, z), `${kind} ${deep}`).toBe(false); } v.way = PAST; v.look(); expect(v.table.visible).toBe(false); expect(v.heroAt()).toBeNull(); }
  });
  it('is at the rack at once for whoever opens the map there, with no table', () => { const { v } = map('wide'); v.build(plan(5, 5), atlas, 2, { quick: true }); v.study(false, true); v.look(); expect([v.way, v.past, v.table.visible]).toEqual([1, true, false]); });
  it('leaves the stairs as they are: there the table is always to be seen', () => { const v = new TowerView({ picture: false }); expect(v.map).toBe(false); v.way = 1; expect(v.past).toBe(false); });
  it('knows a place that is in the picture', () => { const p = { yaw: 0, tilt: 1.22, lens: 14, shift: [640, 400] }; expect(hidden({ ...p, one: 0.004 }, [0, 0], 1280, 800)).toBe(true); expect(hidden({ ...p, one: 0.012 }, [0, 0], 1280, 800)).toBe(false); expect(hidden({ ...p, one: 0.004 }, [5, 0], 1280, 800)).toBe(false); });
});
