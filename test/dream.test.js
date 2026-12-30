// The light of the imagination (view/dream.js): there while the game is played, and gone wherever things are real.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Dream, FALL, LAMP, duskOf } from '../src/view/dream.js';
import { THEME_NAMES, themeFor } from '../src/view/themes.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { Passage } = await import('../src/view/passage.js'), { TitleSet } = await import('../src/view/title.js'), { View } = await import('../src/view/sculpture/view.js');
const nights = [...new Set(THEME_NAMES.map((n) => themeFor(n, n).night).filter((n) => n !== undefined))];
describe('the light of the imagination', () => {
  it('costs nothing when it is off, and comes and goes little by little', () => {
    const d = new Dream(); expect(d.enabled).toBe(false); expect(d.toward(0, 1)).toBe(false); let t = 0, was = 0; while (d.toward(1, 1 / 12)) { t += 1 / 12; expect(d.enabled).toBe(true); expect(d.amount).toBeGreaterThan(was); expect(d.amount - was).toBeLessThan(0.12); was = d.amount; }
    expect(d.amount).toBe(1); expect(t).toBeCloseTo(FALL, 0); while (d.toward(0, 1 / 12)); expect(d.amount).toBe(0); expect(d.enabled).toBe(false);
  });
  it('is there or gone at once when it has to be', () => { const d = new Dream(); expect(d.toward(1, 0, true)).toBe(true); expect(d.amount).toBe(1); d.toward(0, 0, true); expect(d.enabled).toBe(false); });
  it('goes on the stairs as the camera draws back, and is not in the class or on the sculpture', () => {
    const p = new Passage({}, {}, {}), at = (far) => { Object.assign(p, { on: true, far }); return p.dream; }; expect(p.dream).toBe(1); expect(at(0)).toBe(1); expect(at(0.3)).toBeLessThan(0.6); for (const far of [0.65, 0.8, 1]) expect(at(far)).toBe(0);
    for (const real of [TitleSet, View]) expect('dream' in real.prototype).toBe(false);
  });
  it('has a dusk of its own for every place, which is about as bright in all of them and never grey', () => {
    expect(nights.length).toBeGreaterThan(3); for (const n of [...nights, 0x000000]) { const c = duskOf(n), light = 0.3 * c.r + 0.5 * c.g + 0.2 * c.b, hsl = {}; expect(light).toBeCloseTo(0.5, 5); c.clone().multiplyScalar(0.5).getHSL(hsl); expect(hsl.s).toBeGreaterThan(0.1); }
  });
  it('tints by taking light away and never by adding any, so that the marks in light clay are not lost', () => {
    const d = new Dream(), u = d.look.uniforms; expect(LAMP).toBeLessThanOrEqual(0.1); for (const how of [{}, { wet: true }, { day: true }, { blind: true }, { dizzy: true }, { first: true }]) { d.air(how); expect(Math.max(...u.uLamp.value.toArray())).toBeLessThanOrEqual(1); }
    d.air({}); expect(u.uGlow.value).toBeLessThanOrEqual(0.3); expect(d.look.fragmentShader).toMatch(/c \*= clamp\(pow\([^;]*, 1\.0\);/);
  });
  it('minds how it is with the hero', () => {
    const d = new Dream(), u = d.look.uniforms, now = (how) => { d.air(how); return { glow: u.uGlow.value, mist: u.uMist.value, pool: u.uPool.value, lamp: u.uLamp.value.clone() }; }, plain = now({});
    expect(now({ blind: true }).glow).toBeLessThan(plain.glow); expect(now({ dizzy: true }).glow).toBeGreaterThan(plain.glow); expect(now({ first: true }).pool).toBeLessThan(plain.pool); expect(now({ first: true }).mist).toBeLessThan(plain.mist); expect(plain.lamp.r).toBeGreaterThan(plain.lamp.b); const wet = now({ wet: true }).lamp; expect(wet.b).toBeGreaterThan(wet.r);
    for (const c of [u.uShade.value, u.uHaze.value]) expect(c).toBeInstanceOf(THREE.Color);
  });
});
