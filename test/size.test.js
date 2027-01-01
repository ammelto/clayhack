// What all sizes are anchored on (size.js): a slab that one person can carry, and a finished piece that is small after a short game and massive after a long one. Lengths are those of the workshop, in cm.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HERO, MINI, REAL } from '../src/view/size.js';
import { SIZE, SQUARE } from '../src/view/tablet.js';
import { GAMES, dungeon } from './dungeon.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ??= class { postMessage() {} terminate() {} };
vi.mock('../src/view/plaque.js', async (real) => ({ ...(await real()), plaque: () => new THREE.Mesh() }));
const CM = 15.4, CLAY = 1.8;      // CM: how long 1 is in the workshop. CLAY: what a cubic centimetre of it weighs when it is wet, in grams

describe('the one scale of everything', () => {
  it('has one number in it', () => { expect(MINI * HERO).toBe(1); expect(REAL).toBe(MINI * SQUARE); });
  it('has slabs that one person can lift and carry by themselves', () => {
    const cm = (a, b) => ((b - a) / REAL) * CM, w = cm(SIZE.x0, SIZE.x1), h = cm(SIZE.y0, SIZE.y1), d = cm(SIZE.z0, SIZE.z1); expect(w).toBeGreaterThan(80); expect(w).toBeLessThan(140); expect(d).toBeLessThan(45); expect((w * h * d * CLAY) / 1000).toBeLessThan(32);      // and that is with its walls as if they were solid all over
 
  });
  it('makes a piece out of a short game that fits on a tray, and out of a long one that fills a large table', async () => {
    const { View } = await import('../src/view/sculpture/view.js'), stage = () => ({ dirty: false, onPose: [], lend() {}, renderer: { domElement: { clientWidth: 900, clientHeight: 600 } } });
    const wide = {}; for (const name of ['short', 'middle', 'whole']) { const v = new View(stage()), g = dungeon(GAMES[name]); v.open({ m: g.m, atlas: g.atlas }); const { box, plan } = v.trophy, s = box.getSize(new THREE.Vector3()), k = CM / (plan.big * MINI); wide[name] = [s.x * k, s.z * k].sort((a, b) => b - a); v.close(); }
    expect(wide.short[0]).toBeLessThan(60); expect(wide.middle[0]).toBeGreaterThan(wide.short[0] * 1.4); expect(wide.middle[0]).toBeLessThan(145); expect(wide.whole[0]).toBeGreaterThan(180); expect(wide.whole[0]).toBeLessThan(260); expect(wide.whole[1]).toBeLessThan(170);
  }, 60000);
});
