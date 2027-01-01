// How a game begins: the tweezers lift the hero out of the box, and set them down on the level (src/view/setting.js).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HERO } from '../src/protocol.js';

const kept = new Map(); vi.mock('../src/models/shelf.js', async () => { const { build, modelKey } = await import('../src/models/registry.js'), get = (spec) => { const k = modelKey(spec); if (!kept.has(k)) kept.set(k, build(spec)); return kept.get(k); }; return { get, keyOf: modelKey, want: async (s) => get(s), busy: () => 0 }; });
let S; beforeAll(async () => { globalThis.document ||= { hidden: false }; S = await import('../src/view/setting.js'); }, 60000);
const body = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial()); g.add(m); return g; };
// A stage, a title with one hero in its box, and a level with the same hero on it.
function scene() {
  const on = [], stage = { onPose: on, scene: new THREE.Scene(), renderer: { toneMappingExposure: 1 }, angle: 0, calm: false }, root = new THREE.Group(), o = body(); stage.scene.add(root); o.position.set(3, 0.35, 2); o.rotation.y = -0.1; o.scale.setScalar(1.4); root.add(o);
  const title = { on: true, veiled: false, heroes: [{ o, size: 1.4 }], root, seat: 0, trip: null, go() {} }, told = [], a = { me: true, who: {}, body: body(), group: new THREE.Group(), formed: () => told.push('formed'), settle: () => told.push('settled') }; a.group.position.set(5, 0, 4);
  const clone = a.body.clone.bind(a.body); a.body.clone = (...l) => { told.push('copied'); return clone(...l); }; const actors = { all: new Map([[HERO, a]]), hidden: null, finish() { told.push('finished'); } };
  return { stage, title, actors, o, told, set: new S.Setting(stage, title, actors), play(from, to) { for (let t = from; t <= to; t += 1 / 24) for (const f of on) f(t); } };
}
const long = (f) => { for (let t = 0; t < 10; t += 0.01) if (f(t).over) return t; return Infinity; };

describe('the beginning of a game', () => {
  it('goes up out of the box only once the tweezers hold, and lets go only once the hero stands', () => {
    for (let t = 0; t < 4; t += 0.01) { const a = S.lifting(t), b = S.lowering(t); if (a.up > 0) expect([a.off, a.nip]).toEqual([0, 1]); if (b.up > 0) expect([b.off, b.nip]).toEqual([0, 1]); if (b.off > 0) expect(b.nip).toBe(0); }
    expect([S.lifting(0).off, S.lifting(0).up, S.lifting(0).dark]).toEqual([1, 0, 0]); expect([S.lifting(5).up, S.lifting(5).dark]).toEqual([1, 1]); expect([S.lowering(0).up, S.lowering(0).dark]).toEqual([1, 1]); expect([S.lowering(5).up, S.lowering(5).off, S.lowering(5).dark]).toEqual([0, 1, 0]);
  });
  it('is soon over', () => expect(long(S.lifting) + long(S.lowering)).toBeLessThan(4));
  it('puts the hero back in the box as they were, and the light with them, so that the title is whole when one comes back to it', async () => {
    const s = scene(), at = JSON.stringify([s.o.position, s.o.rotation, s.o.scale]); let up = 0; expect(s.set.lift(0, { up: () => up++ })).toBe(true); s.play(0, 1); expect(s.o.position.y).toBeGreaterThan(0.36); s.play(1, 3); expect(up).toBe(1); expect(JSON.stringify([s.o.position, s.o.rotation, s.o.scale])).toBe(at);
    s.set.stop(); expect([s.stage.renderer.toneMappingExposure, s.actors.hidden, s.set.on]).toEqual([1, null, false]);
  });
  it('sets down a copy of the hero who has been kneaded already, as their clay is only on loan until then, and hides the real one meanwhile', async () => {
    const s = scene(); let done = 0; s.set.lift(0, { up() {} }); s.play(0, 3); await s.set.put(() => done++); expect(s.told.indexOf('settled')).toBeGreaterThan(-1); expect(s.told.indexOf('copied')).toBeGreaterThan(s.told.indexOf('settled')); expect(s.actors.hidden.has(HERO)).toBe(true); const many = s.stage.scene.children.length; s.play(10, 13); expect([done, s.actors.hidden, s.stage.renderer.toneMappingExposure]).toEqual([1, null, 1]); expect(s.stage.scene.children.length).toBeLessThan(many);
  });
  it('is over at once when a key is pressed, whichever part of it is being played', async () => {
    const s = scene(); let up = 0, done = 0; s.set.lift(0, { up: () => up++ }); s.play(0, 0.3); s.set.skip(); s.play(0.3, 0.4); expect(up).toBe(1); await s.set.put(() => done++); expect([done, s.set.on, s.actors.hidden]).toEqual([1, false, null]);
    const r = scene(); r.set.lift(0, { up() {} }); r.play(0, 3); await r.set.put(() => done++); r.play(5, 5.2); r.set.skip(); r.play(5.3, 5.4); expect([done, r.set.on, r.actors.hidden]).toEqual([2, false, null]);
  });
  it('is left out where nothing is to move, or there is nobody in the box', () => { const s = scene(); s.stage.calm = true; expect(s.set.lift(0, {})).toBe(false); s.stage.calm = false; expect(s.set.lift(4, {})).toBe(false); });
});
