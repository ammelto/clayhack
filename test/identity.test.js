// Nobody can be taken for somebody else: no two creatures share both their outline and their signature.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sculpted } from 'claymation/kit';
import { monsters } from '../src/engine/glyphs.js';
import { colorOf } from '../src/models/bodies/dented.js';
import { IDENTITY, identityOf } from '../src/models/identity.js';
import { build, hasOwnModel } from '../src/models/registry.js';

const all = Object.entries(IDENTITY), KINDS = ['face', 'colour', 'hat', 'held', 'worn', 'part'];
describe('who is who', () => {
  it('is only about monsters NetHack has, and that have a model', () => { const real = new Set(monsters.map((m) => m.name)); expect(all.filter(([name]) => !real.has(name) || !hasOwnModel(name)).map(([name]) => name)).toEqual([]); });
  it('says for each whose outline it has, and one signature', () => { for (const [name, { family, signature }] of all) { expect(family, name).toBeTruthy(); expect(KINDS, name).toContain(signature.kind); expect(signature.what, name).toBeTruthy(); } });
  it('has no two that share both', () => { const keys = all.map(([, { family, signature }]) => `${family}: ${signature.kind} ${signature.what}`); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]); });
  it('knows the dragons of every colour, and nobody it has not been told of', () => { expect(all.filter(([, i]) => i.family === 'dragon').length).toBe(monsters.filter((m) => m.letter === 'D' && /^\w+ dragon$/.test(m.name) && !m.name.startsWith('baby')).length); expect(identityOf('creature')).toBeNull(); });
  // The table says that colour is enough to tell them apart, so it has to be.
  it('has dragons of one shape that nobody takes for each other', () => {
    const work = {}, dragons = all.filter(([, i]) => i.family === 'dragon').map(([name], i) => { const o = sculpted(i ? { from: work.pieces } : work, () => build({ kind: 'creature', name, letter: 'D', color: 1 })), box = new THREE.Box3().setFromObject(o); return { name, size: box.getSize(new THREE.Vector3()).toArray(), color: new THREE.Color(colorOf(o)) }; });
    for (const d of dragons) d.size.forEach((v, i) => expect(v, d.name).toBeCloseTo(dragons[0].size[i], 5));
    const near = []; dragons.forEach((a, i) => dragons.slice(i + 1).forEach((b) => { const [p, q] = [a, b].map(({ color }) => color.clone().convertLinearToSRGB()), apart = Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); if (apart < 0.12) near.push(`${a.name} and ${b.name}: ${apart.toFixed(2)}`); })); expect(near).toEqual([]);
  }, 30000);
});
