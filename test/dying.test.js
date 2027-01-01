import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { HERO } from '../src/protocol.js';

// Every model is a plain lump, there at once: what counts here is only who can be seen, and when.
vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial()), g = spec.kind === 'terrain' ? m : new THREE.Group().add(m); g.userData.spec = spec; return g; }, want: async () => {} }));
const { Actors } = await import('../src/view/actors.js'), { Terrain } = await import('../src/view/terrain.js');

const floor = { sym: 'S_room', color: 7 }, newt = { key: 9, id: 9, name: 'newt', letter: ':', color: 3, size: 0, x: 4, y: 4 };
const corpse = { kind: 'corpse', name: 'newt', letter: ':', color: 3 }, cell = (thing = null) => ({ do: 'cell', cell: { x: 4, y: 4, terrain: floor, thing } }), die = { do: 'die', key: 9 };
function scene() {
  const stage = { scene: new THREE.Scene(), onPose: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, trail() {} };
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

describe('the death of the hero', () => {
  const me = { ...newt, key: HERO, id: HERO, name: 'archeologist', letter: '@' }, enter = [{ do: 'reset' }, cell(), { do: 'enter', who: me }];
  const start = () => { const s = scene(), told = []; s.actors.stage.dirty = false; s.actors.play([enter]); s.run(14); s.actors.slump(() => told.push('down'), () => told.push('begins')); return { ...s, told }; };
  it('begins, and says once that it is over', () => { const { run, told } = start(); run(2); expect(told).toEqual(['begins']); run(40); expect(told).toEqual(['begins', 'down']); });
  it('goes on when the whole scene is drawn again in the middle of it', () => { const { actors, run, told } = start(); run(4); actors.play([enter]); run(40); expect(told).toEqual(['begins', 'down']); expect(actors.death).not.toBe(null); });
  it('is over when they rise, and one that comes meanwhile waits for that', () => {
    const { actors, run, told } = start(); run(40); actors.rise(); run(3); actors.slump(() => told.push('again')); run(3); expect(actors.death.down).toBe(false); run(50); expect(told.at(-1)).toBe('again'); actors.rise(); run(20); expect(actors.death).toBe(null);
  });
  it('does not wait for the clay to settle after the last step, and begins from a body at rest', () => {
    const s = scene(), told = []; s.actors.play([enter]); s.run(14); s.actors.play([[{ do: 'move', key: HERO, who: { ...me, x: 5 }, from: { x: 4, y: 4 }, to: { x: 5, y: 4 } }]]); s.run(1); s.actors.slump(() => {}, () => told.push('begins')); const a = s.actors.all.get(HERO); let n = 0; while (!told.length && n < 20) { s.run(1); n++; } expect(n).toBeLessThanOrEqual(4); expect(a.group.position.x).toBe(5); expect(a.acts).toEqual([]); expect(a.limber?.on).toBeFalsy(); s.run(3); expect(a.limber?.on).toBeFalsy();
  });
  it('gives the figure back as it was sculpted', () => { const { actors, run } = start(), a = actors.all.get(HERO); let m = null; a.me.traverse((o) => { if (o.isMesh) m ||= o; }); const own = m.geometry; run(40); expect(actors.model()).not.toBe(null); actors.revive(); expect(m.geometry).toBe(own); });
});

describe('coming back to life', () => {
  it('is over before anything else of the game is seen, and then all of it is, from the start', () => {
    const { actors, run } = scene(), hero = { key: HERO, id: 1, hero: true, name: 'samurai', letter: '@', color: 15, size: 2, x: 6, y: 4 }, a = actors.all.get(9), move = (x) => [{ do: 'move', key: 9, who: { ...newt, x }, from: { x: x - 1, y: 4 }, to: { x, y: 4 } }];
    actors.play([[{ do: 'enter', who: hero }]]); run(6); actors.slump(() => {}); run(40); const { stage } = actors; stage.returns = true; actors.rise(0.3); actors.play([move(5)]); actors.play([move(6)]); run(40);
    expect(actors.death).toBe(null); expect(a.to.x).toBe(4); expect(actors.queue).toHaveLength(2); stage.returns = false; run(1); expect(a.to.x).toBe(5); expect(actors.queue).toHaveLength(1); run(12); expect(a.to.x).toBe(6); expect(a.group.position.x).toBeCloseTo(6, 1);
  });
});

describe('solid clay', () => {
  const look = (a) => { const out = []; a.group.updateMatrixWorld(true); a.group.traverse((o) => out.push(...o.matrixWorld.elements.map((v) => +v.toFixed(5)))); return JSON.stringify(out); };
  const enter = (over) => [{ do: 'enter', who: { ...newt, ...over } }];
  it('moves no more once the dream has left it, and does again when it is back', () => {
    const { actors, run } = scene(), a = actors.all.get(9), moods = (n) => { const all = new Set(); for (let i = 0; i < n; i++) { run(1); all.add(look(a)); } return all.size; };
    expect(moods(150)).toBeGreaterThan(1); actors.stage.solid = () => true; run(6); expect(moods(150)).toBe(1); actors.stage.solid = () => false; expect(moods(150)).toBeGreaterThan(1);
  });
  it('lets whoever is in the middle of something finish it', () => { const { actors, run } = scene(), a = actors.all.get(9); actors.play([[{ do: 'move', key: 9, who: { ...newt, x: 5 }, from: { x: 4, y: 4 }, to: { x: 5, y: 4 } }]]); run(1); actors.stage.solid = () => true; run(8); expect(a.group.position.x).toBeCloseTo(5, 1); expect(a.acts).toHaveLength(0); });
  it('sets down whoever floats, who goes up again afterwards', () => {
    const { actors, run } = scene(), a = actors.all.get(9); a.aloft = true; run(6); expect(a.group.position.y).toBeGreaterThan(0.2); actors.stage.solid = () => true; run(6); expect(a.group.position.y).toBeCloseTo(actors.terrain.height(4, 4)); actors.stage.solid = () => false; run(6); expect(a.group.position.y).toBeGreaterThan(0.2);
  });
  it('keeps the walls where they are, whatever the camera does', () => {
    const { actors, terrain, run } = scene(), { stage } = actors, heaved = () => JSON.stringify([terrain.near, terrain.round]), was = heaved(); stage.stands = true; stage.angle = 1.2; run(3); expect(heaved()).toBe(was); stage.stands = false; run(3); expect(heaved()).not.toBe(was);
  });
});
