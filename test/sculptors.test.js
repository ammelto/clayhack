// Every hero has a sculptor of their own, who is nobody else, and whose hands are all there is to be seen of them.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { ROLES } from '../src/game/roles.js';
import { FORE, SCULPTORS, UPPER } from '../src/models/props/hands.js';
import { build, modelKey } from '../src/models/registry.js';
import { HANDS } from '../src/view/journey.js';
import { ROUND } from '../src/view/person.js';
import { handOf, hired } from '../src/view/sculptor.js';
import { TitleSet } from '../src/view/title.js';

const ALL = ['hold', 'pinch', 'set', 'smooth', 'fork', 'brush', 'rib', 'wire'].map((n) => `hand-${n}`), THICK = 0.52;      // THICK: how thick view/arms.js takes an arm to be, when it keeps them off the hero
const meshes = (o) => { const out = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };
const colours = (o) => { const n = new Map(); for (const m of meshes(o)) { const c = m.geometry.attributes.color; if (c) for (let i = 0; i < c.count; i++) { const k = [c.getX(i), c.getY(i), c.getZ(i)].map((v) => Math.round(v * 5)).join(); n.set(k, (n.get(k) || 0) + 1); } else { const k = m.material.color.getHexString(); n.set(k, (n.get(k) || 0) + 1); } } return [...n.keys()].sort().join(' '); };
afterEach(() => hired(() => null));

describe('the sculptors', () => {
  it('are one for each hero, and no more', () => { expect(Object.keys(SCULPTORS).sort()).toEqual(ROLES.map((r) => r.model).sort()); });
  it('all look different', () => { const looks = ROLES.map((r) => colours(build(handOf('hand-smooth', r.model)))); expect(new Set(looks).size).toBe(ROLES.length); expect(looks).not.toContain(colours(build(handOf('hand-smooth')))); });
  it('like to work with something that there is', () => { for (const s of Object.values(SCULPTORS)) expect(ALL).toContain(`hand-${s.tool}`); });
  for (const { model } of ROLES) it(`${model}: has every hand, and no arm that is thicker than is allowed for`, () => {
    for (const name of ALL) {
      const o = build(handOf(name, model)), p = new THREE.Vector3(), rings = new Map(); expect(meshes(o).length, name).toBeGreaterThan(1); if (!/pinch|smooth|fork|brush|rib|wire/.test(name)) continue;
      // The arm goes up from the hand: at each height it is as wide as that.
      for (const m of meshes(o)) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (p.y < 2.6 || p.y > 24) continue; const k = Math.floor(p.y / 0.4), r = rings.get(k) || [1e9, -1e9]; r[0] = Math.min(r[0], p.x - p.y * 0.17); r[1] = Math.max(r[1], p.x - p.y * 0.17); rings.set(k, r); } }
      for (const [k, [a, b]] of rings) expect((b - a) / 2, `${name} at ${(k * 0.4).toFixed(1)}`).toBeLessThan(THICK + 0.1);
    }
  }, 60000);
  it('have arms in two pieces, as long as they are said to be, no thicker than is allowed for, and alike where they meet', () => {
    for (const { model } of ROLES) { const size = (name) => { const b = new THREE.Box3().setFromObject(build(handOf(name, model))); return b; }, fore = size('arm-fore'), upper = size('arm-upper'); expect(meshes(build(handOf('hand-carry', model))).length, model).toBeGreaterThan(1);
      for (const [b, long] of [[fore, FORE], [upper, UPPER]]) { expect(b.max.y, model).toBeGreaterThan(long); expect(b.max.y, model).toBeLessThan(long + ROUND + 0.1); } expect(upper.max.x, model).toBeLessThan(ROUND + 0.08); expect(upper.max.x, model).toBeGreaterThan(0.25); }
  }, 60000);
  it('are told apart by the shelf, which keeps one of each', () => { const keys = ROLES.flatMap((r) => ALL.map((n) => modelKey(handOf(n, r.model)))); expect(new Set(keys).size).toBe(ROLES.length * ALL.length); });
});

describe('the one whose game it is', () => {
  it('is whoever made that hero, and nobody we know when that is not known', () => {
    let role = 'wizard'; hired(() => role); expect(handOf(HANDS[0])).toEqual({ kind: 'prop', name: HANDS[0], by: 'wizard' }); role = 'tourist'; expect(handOf(HANDS[0]).by).toBe('tourist'); role = null; expect(handOf(HANDS[0])).toEqual({ kind: 'prop', name: HANDS[0] }); expect(build(handOf(HANDS[0]))).toBeTruthy();
  });
  it('is the one who reaches for that hero on the rack', () => {
    const asked = [], t = Object.assign(Object.create(TitleSet.prototype), { hands: new Map(), root: new THREE.Group(), trip: null, since: null, put: (s) => asked.push(s), heroes: ROLES.map(() => ({ x: 0, y: 1, z: 0, size: 1, o: new THREE.Group() })) });
    for (const [n, r] of ROLES.entries()) { t.seat = n; t.since = 0; t.reach(5, false); expect([...t.hands].filter(([, g]) => g.visible).map(([who]) => who)).toEqual([r.model]); expect(asked.at(-1)).toEqual({ kind: 'prop', name: `hand-${SCULPTORS[r.model].tool}`, by: r.model }); }
    t.reach(5, true); expect([...t.hands.values()].some((g) => g.visible)).toBe(false);
  });
});
