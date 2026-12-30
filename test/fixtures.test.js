import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { unsculpted } from '../src/models/form/figure.js';
import { FITTED } from '../src/models/form/fixture.js';
import { HOLED, LOOKS, PIT, WELL, edgeOf } from '../src/models/form/way.js';
import { build, modelKey, terrain, terrainFor } from '../src/models/registry.js';
import { Terrain } from '../src/view/terrain.js';
import { THEME_NAMES, themeFor } from '../src/view/themes.js';

const form = (name, more = '') => `${name}/8f82b0/d6b48c${more}`, spec = (sym, name, more) => ({ kind: 'terrain', sym, color: 0x4a72c4, ...(name && { form: form(name, more) }) });
// The pieces a model is put together from, before any clay is laid on them.
const pieces = (s) => { const list = []; unsculpted(() => terrainFor(s.sym).make(null, s)).traverse((o) => o.clay && list.push(o.clay)); return list; };
const near = (list) => (x, y, z) => { let d = 9; for (const { f, bounds: b } of list) if (x > b[0] - 0.03 && y > b[1] - 0.03 && z > b[2] - 0.03 && x < b[3] + 0.03 && y < b[4] + 0.03 && z < b[5] + 0.03) d = Math.min(d, f(x, y, z)); return d; };
const land = (f, x, z, from = 1.4) => { let y = from; while (y > -0.7 && f(x, y, z) > 0) y -= 0.004; return y; };
const count = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count; }); return n; }, box = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const PLACES = LOOKS.filter((n) => n !== 'plain'), traps = terrain.filter((d) => /snares|traps/.test(d.file) && d.sym[0] !== 'symbol').map((d) => d.sym[0]);

describe('what stands in a room', () => {
  it('is built in another way in every part of the dungeon', () => {
    for (const n of THEME_NAMES) expect(FITTED, n).toContain(themeFor(n, n).walls);
    // What is there and what is not, all through the square, in plain grey.
    for (const sym of ['S_altar', 'S_throne', 'S_grave']) { const shape = (name) => { const f = near(pieces(spec(sym, name))); let s = ''; for (let y = 0.05; y < 1.25; y += 0.03) for (let x = -0.44; x < 0.45; x += 0.04) for (let z = -0.3; z < 0.35; z += 0.1) s += f(x, y, z) < 0 ? '#' : '.'; return s; }, all = PLACES.map(shape); expect(new Set(all).size, sym).toBe(all.length); }
  });
  it('is as high as whoever stands on it is held', () => {
    const on = (sym) => Terrain.prototype.height.call({ known: new Map([[5 * 80 + 5, { terrain: { sym } }]]) }, 5, 5);
    for (const name of LOOKS) { const at = (sym, x, z, from) => land(near(pieces(spec(sym, name))), x, z, from); expect(Math.abs(at('S_altar', 0, 0) - on('S_altar')), name).toBeLessThan(0.04); expect(Math.abs(at('S_throne', 0, 0.05, 0.6) - on('S_throne')), name).toBeLessThan(0.04); }
    const sink = land(near(pieces(spec('S_sink'))), 0.24, 0, 0.6); expect(Math.abs(sink - on('S_sink'))).toBeLessThan(0.06); expect(Math.abs(land(near(pieces(spec('S_hodbridge'))), 0.1, 0) - on('S_hodbridge'))).toBeLessThan(0.03);
  });
  it('keeps the colours it is known by, and an altar those of whose it is', () => {
    const near = (a, b) => [16, 8, 0].every((k) => Math.abs(((a >> k) & 255) - ((b >> k) & 255)) < 40), has = (s, c) => pieces(s).some((p) => near(p.color, c));
    for (const name of LOOKS) { expect(has(spec('S_throne', name), 0xf0c04a), name).toBe(true); expect(has(spec('S_throne', name), 0xc0405a), name).toBe(true); expect(has(spec('S_tree', name), 0x5c9c4c), name).toBe(true); for (const color of [0xf6f6f6, 0x8a8a94, 0x2a2430]) expect(has({ ...spec('S_altar', name), color }, color), name).toBe(true); }
    expect(modelKey(spec('S_altar', 'loaf'))).not.toBe(modelKey({ ...spec('S_altar', 'loaf'), color: 1 }));
  });
  it('has iron bars that go the way of their wall, from one side to the other, and that one can look through', () => {
    const f = near(pieces(spec('S_bars', 'loaf'))); for (const x of [-0.5, 0.5]) expect(f(x, 0.2, 0)).toBeLessThan(0.01); expect(f(0.125, 0.45, 0)).toBeGreaterThan(0.02); expect(f(0, 0.45, 0)).toBeLessThan(0);
    const size = (more) => box(build(spec('S_bars', 'loaf', more))).getSize(new THREE.Vector3()), h = size('/h'), v = size('/v'), tall = size('/hi'); expect(h.x).toBeGreaterThan(1); expect(h.z).toBeLessThan(0.4); expect(v.z).toBeGreaterThan(1); expect(v.x).toBeLessThan(0.4); expect(tall.y).toBeGreaterThan(h.y + 0.4);
    const at = (cells) => Terrain.prototype.across.call({ cell: (x, y) => (cells[`${x},${y}`] ? { terrain: { sym: cells[`${x},${y}`] } } : null) }, 5, 5); expect(at({ '5,4': 'S_bars', '5,6': 'S_vwall' })).toBe('v'); expect(at({ '4,5': 'S_bars' })).toBe('h'); expect(at({ '4,5': 'S_room' })).toBe('');
  });
  it('tells a drawbridge that is down from one that is up', () => {
    for (const [sym, up] of [['S_vodbridge', false], ['S_hodbridge', false], ['S_vcdbridge', true], ['S_hcdbridge', true]]) { const b = box(build(spec(sym))); if (up) expect(b.max.y, sym).toBeGreaterThan(0.9); else expect(b.max.y, sym).toBeLessThan(0.15); }
    const wide = (sym) => { const s = box(build(spec(sym))).getSize(new THREE.Vector3()); return s.x > s.z; }; expect(wide('S_hcdbridge')).toBe(true); expect(wide('S_vcdbridge')).toBe(false);
  });
});

describe('traps', () => {
  it('look the same in every part of the dungeon, but for the stones a hole was broken out of', () => {
    for (const sym of traps) { const look = (name) => pieces(spec(sym, name)).map((p) => p.color), a = form('loaf'), b = 'rib/a04030/503038'; expect(look('rib'), sym).toEqual(look('loaf')); if (sym !== 'S_hole') expect(pieces({ ...spec(sym), form: b }).map((p) => p.color), sym).toEqual(pieces({ ...spec(sym), form: a }).map((p) => p.color)); }
  });
  it('are each told from all the others', () => {
    expect(traps.length).toBeGreaterThan(25); const seen = new Map(); for (const sym of traps) { const list = pieces(spec(sym, 'loaf')), f = near(list); let s = [...new Set(list.map((p) => p.color))].sort().join(); for (let x = -0.4; x < 0.41; x += 0.1) for (let z = -0.4; z < 0.41; z += 0.1) s += `|${Math.round(land(f, x, z, 0.9) * 20)}`; expect(seen.get(s), sym).toBeUndefined(); seen.set(s, sym); }
  });
  it('that are a way down go through a hole in the floor, and one can stand in a pit', () => {
    for (const [sym, deep] of [['S_pit', PIT], ['S_spiked_pit', PIT], ['S_hole', WELL], ['S_trap_door', WELL]]) {
      const def = terrainFor(sym), e = edgeOf(def.hole), b = box(build(spec(sym, 'loaf'))); expect(HOLED, sym).toContain(def.hole); expect(b.min.y, sym).toBeLessThan(deep + 0.1); expect(b.min.y, sym).toBeGreaterThan(WELL);
      // Its hole is all inside the square, and there is clay right round the edge for the floor to meet.
      const f = near(pieces(spec(sym, 'loaf'))); for (let a = 0; a < 6.28; a += 0.2) { let r = 0.2; while (e(Math.cos(a) * r, Math.sin(a) * r) < 0) r += 0.005; expect(Math.max(Math.abs(Math.cos(a) * r), Math.abs(Math.sin(a) * r)), sym).toBeLessThan(0.46); expect(land(f, Math.cos(a) * (r + 0.015), Math.sin(a) * (r + 0.015), 0.3), sym).toBeGreaterThan(-0.06); }
    }
    expect(Math.abs(land(near(pieces(spec('S_pit', 'loaf'))), 0, 0) - PIT)).toBeLessThan(0.03); expect(land(near(pieces(spec('S_hole', 'loaf'))), 0, 0)).toBeLessThan(-0.45);
  });
  it('hold what lies in a pit at its bottom, and nearer to the middle when it makes room', () => {
    const at = (sym) => { const t = Object.create(Terrain.prototype); t.known = new Map([[5 * 80 + 5, { terrain: { sym } }]]); return t; }, item = { kind: 'object', name: 'dagger' };
    for (const sym of ['S_pit', 'S_spiked_pit']) { const t = at(sym), to = t.aside(5, 5, item); expect(t.bed(5, 5)).toBe(PIT); expect(t.height(5, 5)).toBe(PIT); expect(Math.hypot(to.x, to.z)).toBeLessThan(0.2); } expect(at('S_room').bed(5, 5)).toBe(0); expect(at('S_dnstair').bed(5, 5)).toBe(0); expect(at('S_altar').bed(5, 5)).toBe(0.5);
  });
});

it('every one of them stays on its square, is not too much to draw, and is whole where there is no floor to go down into', () => {
  const all = [...traps, 'S_fountain', 'S_altar', 'S_throne', 'S_grave', 'S_tree', 'S_sink', 'S_bars', 'S_vodbridge', 'S_hodbridge', 'S_vcdbridge', 'S_hcdbridge'];
  for (const sym of all) for (const name of [null, 'loaf', ...(traps.includes(sym) ? [] : ['rib', 'flute'])]) { const o = build(spec(sym, name)), b = box(o); expect(Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z), sym).toBeLessThan(0.56); expect(b.max.y, sym).toBeLessThan(1.3); expect(count(o), sym).toBeLessThan(20000); if (!name) expect(b.min.y, sym).toBeGreaterThan(-0.06); }
}, 60000);
