// From the dream to what is really there, and back, when the hero dies.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Halt, TABLE, awake, edgeAt } from '../src/view/waking.js';
import { doughOf } from '../src/view/tablet.js';
import { themeFor } from '../src/view/themes.js';

const place = () => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1d1726); scene.fog = new THREE.Fog(0x1d1726, 17, 32);
  return { scene, set: { key: new THREE.DirectionalLight(0xffc890, 1.9), fill: new THREE.HemisphereLight(0x8088dc, 0x705868, 0.7), rim: new THREE.DirectionalLight(0x9aaeff, 0.9) }, lamps: [new THREE.PointLight(0xffcf9c, 8), new THREE.PointLight(0xff9a4c, 3)], clay: { value: 0 } };
};
const all = ({ scene, set, lamps, clay }) => [...Object.values(set), ...lamps].map((l) => [l.intensity, l.color.getHex(), l.groundColor?.getHex()]).concat([[scene.background.getHex(), scene.fog.color.getHex(), scene.fog.near, scene.fog.far, clay.value]]);

describe('waking up', () => {
  it('goes outwards from the hero, without a stop, and past the last square', () => { let last = -Infinity; for (let g = 0; g <= 1.0001; g += 0.05) { const e = edgeAt(g, 14); expect(e).toBeGreaterThan(last); last = e; } expect(edgeAt(0, 14)).toBeLessThan(-2); expect(edgeAt(1, 14)).toBeGreaterThan(16); });
  it('puts out the lamps of the dream, and lights the table', () => { const p = place(); let seen = null; awake(p, () => { seen = { lamps: p.lamps.map((l) => l.intensity), key: p.set.key.intensity, sky: p.scene.background.getHex(), clay: p.clay.value }; }); expect(seen).toEqual({ lamps: [0, 0], key: TABLE.key[1], sky: TABLE.air, clay: 1 }); });
  it('leaves everything as it was, even if drawing fails', () => { const p = place(), was = all(p); awake(p, () => {}); expect(all(p)).toEqual(was); expect(() => awake(p, () => { throw new Error('no'); })).toThrow('no'); expect(all(p)).toEqual(was); });
  it('has lighter clay than the dream, as on the map', () => { const t = themeFor('main', ''), light = (c) => { const h = {}; new THREE.Color(c).getHSL(h); return h.l; }, { wall, floor } = doughOf(t); expect(light(wall)).toBeGreaterThan(light(t.wall)); expect(wall.r).toBeGreaterThan(wall.b); expect(floor.r).toBeGreaterThan(floor.b); });
});

describe('solid clay', () => {
  const clock = () => { const h = new Halt(), flow = { value: 3 }; h.clocks.push(flow); return { h, flow }; };
  it('shows the time at which the dream began to go, and gives it back even if drawing fails', () => {
    const { h, flow } = clock(), marks = [], boil = (f) => marks.push(f); h.on(40); flow.value = 9; h.on(70); let seen = null; h.hold(() => { seen = flow.value; }, 71, boil); expect([seen, flow.value, marks]).toEqual([3, 9, [40, 71]]);
    expect(() => h.hold(() => { throw new Error('no'); }, 72, boil)).toThrow('no'); expect(flow.value).toBe(9); expect(marks.at(-1)).toBe(72); h.off(); h.hold(() => { seen = flow.value; }, 73, boil); expect(seen).toBe(9); expect(marks).toHaveLength(4);
  });
});
