import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HERO } from '../src/protocol.js';

// Every model is a plain lump, there at once: what counts here is only who can be seen, and when.
vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial()), g = spec.kind === 'terrain' ? m : new THREE.Group().add(m); g.userData.spec = spec; return g; }, want: async () => {} }));
const { Actors } = await import('../src/view/actors.js'), { Terrain } = await import('../src/view/terrain.js');

const floor = { sym: 'S_room', color: 7 }, newt = { key: 9, id: 9, name: 'newt', letter: ':', color: 3, size: 0, x: 4, y: 4 };
const corpse = { kind: 'corpse', name: 'newt', letter: ':', color: 3 }, cell = (thing = null) => ({ do: 'cell', cell: { x: 4, y: 4, terrain: floor, thing } }), die = { do: 'die', key: 9 };
function scene() {
  const stage = { scene: new THREE.Scene(), onPose: [], onView: [], onDeep: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, jab() {} };
  const terrain = new Terrain(stage), actors = new Actors(stage, terrain); let t = 0;
  const lying = () => terrain.scene.children.filter((o) => o.visible && ['corpse', 'object', 'statue'].includes(o.userData.spec?.kind)).length, bodies = () => new Set([...actors.all.values(), ...actors.leaving]).size;
  const pose = () => { t += 1 / 12; for (const f of stage.onPose) f(t); return [bodies(), lying()]; }, run = (n) => Array.from({ length: n }, pose);
  actors.play([[{ do: 'reset' }, cell(), { do: 'enter', who: newt }]]); run(6); return { actors, terrain, run, bodies, lying };
}

describe('dying', () => {
  it('shows the body or what it leaves behind, never both and never neither', () => {
    const { actors, run } = scene(); actors.play([[cell(corpse), die]]); const seen = run(12);
    for (const [body, left] of seen) expect(body + left).toBe(1); expect(seen[0]).toEqual([1, 0]); expect(seen.at(-1)).toEqual([0, 1]);
  });
  it('keeps to that when the square is drawn again half way, or the player hurries on', () => {
    const { actors, run } = scene(); actors.play([[cell(corpse), die]]); run(2); actors.play([[cell({ ...corpse, pile: true })]]);
    const seen = run(10); expect(seen[0]).toEqual([1, 0]); for (const [body, left] of seen) expect(body + left).toBe(1); expect(seen.at(-1)).toEqual([0, 1]);
  });
  it('shrinks to nothing when it leaves nothing, and hides nothing that comes later', () => {
    const { actors, run } = scene(); actors.play([[cell(), die]]); expect(run(12).at(-1)).toEqual([0, 0]); actors.play([[cell(corpse)]]); expect(run(1)).toEqual([[0, 1]]);
  });
  it('is pressed flat into the clay when it leaves nothing, and gives the shape it shares with others back untouched', () => {
    const { actors, run } = scene(), mesh = () => { let m = null; for (const a of [...actors.all.values(), ...actors.leaving]) a.group.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry' || o.isMesh && o.geometry.attributes.position.count === 24) m ||= o; }); return m; };
    const top = (m) => { const at = m.geometry.attributes.position, v = new THREE.Vector3(), ys = []; m.updateWorldMatrix(true, false); for (let i = 0; i < at.count; i++) ys.push(v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).y); return Math.max(...ys) - Math.min(...ys); }, m = mesh(), own = m.geometry, was = [...own.attributes.position.array]; actors.play([[cell(), die]]);
    const high = []; for (let i = 0; i < 12; i++) { run(1); if (mesh()) high.push(top(mesh())); } expect(high.length).toBeGreaterThan(2); expect(Math.min(...high)).toBeLessThan(0.5 * high[0]); expect(m.geometry).toBe(own); expect([...own.attributes.position.array]).toEqual(was);
  });
  it('leaves what was already next to it where it is, and puts it back in the middle afterwards', () => {
    const sword = { kind: 'object', name: 'long sword', cls: 'weapon', color: 6 }, { actors, terrain, run } = scene(), on = cell(sword); on.cell.stood = true;
    const item = () => terrain.squares.get(4 * 80 + 4).lying[0], body = () => [...actors.all.values(), ...actors.leaving][0]?.group.position;
    actors.play([[on]]); run(6); expect(item().o.position.x).toBeGreaterThan(4.2); expect(body().x).toBeLessThan(3.9); expect(body().z).toBeLessThan(3.9);
    actors.play([[cell(sword), die]]); let last = null; for (let i = 0; i < 12; i++) { const [bodies, lying] = run(1)[0]; expect(lying).toBe(1); if (bodies) { last = body().x; expect(item().o.position.x - last).toBeGreaterThan(0.4); } }
    expect(last).not.toBeNull(); expect(actors.leaving.size).toBe(0); run(3); expect(item().o.position.x).toBeCloseTo(4);
  });
  it('hides what it drops on top of that', () => {
    const { actors, run } = scene(), on = cell({ kind: 'object', name: 'long sword', cls: 'weapon', color: 6 }); on.cell.stood = true; actors.play([[on]]); run(6);
    actors.play([[cell(corpse), die]]); for (const [body, left] of run(12)) expect(body + left).toBe(1);
  });
  it('is over at once when hurried', () => { const { actors, bodies, lying } = scene(); actors.step([cell(corpse), die], true); expect([bodies(), lying()]).toEqual([0, 1]); });
  it('does not follow the hero to another level', () => { const { actors, run } = scene(); actors.play([[cell(corpse), die]]); run(2); actors.play([[{ do: 'reset' }], [cell(corpse)]]); expect(run(1)).toEqual([[0, 1]]); });
});

describe('a hand that takes somebody off the map', () => {
  it('leaves nobody behind, wherever on the stage they stood, and takes nobody else', () => {
    const { actors, terrain, run } = scene(), hero = { key: HERO, id: 1, hero: true, name: 'samurai', letter: '@', color: 15, size: 2, x: 5, y: 4 }; actors.play([[{ do: 'enter', who: hero }]]); run(6); let top = terrain.scene; while (top.parent) top = top.parent;
    const alive = () => { let n = 0; top.traverse((o) => { if (o.userData.alive) n++; }); return n; }, me = actors.all.get(HERO); expect(alive()).toBe(2);
    expect(actors.lift(HERO)).toBe(me); expect(alive()).toBe(1); expect(me.group.parent).toBeNull(); run(12); expect(alive()).toBe(1); expect([...actors.all.keys()]).toEqual([newt.key]); expect(actors.lift(HERO)).toBeNull();
  });
  it('turns into something else to the end before it is hit, unless a key is pressed', () => {
    const forming = (a) => a.acts.some((k) => k.kind === 'change'), snake = { ...newt, name: 'garter snake', letter: 'S', color: 2 }, turn = [{ do: 'change', who: snake, cause: 'magic' }], blow = [{ do: 'attack', key: 7, target: 9, hit: true }], struck = (a) => a.acts.some((k) => k.kind === 'flinch');
    const { actors, run } = scene(), a = actors.all.get(9); actors.play([turn, blow]); run(6); expect(forming(a)).toBe(true); expect(struck(a)).toBe(false); run(6); expect(forming(a)).toBe(false); expect(struck(a)).toBe(true);
    const two = scene(), b = two.actors.all.get(9); two.actors.play([turn, blow]); two.run(3); expect(forming(b)).toBe(true); two.actors.play([]); expect(forming(b)).toBe(false); expect(b.who.name).toBe('garter snake');
  });
});
