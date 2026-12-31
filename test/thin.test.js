// A model without the points nobody can see (src/models/form/thin.js): it is made of far fewer triangles, and is still the same model.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sculpted } from 'claymation/kit';
import { carve } from '../src/models/carve.js';
import { build } from '../src/models/registry.js';
import { toned } from '../src/models/form/figure.js';
import { seen, shapesOf, whole } from '../src/models/form/lighter.js';
import { dent } from '../src/models/bodies/dented.js';

const shapes = (o) => { const l = []; o.traverse((m) => { if (m.isMesh) l.push(m.geometry); }); return l; }, count = (l) => l.reduce((n, g) => n + g.index.count / 3, 0), box = (o) => new THREE.Box3().setFromObject(o);
const put = async (spec) => { const m = await carve(spec); return sculpted({ from: m.pieces }, () => toned({ from: m.tones, made: m.made, less: m.less }, () => build(spec))); };
const FLOOR = { kind: 'terrain', sym: 'S_room', color: 7, variant: 0 }, WALL = { kind: 'terrain', sym: 'S_vwall', color: 7, variant: 0 }, NEWT = { kind: 'creature', name: 'newt', letter: ':', color: 3 }, TREE = { kind: 'decor', name: 'mushrooms' };

describe('a thinned model', () => {
  it.each([['floor', FLOOR, 0.65], ['wall', WALL, 0.4]])('has far fewer triangles, as a %s, and is as large as it was', async (_, spec, most) => {
    const was = build(spec), now = await put(spec), a = box(was), b = box(now); expect(count(shapes(now))).toBeLessThan(count(shapes(was)) * most); expect(shapes(now).length).toBe(shapes(was).length);
    for (const k of ['min', 'max']) for (const x of ['x', 'y', 'z']) expect(Math.abs(a[k][x] - b[k][x])).toBeLessThan(0.004);
  });
  it('has a point left in every small part of a floor, for whoever treads on it', async () => {
    const [g] = shapes(await put(FLOOR)), at = g.attributes.position, by = g.attributes.normal, cells = new Set(); for (let i = 0; i < at.count; i++) if (by.getY(i) > 0.35 && at.getY(i) > 0.03) cells.add(`${Math.floor(at.getX(i) * 16)},${Math.floor(at.getZ(i) * 16)}`);
    for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) expect(cells.has(`${x},${z}`), `${x},${z}`).toBe(true);
  });
  it('is drawn with fewer the further off it is, between the points it has', async () => {
    const o = await put(FLOOR), [g] = shapes(o), all = shapesOf(g), n = all.map((s) => s.index.count); expect(n[0]).toBeGreaterThan(n[1]); expect(n[1]).toBeGreaterThan(n[2]); expect(n[2]).toBeGreaterThan(0);
    for (const s of all) { expect(s.attributes.position).toBe(g.attributes.position); expect(Math.max(...s.index.array)).toBeLessThan(g.attributes.position.count); }
    seen(o, 30); expect(shapes(o)[0]).toBe(all[2]); expect(whole(all[2])).toBe(g); seen(o, 150); expect(shapes(o)[0]).toBe(all[1]); seen(o, 400); expect(shapes(o)[0]).toBe(g);
  });
  it('keeps every point if it is alive or can be kneaded', async () => { for (const spec of [NEWT, TREE]) { const was = shapes(build(spec)), now = shapes(await put(spec)); expect(now.map((g) => g.attributes.position.count)).toEqual(was.map((g) => g.attributes.position.count)); expect(now.map((g) => [...g.index.array])).toEqual(was.map((g) => [...g.index.array])); expect(now.some((g) => g.userData.less)).toBe(true); } });
  it('is dented as it is up close, however far off it was hit, and stays so', async () => {
    const a = await put(NEWT), b = await put(NEWT); seen(b, 20); const at = { at: [0, 0.1, 0.5], way: [0, 0, -1], r: 0.1, deep: 0.04 }, hit = [a, b].map((o) => dent(o, at)); expect(hit[0]).toBeTruthy(); const dented = shapes(b).filter((g) => !g.userData.less); expect(dented.length).toBeGreaterThan(0);
    expect(dented.map((g) => g.index.count)).toEqual(shapes(a).filter((g) => !g.userData.less).map((g) => g.index.count)); seen(b, 20); for (const g of dented) expect(shapes(b)).toContain(g);
  });
  it('is left alone if it flows, or is only ever held close', async () => { for (const spec of [{ kind: 'terrain', sym: 'S_pool', color: 4, variant: 0 }, { kind: 'sign', letter: 'A', color: 3 }]) expect((await carve(spec)).less).toBeNull(); });
});
