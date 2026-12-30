// Nobody can be taken for somebody else: no two creatures share both their outline and their signature.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sculpted } from 'claymation/kit';
import { monsters } from '../src/engine/glyphs.js';
import { colorOf } from '../src/models/bodies/dented.js';
import { IDENTITY, identityOf } from '../src/models/identity.js';
import { build, hasOwnModel, modelKey } from '../src/models/registry.js';

const all = Object.entries(IDENTITY), KINDS = ['face', 'colour', 'hat', 'held', 'worn', 'part'];
describe('who is who', () => {
  it('is about every monster NetHack has, and nobody else', () => { const real = new Set(monsters.map((m) => m.name)), plain = (name) => name.replace(/@$/, ''); expect(all.filter(([name]) => !real.has(plain(name)) || !hasOwnModel(plain(name))).map(([name]) => name)).toEqual([]); expect([...real].filter((name) => !IDENTITY[name])).toEqual([]); });
  it('gives each a model of its own', () => { const key = (name) => modelKey({ kind: 'creature', name: name.replace(/@$/, ''), letter: name.endsWith('@') ? '@' : 'x', color: 1 }), keys = all.map(([name]) => key(name)); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]); });
  it('says for each whose outline it has, and one signature', () => { for (const [name, { family, signature }] of all) { expect(family, name).toBeTruthy(); expect(KINDS, name).toContain(signature.kind); expect(signature.what, name).toBeTruthy(); } });
  it('has no two that share both', () => { const keys = all.map(([, { family, signature }]) => `${family}: ${signature.kind} ${signature.what}`); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]); });
  it('knows the dragons of every colour, and nobody it has not been told of', () => { expect(all.filter(([, i]) => i.family === 'dragon').length).toBe(monsters.filter((m) => m.letter === 'D' && /^\w+ dragon$/.test(m.name) && !m.name.startsWith('baby')).length); expect(identityOf('creature')).toBeNull(); });
  // Where colour is the signature, nobody else of the family may have nearly the same one.
  it('has no two of a family told apart by a colour that they share', () => {
    const by = Object.groupBy(all.filter(([, i]) => i.signature.kind === 'colour' && !/dragon/.test(i.family)), ([, i]) => i.family), near = [];
    for (const [family, of] of Object.entries(by)) { const seen = of.map(([name]) => ({ name, c: new THREE.Color(colorOf(build({ kind: 'creature', name, letter: 'x', color: 1 }))).convertLinearToSRGB() })); seen.forEach((a, i) => seen.slice(i + 1).forEach((b) => { const apart = Math.hypot(a.c.r - b.c.r, a.c.g - b.c.g, a.c.b - b.c.b); if (apart < 0.12) near.push(`${family}: ${a.name} and ${b.name}, ${apart.toFixed(2)}`); })); }
    expect(near).toEqual([]);
  }, 30000);
  // The table says that colour is enough to tell them apart, so it has to be.
  it('has dragons of one shape that nobody takes for each other', () => {
    const work = {}, dragons = all.filter(([, i]) => i.family === 'dragon').map(([name], i) => { const o = sculpted(i ? { from: work.pieces } : work, () => build({ kind: 'creature', name, letter: 'D', color: 1 })), box = new THREE.Box3().setFromObject(o); return { name, size: box.getSize(new THREE.Vector3()).toArray(), color: new THREE.Color(colorOf(o)) }; });
    for (const d of dragons) d.size.forEach((v, i) => expect(v, d.name).toBeCloseTo(dragons[0].size[i], 5));
    const near = []; dragons.forEach((a, i) => dragons.slice(i + 1).forEach((b) => { const [p, q] = [a, b].map(({ color }) => color.clone().convertLinearToSRGB()), apart = Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); if (apart < 0.12) near.push(`${a.name} and ${b.name}: ${apart.toFixed(2)}`); })); expect(near).toEqual([]);
  }, 30000);
});
