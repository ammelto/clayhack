// The hero wears what NetHack says is worn, on every body, and it gives no more away than the sack does.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import tables from '../src/data/tables.json';
import { wornOn } from '../src/game/pack.js';
import { seen } from '../src/models/bodies/outfit.js';
import { build, modelKey, objects } from '../src/models/registry.js';
import { CLASS_NAMES } from '../src/protocol.js';

const thing = (name, color = 3, cls = 'armor') => ({ kind: 'object', name, cls, color }), hero = (who, wears) => ({ kind: 'creature', name: who.split(':')[0], level: +who.split(':')[1] || 1, letter: '@', color: 15, ...(wears && { wears }) });
const armor = tables.objects.filter(([n, c]) => CLASS_NAMES[c] === 'armor' && !/shield|^generic/.test(n)).map(([n]) => n);
const HEROES = [...['archeologist', 'barbarian', 'cave dweller', 'healer', 'knight', 'monk', 'cleric', 'rogue', 'ranger', 'samurai', 'tourist', 'valkyrie', 'wizard'].flatMap((n) => [n, `${n}:30`]), 'tourist:14'];
// Everything about the shape and its colours that a player could see, as one number.
const look = (spec) => { let h = 7; const add = (x) => { h = (Math.imul(h, 31) + Math.round(x * 1e4)) | 0; }; build(spec).traverse((m) => { if (!m.isMesh) return; for (const k of ['position', 'color']) { const a = m.geometry.attributes[k]?.array; if (a) for (let i = 0; i < a.length; i += 7) add(a[i]); } if (m.material.color) add(m.material.color.getHex() / 1e4); }); return h; };

describe('what the hero wears', () => {
  it('shows every piece of armour there is, each in its own place', () => {
    const bare = look(hero('valkyrie', {})); expect(armor.length).toBeGreaterThan(60);
    for (const name of armor.filter((n, i, all) => all.findIndex((m) => modelKey(thing(m)) === modelKey(thing(n))) === i)) expect([name, look(hero('valkyrie', { [wornOn(thing(name))]: thing(name) })) === bare]).toEqual([name, false]);
  }, 60000);
  it.each(HEROES)('fits the %s, in the most and the least', (name) => {
    const full = { helmet: thing('cornuthaum'), body: thing('red dragon scale mail'), cloak: thing('cloak of protection'), gloves: thing('leather gloves'), boots: thing('speed boots'), eyes: thing('towel', 5, 'tool'), amulet: thing('x', 6, 'amulet') };
    for (const wears of [{}, full, { ...full, cloak: thing('robe', 1) }, { cloak: thing('mummy wrapping'), ring1: thing('x', 1, 'ring') }]) {
      const o = build(hero(name, wears)), b = new THREE.Box3().setFromObject(o); expect(b.min.y).toBeGreaterThan(-0.05); expect(b.max.y).toBeLessThan(1.4); expect(b.max.x - b.min.x).toBeLessThan(1.3);
      for (const hand of ['weapon', 'shield', 'arm-left', 'arm-right']) expect([hand, !!o.getObjectByName(hand)]).toEqual([hand, true]);
    }
  });
  it('gives nothing away: what looks alike in the sack looks alike worn', () => {
    const alike = new Map(); for (const n of armor) { const k = modelKey(thing(n)); alike.set(k, [...(alike.get(k) || []), n]); }
    const groups = [...alike.values()].filter((g) => g.length > 1); expect(groups.length).toBeGreaterThan(4);
    for (const g of groups) { const slot = wornOn(thing(g[0])); expect([g, new Set(g.map((n) => modelKey(hero('valkyrie', { [slot]: thing(n) })))).size]).toEqual([g, 1]); expect([g, new Set(g.slice(0, 3).map((n) => look(hero('valkyrie', { [slot]: thing(n) })))).size]).toEqual([g, 1]); }
  }, 60000);
  it('leaves out what is covered, and what is only held', () => {
    const worn = { weapon: thing('dagger', 6, 'weapon'), shield: thing('small shield'), shirt: thing('T-shirt'), body: thing('plate mail'), gloves: thing('leather gloves'), ring1: thing('x', 1, 'ring'), cloak: thing('leather cloak') };
    expect(Object.keys(seen(worn))).toEqual(['body', 'cloak', 'gloves']); expect(Object.keys(seen({ ...worn, cloak: thing('robe') }))).toEqual(['cloak', 'gloves']); expect(Object.keys(seen({ shirt: worn.shirt, ring1: worn.ring1 }))).toEqual(['shirt', 'ring1']);
    expect(modelKey(hero('knight', worn))).toBe(modelKey(hero('knight', { ...worn, weapon: undefined, shirt: undefined })));      // no new sculpture for a change nobody can see
  });
  it('takes off what a hero starts with, but never their own clothes', () => {
    for (const name of ['archeologist', 'knight', 'monk', 'cleric', 'ranger', 'samurai']) expect([name, look(hero(name, {})) === look(hero(name))]).toEqual([name, false]);
    for (const name of ['barbarian', 'cave dweller', 'healer', 'rogue', 'tourist', 'valkyrie', 'wizard']) expect([name, look(hero(name, {})) === look(hero(name))]).toEqual([name, true]);
  }, 60000);
  it('lets a hero keep the look of what NetHack starts them in', () => {
    const top = (who) => new THREE.Box3().setFromObject(build(who).getObjectByName('head')).max.y;
    for (const [name, cloak] of [['ranger', 'cloak of displacement'], ['wizard', 'cloak of magic resistance'], ['monk', 'robe']]) for (const who of [name, `${name}:30`]) { const plain = build(hero(who)), worn = build(hero(who, { cloak: thing(cloak) })), size = (o) => { const n = {}; o.traverse((m) => { if (m.isMesh && !/^(head|arm)/.test(m.parent.name)) n[m.geometry.attributes.position.count] = 1; }); return Object.keys(n).length; }; expect([who, size(worn)]).toEqual([who, size(plain)]); }
    expect(top(hero('knight', { helmet: thing('helmet') }))).toBeCloseTo(top(hero('knight')), 2); expect(top(hero('knight', { helmet: thing('orcish helm') }))).not.toBeCloseTo(top(hero('knight')), 2);
  }, 60000);
  it('shows the Tourist in the shirt that NetHack gives them, whatever their rank', () => { for (const who of ['tourist', 'tourist:14', 'tourist:30']) { const shirt = thing('Hawaiian shirt'); expect([who, look(hero(who, { shirt })) === look(hero(who))]).toEqual([who, true]); expect([who, look(hero(who, { shirt: thing('T-shirt') })) === look(hero(who))]).toEqual([who, false]); } });
  it('wears the player’s own colours', () => { const mine = { ...thing('leather cloak'), tint: 0xff00ff }; expect(modelKey(hero('valkyrie', { cloak: mine }))).not.toBe(modelKey(hero('valkyrie', { cloak: thing('leather cloak') }))); expect(look(hero('valkyrie', { cloak: mine }))).not.toBe(look(hero('valkyrie', { cloak: thing('leather cloak') }))); });
  it('knows every suit, hat and cloak by the name NetHack gives it', () => { const real = new Set(tables.objects.map(([n]) => n)); for (const d of objects) for (const n of [].concat(d.name ?? [])) expect(real.has(n), n).toBe(true); });
});
