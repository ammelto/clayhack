import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, creatures, hasOwnModel, modelKey, objects, props, terrain, terrainFor } from '../src/models/registry.js';
import { monsters } from '../src/engine/glyphs.js';
import tables from '../src/data/tables.json';
import { CLASS_NAMES } from '../src/protocol.js';

const first = (v) => [].concat(v)[0], bounds = (o) => new THREE.Box3().setFromObject(o);
const sound = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) { n++; expect(m.geometry.attributes.position.count).toBeGreaterThan(0); expect(Number.isFinite(m.geometry.attributes.position.array[0])).toBe(true); } }); expect(n).toBeGreaterThan(0); };

describe('the models', () => {
  it('only names monsters NetHack has', () => { const real = new Set(monsters.map((m) => m.name)); expect(creatures.flatMap((d) => [].concat(d.name)).filter((n) => !real.has(n.replace(/^(were\w+)@$/, '$1')))).toEqual([]); });
  it('only names objects NetHack has', () => { const real = new Set(tables.objects.map((o) => o[0])); expect(objects.flatMap((d) => [].concat(d.name ?? [])).filter((n) => !real.has(n))).toEqual([]); });
  it.each(creatures.map((d) => [first(d.name)]))('%s fits its square', (name) => { const o = build({ kind: 'creature', name, letter: '?', color: 7 }), b = bounds(o); sound(o); expect(b.min.y).toBeGreaterThan(-0.05); expect(b.max.y).toBeLessThan(1.25); expect(b.max.x - b.min.x).toBeLessThan(1.3); });
  it('has a model of its own for every monster in NetHack', () => { expect(monsters.filter((m) => !hasOwnModel(m.name)).map((m) => m.name)).toEqual([]); });
  it('has a letter for every kind of monster', () => { for (const letter of new Set(monsters.map((m) => m.letter))) if (letter !== ' ') sound(build({ kind: 'creature', name: 'nobody', letter, color: 3 })); }, 60000);
  it('has a model for every class of object and every map symbol', () => {
    for (const d of objects) sound(build({ kind: 'object', name: first(d.name), cls: first(d.cls), color: 5 }));
    for (const d of props) sound(build({ kind: 'prop', name: d.name, cols: 7, rows: 4 }));
    for (const d of terrain) sound(build({ kind: 'terrain', sym: first(d.sym), color: 5 }));
    for (const [, c] of tables.objects) expect(modelKey({ kind: 'object', name: 'x', cls: CLASS_NAMES[c], color: 1 })).toBeTruthy();
    const plain = tables.symbols.map(([, n]) => n).filter((n) => first(terrainFor(n).sym) === 'symbol' && !/^S_(stone|sw_|expl|ss\d|.*beam|.slant|boom|goodpos|poisoncloud)/.test(n)); expect(plain).toEqual([]);
  }, 60000);
  it('uses a creature’s own model by name alone', () => { expect(hasOwnModel('newt')).toBe(true); expect(modelKey({ kind: 'creature', name: 'newt', letter: ':', color: 11 })).toBe('creature:newt'); });
});
