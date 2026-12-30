import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { figure, unsculpted } from '../src/models/form/figure.js';
import { DOWN, HOLED, LOOKS, UP, WELL, door, gap, holed, ladder, lookOf, stairs } from '../src/models/form/way.js';
import { TOP, floorOf } from '../src/models/form/floor.js';
import { build, terrainFor } from '../src/models/registry.js';
import { cutOf } from '../src/view/dig.js';
import { Terrain } from '../src/view/terrain.js';
import { THEME_NAMES, themeFor } from '../src/view/themes.js';

const of = (name) => lookOf(`${name}/8f82b0/d6b48c`), pieces = (make) => unsculpted(() => figure(make)).children.map((o) => o.clay);
// How far a place is from the clay of all the pieces.
const near = (list) => (x, y, z) => { let d = 9; for (const { f, bounds: b } of list) if (x > b[0] - 0.03 && y > b[1] - 0.03 && z > b[2] - 0.03 && x < b[3] + 0.03 && y < b[4] + 0.03 && z < b[5] + 0.03) d = Math.min(d, f(x, y, z)); return d; };
const land = (f, x, z, from = 1.3) => { let y = from; while (y > -0.7 && f(x, y, z) > 0) y -= 0.004; return y; };
// Whether something as thick as a finger gets through from one side to the other, there.
const through = (f, x, y) => { for (let z = -0.55; z <= 0.55; z += 0.01) if (f(x, y, z) < 0) return false; return true; };
const box = (spec) => { const o = build(spec); o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

describe('doors', () => {
  it('are made in another way in every part of the dungeon', () => {
    for (const n of THEME_NAMES) expect(LOOKS, n).toContain(themeFor(n, n).walls);
    // Seen from the front, in plain grey: which places are clay.
    const outline = (name) => { const f = near(pieces((P) => door(P, of(name), { open: null }))); let s = ''; for (let y = 0.05; y < 1.35; y += 0.1) for (let x = -0.55; x < 0.56; x += 0.1) s += through(f, x, y) ? '.' : '#'; return s; }, all = LOOKS.filter((n) => n !== 'plain').map(outline);
    expect(new Set(all).size).toBe(all.length);
  });
  it('fill their frame when shut, and leave the way clear when they are open or gone', () => {
    for (const name of LOOKS) {
      const shut = near(pieces((P) => door(P, of(name)))), open = near(pieces((P) => door(P, of(name), { open: true }))), gone = near(pieces((P) => gap(P, of(name))));
      for (const y of [0.15, 0.4, 0.65]) for (const x of [-0.1, 0, 0.1, 0.18]) { expect(through(shut, x, y), `${name} shut`).toBe(false); expect(through(open, x, y), `${name} open`).toBe(true); expect(through(gone, x, y), `${name} gone`).toBe(true); }
      for (let x = -0.5; x <= 0.5; x += 0.1) expect(through(gone, x, 0.75), `${name}: nothing is left overhead`).toBe(true);
      for (const x of [-0.42, 0.42]) expect(through(gone, x, 0.2), `${name}: its posts are left`).toBe(false);
    }
  });
  it('show their wood from above only when they are shut, so that a side wall tells it too', () => {
    for (const name of LOOKS) { const top = (open) => { const list = pieces((P) => door(P, of(name), { open })), f = near(list), y = land(f, 0.15, 0); return list.find((p) => p.f(0.15, y, 0) < 0.01)?.color; }, frame = pieces((P) => door(P, of(name), { open: null })).map((p) => p.color); expect(frame, name).not.toContain(top(false)); expect(frame, name).toContain(top(true)); }
  });
  it('that are gone go the way the walls beside them do, once those have been seen, and nothing else tells', () => {
    const at = (cells) => (x, y) => { const sym = cells[`${x},${y}`]; return sym ? { terrain: { sym } } : null; }, way = (cells, tall = false) => Terrain.prototype.across.call({ cell: at(cells), tall }, 5, 5);
    expect(way({ '4,5': 'S_hwall' })).toBe('h'); expect(way({ '5,4': 'S_vwall', '5,6': 'S_vwall' })).toBe('v'); expect(way({ '6,5': 'S_hwall' }, true)).toBe('hi');
    expect(way({})).toBe(''); expect(way({ '4,5': 'S_stone', '5,4': 'S_stone' })).toBe(''); expect(way({ '4,5': 'S_room', '6,5': 'S_corr' })).toBe('');
  });
});

describe('stairs', () => {
  it('have a step where the hero stands on them', () => {
    for (const name of LOOKS) {
      const up = near(pieces((P) => stairs(P, of(name), { up: true }))); if (of(name).steps[0] % 2) for (const x of [-0.12, 0.12]) expect(Math.abs(land(up, x, 0) - UP), name).toBeLessThan(0.035);
      const down = near(pieces((P) => stairs(P, of(name), { up: false }))), y = land(down, 0, 0); expect(y, name).toBeLessThan(DOWN + 0.02); expect(y, name).toBeGreaterThan(DOWN - 0.12);
    }
  });
  it('climb away from whoever looks, or go down, and no step hides the next one', () => {
    for (const name of LOOKS) for (const up of [true, false]) {
      const f = near(pieces((P) => stairs(P, of(name), { up }))), n = of(name).steps[up ? 0 : 1], from = up ? 0.45 : 0.33, run = (up ? 0.9 : 0.58) / n, tops = Array.from({ length: n }, (_, i) => land(f, 0, from - run * (i + 0.5)));
      for (let i = 1; i < n; i++) { const by = tops[i] - tops[i - 1]; if (up) expect(by, `${name} up`).toBeGreaterThan(0.08); else { expect(by, `${name} down`).toBeLessThan(-0.03); expect(-by, `${name} down`).toBeLessThan(run * 0.75); } }
      if (!up) expect(land(f, 0, -0.33), `${name}: behind the last it is dark`).toBeLessThan(-0.4);
    }
  });
  it('that lead to another part of the dungeon are told from the others', () => { for (const name of LOOKS) for (const make of [stairs, ladder]) for (const up of [true, false]) { const n = (branch) => pieces((P) => make(P, of(name), { up, branch })).length; expect(n(true) - n(false), name).toBe(4); } });
  it('go down through a hole in the floor, and the slab under it is dug as deep', () => {
    const at = (sym) => (x, y) => (x === 5 && y === 5 ? { terrain: { sym } } : null);
    for (const sym of ['S_dnstair', 'S_brdnstair', 'S_dnladder', 'S_brdnladder']) { expect(HOLED, sym).toContain(terrainFor(sym).hole); expect(cutOf(5, 5, at(sym)).deep, sym).toBe(WELL); } for (const sym of ['S_upstair', 'S_upladder', 'S_room']) expect(cutOf(5, 5, at(sym)).deep, sym).toBeGreaterThan(-0.2);
    for (const hole of HOLED) { const f = holed(floorOf('slab', 0).f, hole); expect(f(0, TOP - 0.1, -0.2), hole).toBeGreaterThan(0); expect(f(0, TOP - 0.1, 0.42), hole).toBeLessThan(0); }
  });
  it('stand whole on whatever has no floor to go down into, like the small slabs of the tower', () => { for (const sym of ['S_upstair', 'S_dnstair', 'S_brdnstair', 'S_dnladder']) { const b = box({ kind: 'terrain', sym, color: 7 }); expect(b.min.y, sym).toBeGreaterThan(-0.03); expect(b.max.y, sym).toBeGreaterThan(0.12); } });
});

describe('doors and stairs', () => {
  it('keep to their square, and are light enough to be sculpted in play', () => {
    for (const name of LOOKS) for (const [sym, side] of [['S_hcdoor', ''], ['S_vodoor', ''], ['S_ndoor', '/v'], ['S_ndoor', ''], ['S_brupstair', ''], ['S_brdnstair', ''], ['S_upladder', ''], ['S_dnladder', '']]) {
      const spec = { kind: 'terrain', sym, form: `${name}/8f82b0/d6b48c${side}` }, o = build(spec), b = new THREE.Box3().setFromObject(o); let n = 0; o.traverse((m) => { if (m.isMesh) { n += m.geometry.attributes.position.count; for (const v of m.geometry.attributes.position.array) if (!Number.isFinite(v)) throw new Error(`${name} ${sym}`); } });
      expect(n, `${name} ${sym}`).toBeLessThan(20000); expect(n, `${name} ${sym}`).toBeGreaterThan(200); for (const v of [b.max.x, b.max.z, -b.min.x, -b.min.z]) expect(v, `${name} ${sym}`).toBeLessThan(0.64); expect(b.max.y, `${name} ${sym}`).toBeLessThan(1.4);
    }
  }, 60000);
});
