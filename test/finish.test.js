// The surface each sculptor leaves on what they make (models/form/finish.js).
import { readFileSync } from 'node:fs';
import { ShaderLib } from 'three';
import { clay } from 'claymation/kit';
import { expect, test } from 'vitest';
import { FINISHES, MORE, hands, madeBy, useFinish } from '../src/models/form/finish.js';
import { build } from '../src/models/registry.js';
import { SCULPTORS } from '../src/models/props/hands.js';
import { lighter } from '../src/view/sculpture/town.js';
import { worked } from '../src/view/sculpture/worked.js';
import { Slab } from '../src/view/slab.js';
import { work } from '../src/view/worked.js';

const clays = (spec) => { const all = []; build(spec).traverse((o) => { if (o.isMesh && o.geometry.attributes.handled) all.push(o.geometry); }); return all; };
const much = (g, where) => { const p = g.attributes.position, h = g.attributes.handled, all = []; for (let i = 0; i < p.count; i++) if (where(p.getX(i), p.getY(i), p.getZ(i))) all.push(h.getW(i)); return all; };

test('every sculptor has a finish, and no two have the same', () => { const all = Object.values(SCULPTORS).map((s) => s.finish); expect(all.slice().sort()).toEqual(Object.keys(FINISHES).sort()); });
test('the body of a gnome is worked all over, and its face is left simple', () => {
  const o = build({ kind: 'creature', name: 'gnome', letter: 'G', color: 3 }), eyes = []; o.traverse((e) => { if (e.userData.pupil) eyes.push(e.position); }); const [a, b] = eyes, m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], g = clays({ kind: 'creature', name: 'gnome', letter: 'G', color: 3 });
  const face = g.flatMap((q) => much(q, (x, y, z) => Math.hypot(x - m[0], y - m[1], z - m[2]) < 0.09)), body = g.flatMap((q) => much(q, (x, y) => y < m[1] - 0.25)); expect(face.length).toBeGreaterThan(20); expect(Math.max(...face)).toBeLessThan(0.05); expect(Math.max(...body)).toBeGreaterThan(0.9);
});
test('the marks have a way to go everywhere', () => { for (const g of clays({ kind: 'scenery', name: 'hut-red' })) { const h = g.attributes.handled; for (let i = 0; i < h.count; i += 7) expect(Math.hypot(h.getX(i), h.getY(i), h.getZ(i))).toBeGreaterThan(0.2); } });
test('neither a wall nor a floor has any of it: theirs is only how they are laid', () => {
  for (const sym of ['S_room', 'S_hwall']) expect(clays({ kind: 'terrain', sym, color: 7 }).length).toBe(0);
  for (const sort of ['floor', 'wall']) { const m = clay(0xffffff), s = { uniforms: {}, vertexShader: ShaderLib.physical.vertexShader, fragmentShader: ShaderLib.physical.fragmentShader }; work(m, sort); m.onBeforeCompile(s, null); expect(s.fragmentShader).not.toMatch(/hand(Flat|Mark)|undefined|NaN/); expect(s.uniforms.uHand).toBeUndefined(); }
});
test('the clay above has it instead, in play and in the finished sculpture: as large as the clay is, and never sharper than its picture can show', () => {
  const slab = new Slab({ stage: { renderer: { capabilities: { maxTextureSize: 4096 } } } }); slab.make(); const { fragmentShader, uniforms } = slab.quad.material; expect(fragmentShader).toContain('handFlat(p, much'); expect(fragmentShader).not.toMatch(/undefined|NaN/); expect(uniforms.uHand).toBe(hands.uHand); expect(uniforms.uHandClay).toBe(hands.uHandClay);
  const s = { uniforms: {}, vertexShader: ShaderLib.physical.vertexShader, fragmentShader: ShaderLib.physical.fragmentShader }, m = worked(clay(0xffffff), { value: null }); m.onBeforeCompile(s, null); expect(s.fragmentShader).toContain('handFlat(p, vec2(1.0)'); expect(s.uniforms.uHand).toBe(hands.uHand);
  for (const name in FINISHES) { useFinish(name); const { x: size, y: deep, z: apart } = hands.uHandClay.value; expect([size, deep, apart], name).toEqual([...FINISHES[name].clay, 1].slice(0, 3)); expect(size, name).toBeGreaterThan(2); expect(deep, name).toBeLessThan(1.4); } useFinish(undefined); expect(hands.uHand.value).toBe(0); expect(hands.uHandClay.value.z).toBe(1);
});
test('it is only a trace on a figure, whose shape comes first', () => { for (const name in FINISHES) { useFinish(name); expect(hands.uHandSoft.value, name).toBeGreaterThan(0.1); expect(hands.uHandSoft.value, name).toBeLessThanOrEqual(0.3); } useFinish(undefined); });
test('thumbs are set apart in the clay, or they would look like scales', () => { expect(FINISHES.thumbed.clay[2]).toBeGreaterThan(1.3); });
test('a new game has the hands of its hero before anything of it is seen, though the title left the dungeon looking like its first level', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), begin = main.slice(main.indexOf('function begin('), main.indexOf('new Session(')), at = (what) => { const i = begin.indexOf(what); expect(i, what).toBeGreaterThan(-1); return i; };
  expect(at('terrain.dressUp()')).toBeGreaterThan(at('atlas = new Atlas(')); expect(at('terrain.dressUp()')).toBeGreaterThan(at('playing = options')); expect(at('terrain.dressUp()')).toBeLessThan(at("show('loading')"));
});
test('a hero on the shelf of the title has the surface of its own sculptor, and leaves everything else as it was', () => {
  const at = (name) => Object.keys(FINISHES).indexOf(name) + 1, heroes = Object.entries(SCULPTORS).map(([name, { finish }]) => [madeBy(build({ kind: 'creature', name, letter: '@', color: 7, level: 1 }), finish), finish]); useFinish('coiled');
  for (const [o, finish] of heroes) { let marked = 0; o.traverse((m) => { if (!m.isMesh || !m.geometry.attributes.handled) return; marked++; m.onBeforeRender(); expect(hands.uHand.value, finish).toBe(at(finish)); expect(hands.uHandSoft.value).toBeCloseTo(FINISHES[finish].soft * MORE); expect(hands.uHandSoft.value).toBeLessThan(0.8); m.onAfterRender(); expect(hands.uHand.value).toBe(at('coiled')); expect(hands.uHandSoft.value).toBe(FINISHES.coiled.soft); }); expect(marked, finish).toBeGreaterThan(0); }
  useFinish(undefined);
}, 60000);
test('the small copies in the finished sculpture keep the marks', () => { const h = lighter(build({ kind: 'scenery', name: 'hut-red' }), 17, false).attributes.handled; let most = 0; for (let i = 0; i < h.count; i++) most = Math.max(most, h.getW(i)); expect(most).toBeGreaterThan(0.9); });
