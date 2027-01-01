// Whatever is not in the dungeon itself: the class, the workshop, and all that the player opens or holds. It is formed by hand like the rest of the world, and by nobody else.
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { build, props } from '../src/models/registry.js';

const DIR = new URL('../src/models/props/', import.meta.url), files = readdirSync(DIR).filter((f) => f.endsWith('.js')), all = props.map((d) => [d.name, build({ kind: 'prop', name: d.name, cols: 7, rows: 4 })]);
describe('the props', () => {
  it('are made with our own hands, not with the bench or the eyes of the kit', () => { for (const f of files) { const code = readFileSync(new URL(f, DIR), 'utf8'); expect(code, f).not.toMatch(/bodies\/tools|claymation|lumps|F\.eyes/); if (/\.put\(/.test(code)) expect(code, f).toMatch(/form\/prop\.js/); } });
  it('are all there, and every piece of them is', () => {
    for (const [name, o] of all) { let pieces = 0; o.traverse((m) => { if (!m.isMesh) return; pieces++; const { position, normal } = m.geometry.attributes; expect(position.count, name).toBeGreaterThan(20); for (let i = 0; i < position.array.length; i++) if (!Number.isFinite(position.array[i] + normal.array[i])) throw new Error(`${name}: a point that is nowhere`); }); expect(pieces, name).toBeGreaterThan(0); }
  });
  // What stands on something may go into it a little, as the leg of a stool does, but it never hangs in the air.
  it('stand on what they stand on', () => {
    const lie = /^(class-(?!clock|cardigan)|table-|shop-(?!window|shelf|tools|apron|counter)|prize-(?!cup|rosette)|way-|mini-(?!kiln-shelf))/, box = new THREE.Box3();
    for (const [name, o] of all) if (lie.test(name)) { box.setFromObject(o, true); expect(box.min.y, name).toBeLessThan(0.06); expect(box.min.y, name).toBeGreaterThan(-0.5); }
  });
  it('are not so finely made that they take long to draw', () => { for (const [name, o] of all) { let n = 0; o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count; }); expect(n, name).toBeLessThan(60000); } });
});
