// Symbol sets, and clay in a colour of the player's own.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { customColor, letter } from '../src/engine/letters.js';
import { tint } from '../src/view/tint.js';

const hsl = (r, g, b) => new THREE.Color(r, g, b).getHSL({}, THREE.SRGBColorSpace);
describe('letters', () => {
  it('reads each kind of symbol set in its own way', () => {
    expect(letter(45, 0, 0)).toBe('-'); expect(letter(0xf1, 2, 0)).toBe('─'); expect(letter(0xf8, 2, 0)).toBe('│'); expect(letter(0xfe, 2, 0)).toBe('·');
    expect(letter(0xc4, 1, 0)).toBe('─'); expect(letter(0xb3, 1, 0)).toBe('│'); expect(letter(0xfa, 1, 0)).toBe('·'); expect(letter(4, 1, 0)).toBe('♦'); expect(letter(46, 5, 0x2502)).toBe('│'); expect(letter(46, 5, 0)).toBe('.');
  });
  it('has a character for every code there is', () => { for (const h of [0, 1, 2, 3, 4, 5]) for (let c = 0; c < 256; c++) expect([...letter(c, h, 0)]).toHaveLength(1); });
  it('reads plain and named colours', () => { expect(customColor(0)).toBeNull(); expect(customColor(0xff3ca0)).toBe(0xff3ca0); expect(customColor(0x1000001)).toBe(0xc0392b); });
});
describe('tint', () => {
  const body = () => { const g = new THREE.BoxGeometry(), n = g.attributes.position.count, c = new Float32Array(n * 3), o = new THREE.Color(0xd07030); for (let i = 0; i < n; i++) (i ? o : new THREE.Color(0xffffff)).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true })); };
  it('recolours the clay, leaves white alone, and never touches the original', () => {
    const m = body(), was = m.geometry, before = [...was.attributes.color.array], a = tint(m.clone(), 0x2040ff), b = tint(m.clone(), 0x2040ff), c = a.geometry.attributes.color;
    expect([...was.attributes.color.array]).toEqual(before); expect(a.geometry).toBe(b.geometry); expect(hsl(c.getX(1), c.getY(1), c.getZ(1)).h).toBeCloseTo(hsl(...new THREE.Color(0x2040ff).toArray()).h, 1); expect(c.getX(0)).toBeCloseTo(1);
  });
  it('gives the model back as it was when no colour is chosen', () => { const m = body(), g = m.geometry; expect(tint(m, undefined).geometry).toBe(g); expect(tint(m, null).geometry).toBe(g); });
  it('recolours small parts, but not eyes', () => { const o = new THREE.Group(); for (const c of [0xd07030, 0x050505]) o.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: c }))); tint(o, 0x20c040); const [x, y] = o.children.map((m) => m.material.color); expect(x.g).toBeGreaterThan(x.r); expect(y.getHex()).toBe(0x050505); });
});
