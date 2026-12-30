import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, terrain, terrainFor } from '../src/models/registry.js';
import { monsters } from '../src/engine/glyphs.js';
import { HIT, STYLES, TRAIL, pose, styleFor } from '../src/view/moves.js';
import { flowing, run } from '../src/view/liquid.js';
import { PERIOD, TAKES, takeAt } from '../src/models/bodies/spout.js';
import tables from '../src/data/tables.json';

const numbers = (p) => Object.values(p).flat(), rest = { reach: 0, y: 0, lean: 0, turn: 0, roll: 0, s: 1, grow: 1 };
describe('attacks', () => {
  it('has a pose for every way every creature fights', () => {
    for (const m of monsters) for (const far of [false, true]) for (const holds of [null, true]) for (const hands of [false, true]) for (let n = 0; n < 6; n++) expect(STYLES, m.name).toContain(styleFor({ fights: m.fights, n, far, holds, hands }));
    const used = (name) => { const m = monsters.find((q) => q.name === name); return [0, 1, 2, 3].map((n) => styleFor({ fights: m.fights, n, hands: name === 'minotaur' })); };
    expect(used('jackal')).toEqual(['bite', 'bite', 'bite', 'bite']); expect(used('minotaur')).toEqual(['rake', 'rake', 'butt', 'rake']); expect(used('scorpion').slice(0, 3)).toEqual(['paw', 'paw', 'sting']);
    expect(used('red dragon')).not.toContain('spit'); expect(styleFor({ fights: monsters.find((m) => m.name === 'red dragon').fights, far: true })).toBe('spit');
  });
  it('suits the weapon in hand', () => { const f = (holds, n = 0) => styleFor({ fights: [254], holds, n, hands: true }); expect([f('spear'), f('long sword'), f('long sword', 1), f(null), f('dagger')]).toEqual(['thrust', 'chop', 'slash', 'punch', 'thrust']); for (const s of Object.keys(TRAIL)) expect(STYLES).toContain(s); });
  it('starts and ends at rest, and stays close by', () => {
    for (const s of STYLES) for (const side of [1, -1]) for (const has of [{}, { tail: true }]) {
      for (const p of [0, 1]) for (const [k, v] of Object.entries(pose(s, p, side, has))) for (const x of [v].flat()) expect(x, `${s} ${k} at ${p}`).toBeCloseTo(Array.isArray(v) ? 0 : rest[k], 5);
      for (let p = 0; p <= 1; p += 0.02) { const q = pose(s, p, side, has); expect(numbers(q).every(Number.isFinite)).toBe(true); expect(Math.abs(q.reach || 0)).toBeLessThan(0.8); expect(q.s ?? 1).toBeGreaterThan(0.5); expect(q.y ?? 0).toBeGreaterThan(-0.01); }
      const hit = pose(s, HIT, side, has); expect(numbers(hit).some((v) => Math.abs(v) > 0.1), s).toBe(true);
    }
  });
  it('has joints to swing: the hero and the small folk hold their weapon in a hand that moves', () => {
    for (const name of ['valkyrie', 'dwarf', 'samurai', 'hill orc']) { const o = build({ kind: 'creature', name, letter: '@', color: 7 }), arm = o.getObjectByName('arm-right'); expect(arm, name).toBeTruthy(); expect(o.getObjectByName('arm-left'), name).toBeTruthy(); if (o.getObjectByName('weapon')) expect(arm.getObjectByName('weapon'), name).toBeTruthy(); }
    for (const name of ['kitten', 'horse', 'red dragon', 'cobra', 'giant ant']) expect(build({ kind: 'creature', name, letter: 'x', color: 7 }).getObjectByName('head'), name).toBeTruthy(); expect(build({ kind: 'creature', name: 'scorpion', letter: 's', color: 7 }).getObjectByName('tail')).toBeTruthy();
  });
});
describe('traps and liquids', () => {
  const traps = tables.symbols.map(([, n]) => n).filter((n) => /trap|pit|hole|mine|web|board|portal|teleporter|vibrating/.test(n));
  it('moves every trap, and keeps it on its square', () => {
    expect(traps.length).toBeGreaterThan(20);
    for (const sym of traps) {
      const def = terrainFor(sym), o = build({ kind: 'terrain', sym, color: 1 }), have = new Map(), part = (n) => { if (!have.has(n)) { const p = o.getObjectByName(n); if (p) p.rest = p.position.clone(); have.set(n, p); } return have.get(n); }; expect(def.move, sym).toBeTypeOf('function');
      const at = (t, go) => { def.move(part, t, go); o.updateMatrixWorld(true); const m = []; o.traverse((q) => m.push(q.visible ? 1 : 0, ...q.matrixWorld.elements));      // what is on show counts: water and fire are one take after another
      expect(m.every(Number.isFinite), sym).toBe(true); return m; }, still = at(1, 0); let idle = false, sprung = false;
      for (let t = 0; t < 5; t += 0.21) idle ||= at(t, 0).some((v, i) => Math.abs(v - still[i]) > 0.004); for (let go = 0.05; go < 1; go += 0.1) { sprung ||= at(1, go).some((v, i) => Math.abs(v - still[i]) > 0.03); const b = new THREE.Box3().setFromObject(o); expect(Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z), sym).toBeLessThan(0.75); expect(b.max.y, sym).toBeLessThan(1.7); }
      expect([sym, idle, sprung]).toEqual([sym, true, true]);
    }
  }, 60000);
  it('runs a fountain by showing its takes in order, and keeps its outline where it is', () => {
    const def = terrainFor('S_fountain'), o = build({ kind: 'terrain', sym: 'S_fountain', color: 7 }), jets = Array.from({ length: TAKES }, (_, i) => o.getObjectByName(`jet${i}`)), shown = () => jets.flatMap((j, i) => (j.visible ? [i] : []));
    expect(shown()).toEqual([0]); const seen = []; for (let f = 0; f < TAKES * 2; f++) { def.move((n) => o.getObjectByName(n), 100 + (f / TAKES) * PERIOD, 0); expect(shown()).toHaveLength(1); seen.push(shown()[0]); } expect(seen).toEqual([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]); expect(takeAt(0)).toBe(0);
    const tops = jets.map((j) => new THREE.Box3().setFromObject(j)); for (const b of tops) { expect(Math.abs(b.max.y - tops[0].max.y)).toBeLessThan(0.02); expect(Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z)).toBeLessThan(0.32); }
    const basin = o.getObjectByName('basin'), copy = run(o.clone()).getObjectByName('basin'); expect(copy.material).not.toBe(basin.material); expect(copy.material.userData.flows).toBe('basin'); expect(basin.material.userData.flows).toBeUndefined();
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }; copy.material.onBeforeCompile(s); expect(s.vertexShader).toContain('flowRings(w.xz)'); expect(s.fragmentShader).toContain('flowRings(vFlow.xz)');
  }, 30000);
  it('can set every liquid flowing', () => {
    const wet = terrain.filter((d) => d.liquid); expect(wet.map((d) => d.liquid).sort()).toEqual(['air', 'cloud', 'lava', 'lavawall', 'water', 'waterwall']);
    for (const d of wet) { let m; build({ kind: 'terrain', sym: d.sym[0], color: 1 }).traverse((o) => { if (o.isMesh) m = o.material; }); flowing(m, d.liquid); const s = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader }; m.onBeforeCompile(s); expect(s.fragmentShader).toContain('flowGlow'); expect(s.uniforms.uFlow).toBeTruthy(); }
  });
});
