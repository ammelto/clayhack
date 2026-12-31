// What stands on the slab gets out of the way of a camera right behind the hero (before in view/crew.js). The camera itself is in orbit.test.js and moves.test.js.
import { describe, expect, it } from 'vitest';

globalThis.Worker ??= class { postMessage() {} addEventListener() {} terminate() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { Crew } = await import('../src/view/crew.js'), Q = Math.PI / 2;
const hides = (angle, close = 1) => Crew.prototype.before.call({ stage: { close, angle, goal: { x: 20, z: 10 }, back: 0.33 } });

describe('what stands between the camera and the hero', () => {
  it('is pressed flat, on whichever side the camera is', () => { for (const [a, x, z] of [[0, 0, 1], [Q, 1, 0], [2 * Q, 0, -1], [-Q, -1, 0]]) { const f = hides(a); for (const far of [1, 2, 3.5]) { expect(f(20 + x * far, 10 + z * far, 0.4), `${a} ${far}`).toBe(true); expect(f(20 - x * far, 10 - z * far, 0.4), `${a} ${far}`).toBe(false); } } });
  it('is not what stands beside them, or behind the camera', () => { const f = hides(0); expect(f(22.5, 12, 0.4)).toBe(false); expect(f(17.5, 12, 0.4)).toBe(false); expect(f(20, 16, 0.4)).toBe(false); expect(f(21.2, 12, 1)).toBe(true); });
  it('is left alone from anywhere further off', () => { for (const close of [0, 0.3, 0.5]) expect(hides(0, close)).toBeNull(); });
});
