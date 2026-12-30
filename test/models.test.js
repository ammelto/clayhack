import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, creatures, effects, hasOwnModel, modelKey, objects, props, terrain, terrainFor } from '../src/models/registry.js';
import { monsters } from '../src/engine/glyphs.js';
import tables from '../src/data/tables.json';
import { CLASS_NAMES } from '../src/protocol.js';
import { loose } from './loose.js';

const first = (v) => [].concat(v)[0], bounds = (o) => new THREE.Box3().setFromObject(o);
const sound = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) { n++; expect(m.geometry.attributes.position.count).toBeGreaterThan(0); expect(Number.isFinite(m.geometry.attributes.position.array[0])).toBe(true); } }); expect(n).toBeGreaterThan(0); };

describe('the models', () => {
  it('only names monsters NetHack has', () => { const real = new Set(monsters.map((m) => m.name)); expect(creatures.flatMap((d) => [].concat(d.name)).filter((n) => !real.has(n.replace(/^(were\w+)@$/, '$1')))).toEqual([]); });
  it('only names objects NetHack has', () => { const real = new Set(tables.objects.map((o) => o[0])); expect(objects.flatMap((d) => [].concat(d.name ?? [])).filter((n) => !real.has(n))).toEqual([]); });
  it.each(creatures.map((d) => [first(d.name)]))('%s fits its square, and nothing of it hangs in the air', (name) => { const o = build({ kind: 'creature', name, letter: '?', color: 7 }), b = bounds(o); sound(o); expect(b.min.y).toBeGreaterThan(-0.05); expect(b.max.y).toBeLessThan(1.25); expect(b.max.x - b.min.x).toBeLessThan(1.3); expect(loose(o)).toEqual([]); });
  it('has a model of its own for every monster in NetHack', () => { expect(monsters.filter((m) => !hasOwnModel(m.name)).map((m) => m.name)).toEqual([]); });
  it('has a letter for every kind of monster', () => { for (const letter of new Set(monsters.map((m) => m.letter))) if (letter !== ' ') sound(build({ kind: 'creature', name: 'nobody', letter, color: 3 })); }, 60000);
  it('has a model for every class of object and every map symbol', () => {
    for (const d of objects) sound(build({ kind: 'object', name: first(d.name), cls: first(d.cls), color: 5 }));
    for (const d of effects) sound(build({ kind: 'effect', name: d.name, color: 9 }));
    for (const d of props) sound(build({ kind: 'prop', name: d.name, cols: 7, rows: 4 }));
    for (const d of terrain) sound(build({ kind: 'terrain', sym: first(d.sym), color: 5 }));
    for (const [, c] of tables.objects) expect(modelKey({ kind: 'object', name: 'x', cls: CLASS_NAMES[c], color: 1 })).toBeTruthy();
    const plain = tables.symbols.map(([, n]) => n).filter((n) => first(terrainFor(n).sym) === 'symbol' && !/^S_(stone|sw_|expl|ss\d|.*beam|.slant|boom|goodpos|poisoncloud)/.test(n)); expect(plain).toEqual([]);
  }, 60000);
  // The view is told what things really are. What NetHack's hero cannot tell apart, the player must not either.
  it('gives nothing away before it is identified', () => {
    const alike = ['elven broadsword|runesword', 'cornuthaum|dunce cap', 'small shield|shield of drain resistance|shield of shock resistance', 'sack|oilskin sack|bag of holding|bag of tricks', 'tallow candle|wax candle', 'oil lamp|magic lamp',
      'tin whistle|magic whistle', 'wooden flute|magic flute', 'tooled horn|frost horn|fire horn|horn of plenty', 'wooden harp|magic harp', 'leather drum|drum of earthquake', 'luckstone|loadstone|touchstone|flint',
      'Amulet of Yendor|cheap plastic imitation of the Amulet of Yendor', 'cloak of protection|cloak of invisibility|cloak of magic resistance|cloak of displacement', 'helmet|helm of brilliance|helm of opposite alignment|helm of telepathy',
      'leather gloves|gauntlets of fumbling|gauntlets of power|gauntlets of dexterity', 'speed boots|water walking boots|jumping boots|elven boots|kicking boots|fumble boots|levitation boots'].map((g) => g.split('|'));
    const cls = new Map(tables.objects.map(([n, c]) => [n, CLASS_NAMES[c]]));
    for (const g of alike) { const keys = new Set(g.map((name) => { expect(cls.has(name), name).toBe(true); return modelKey({ kind: 'object', name, cls: cls.get(name), color: 7 }); })); expect([g[0], keys.size]).toEqual([g[0], 1]); }
    for (const c of ['potion', 'scroll', 'ring', 'wand', 'spellbook', 'gem']) { const own = objects.filter((d) => [].concat(d.cls).includes(c) && d.name).flatMap((d) => d.name).filter((n) => cls.get(n) === c); expect([c, own.filter((n) => !/luckstone|loadstone|touchstone|flint|rock|water|blank|mail|novel|Book of the Dead|^generic/.test(n))]).toEqual([c, []]); }
  });
  it('uses a creature’s own model by name alone', () => { expect(hasOwnModel('newt')).toBe(true); expect(modelKey({ kind: 'creature', name: 'newt', letter: ':', color: 11 })).toBe('creature:newt'); });
});
