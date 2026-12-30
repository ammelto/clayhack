// A blow lands where the dent is, and a body keeps its dents when it dies.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { build, modelKey } from '../src/models/registry.js';

const made = new Map(), get = (spec) => { const key = modelKey(spec); if (!made.has(key)) made.set(key, build(spec)); return made.get(key); };
vi.mock('../src/models/shelf.js', () => ({ keyOf: (s) => modelKey(s), get: (s) => get(s), want: async (s) => get(s), busy: () => 0 }));
const { Actors } = await import('../src/view/actors.js'), { Terrain } = await import('../src/view/terrain.js'), { aim, markOf } = await import('../src/view/aim.js'), { STYLES } = await import('../src/view/moves.js');
const { KINDS, clayOf, dent, heal, pointsOf } = await import('../src/models/bodies/dented.js');

const FOES = [['newt', ':', 0], ['jackal', 'd', 1], ['gnome', 'G', 1], ['hill orc', 'o', 2], ['acid blob', 'b', 0], ['stone giant', 'H', 4]], floor = { sym: 'S_room', color: 7 };
const shape = (o) => pointsOf(o), meshes = (o) => clayOf(o).map(({ o: m, to }) => { const a = m.geometry.attributes.position, p = new THREE.Vector3(), l = []; for (let i = 0; i < a.count; i++) l.push(...p.fromBufferAttribute(a, i).applyMatrix4(to)); return l; }), moved = (a, b) => { let most = 0; const now = meshes(b); meshes(a).forEach((l, k) => { for (let i = 0; i < l.length; i++) most = Math.max(most, Math.abs(l[i] - now[k][i])); }); return most; };      // the clay that was there first comes first
function scene([name, letter, size] = FOES[3], weapon = 'long sword') {
  const stage = { scene: new THREE.Scene(), onPose: [], onView: [], onDeep: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, jab() {} }, terrain = new Terrain(stage), actors = new Actors(stage, terrain); let t = 0;
  const run = (n = 1) => { for (let i = 0; i < n; i++) { t += 1 / 12; for (const f of stage.onPose) f(t); } }, foe = { key: 9, id: 9, name, letter, color: 3, size, x: 5, y: 4, fights: [254], moves: 'feet' }, hero = { key: 1, id: 1, hero: true, name: 'valkyrie', letter: '@', color: 7, size: 2, x: 4, y: 4, fights: [254], moves: 'feet' };
  const cell = (x, thing = null, stood) => ({ do: 'cell', cell: { x, y: 4, terrain: floor, thing, ...(stood && { stood }) } }), corpse = { kind: 'corpse', name, letter, color: 3, size };
  actors.play([[{ do: 'reset', place: 1 }, { do: 'gear', gear: { flags: [], worn: { weapon: weapon && { kind: 'object', name: weapon, cls: 'weapon', color: 6 } } } }, cell(4, null, true), cell(5, null, true), { do: 'enter', who: hero }, { do: 'enter', who: foe }]]); run(8);
  const hit = { do: 'attack', key: 1, target: 9, hit: true }, die = [cell(5, corpse), { do: 'die', key: 9 }], lying = () => terrain.squares.get(4 * 80 + 5)?.props.find((o) => o.getObjectByName('lying')); return { stage, terrain, actors, run, foe, hero, cell, corpse, hit, die, lying };
}

describe('a dent', () => {
  it('goes in the way it was struck, on every kind of body, and leaves the others of its kind alone', () => {
    for (const [name, letter] of FOES) for (const kind of Object.keys(KINDS)) {
      const spec = { kind: 'creature', name, letter, color: 3 }, whole = get(spec), was = shape(whole), o = whole.clone(), hit = dent(o, { at: [0, 0.2, 0], way: [0, 0, -1], kind, r: 0.12, deep: 0.06 }); expect(hit, name).not.toBeNull();
      let most = 0, bad = 0; o.traverse((m) => { if (m.isMesh) for (const a of [m.geometry.attributes.position, m.geometry.attributes.normal]) for (const v of a.array) if (!Number.isFinite(v)) bad++; }); const now = shape(o); expect(bad).toBe(0); expect(now.length).toBeGreaterThan(was.length); most = moved(whole, o); expect(most, `${name} ${kind}`).toBeGreaterThan(0.004); expect(most).toBeLessThan(0.12); expect(shape(whole)).toEqual(was); heal(o);
    }
  });
  it('tears no seam open: what was closed stays closed', () => {
    const g = new THREE.IcosahedronGeometry(0.3, 3), p = g.attributes.position, seen = new Map(), at = [], index = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(5)).join(); if (!seen.has(k)) { seen.set(k, at.length / 3); at.push(p.getX(i), p.getY(i), p.getZ(i)); } index.push(seen.get(k)); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); s.setIndex(index); s.computeVertexNormals(); const o = new THREE.Group().add(new THREE.Mesh(s, new THREE.MeshBasicMaterial())); for (const kind of Object.keys(KINDS)) dent(o, { at: [0, 0, 0], way: [0, -0.6, -0.8], kind, r: 0.12, deep: 0.06 });
    const i = o.children[0].geometry.index.array, edges = new Map(); expect(i.length).toBeGreaterThan(index.length); for (let k = 0; k < i.length; k += 3) for (const [a, b] of [[i[k], i[k + 1]], [i[k + 1], i[k + 2]], [i[k + 2], i[k]]]) edges.set(`${a},${b}`, (edges.get(`${a},${b}`) || 0) + 1); for (const [k, n] of edges) { expect(n).toBe(1); expect(edges.has(k.split(',').reverse().join())).toBe(true); }
  });
  it('suits what made it', () => { expect([markOf('chop', 'long sword'), markOf('chop', 'mace'), markOf('thrust', 'spear'), markOf('punch'), markOf('bite'), markOf('rake'), markOf('butt')]).toEqual(['cut', 'dent', 'stab', 'dent', 'teeth', 'claws', 'dent']); });
});

describe('a blow', () => {
  it('has the point of the blade on the spot as it lands', () => {
    for (const foe of FOES) for (const weapon of ['long sword', 'two-handed sword', 'mace', 'spear', 'elven spear', 'orcish spear', 'dwarvish spear', 'silver spear', 'javelin', 'trident', 'partisan', 'ranseur', 'spetum', 'halberd', 'lance']) {
      const { actors, stage, run, hit } = scene(foe, weapon); actors.play([[hit]]); const a = actors.all.get(1); let near = Infinity, short = 1; for (let i = 0; i < 7; i++) {
        run(); const spot = a.acts.find((k) => k.kind === 'attack')?.hit?.aim?.spot; if (!spot) continue; short = a.acts.find((k) => k.kind === 'attack').hit.aim.fix.short; stage.scene.updateMatrixWorld(true); const held = a.me.getObjectByName('weapon'); held.traverse((m) => { if (!m.isMesh) return; const p = new THREE.Vector3(), at = m.geometry.attributes.position; for (let k = 0; k < at.count; k++) near = Math.min(near, p.fromBufferAttribute(at, k).applyMatrix4(m.matrixWorld).distanceTo(spot)); }); }
      expect(near, `${weapon} on ${foe[0]}`).toBeLessThan(0.16); expect(short, `${weapon} on ${foe[0]}`).toBeLessThan(0.05);      // there are few points along a blade to go by
    }
  });
  it('can be aimed in every style, by anyone and by nobody', () => {
    const { actors } = scene(), on = actors.all.get(9).poise({ x: 5, y: 0, z: 4 }), by = actors.all.get(1).poise({ x: 4, y: 0, z: 4 }), ok = (r) => [...r.blow.at, ...r.blow.way, ...r.blow.along, r.blow.r, r.blow.deep, ...r.spot.toArray(), ...(r.fix ? [r.fix.reach, ...(r.fix.turn?.toArray() || [])] : [])].every(Number.isFinite);
    for (const style of STYLES) for (const [dx, dy] of [[1, 0], [-1, 1], [0, 0]]) for (const from of [by, null]) { const r = aim({ by: from, on, dx, dy, style, side: -1, n: 3 }); expect(ok(r), style).toBe(true); if (r.fix) expect(Math.abs(r.fix.reach)).toBeLessThan(0.51); }
  });
});

describe('dying of it', () => {
  it('ends just as the corpse lies, dents and all', () => {
    for (const foe of FOES) {
      const { actors, stage, run, hit, die, lying } = scene(foe), a = actors.all.get(9); actors.play([[hit], [hit]]); run(14); expect(a.blows.length, foe[0]).toBe(2); actors.play([die]); let last = null; for (let i = 0; i < 14 && actors.leaving.size; i++) { stage.scene.updateMatrixWorld(true); last = a.me && a.fallen ? { points: shape(a.me), m: a.me.matrixWorld.clone(), down: a.down } : last; run(); }
      expect(last.down).toBe(1); const body = lying(); stage.scene.updateMatrixWorld(true); expect(body.visible).toBe(true); const dead = body.getObjectByName('lying').children[0], now = shape(dead); expect(now.length).toBe(last.points.length);
      const p = new THREE.Vector3(), q = new THREE.Vector3(); let far = 0; for (let i = 0; i < now.length; i += 3) far = Math.max(far, p.fromArray(now, i).applyMatrix4(dead.matrixWorld).distanceTo(q.fromArray(last.points, i).applyMatrix4(last.m))); expect(far, foe[0]).toBeLessThan(0.025);
    }
  });
  it('is remembered when they go out of sight, and with their corpse when the hero comes back to the level', () => {
    const { actors, terrain, run, foe, cell, corpse, hit, die, lying } = scene(); actors.play([[hit]]); run(8); actors.play([[{ do: 'exit', key: 9 }]]); run(); actors.play([[{ do: 'enter', who: foe }]]); run(); expect(actors.all.get(9).blows.length).toBe(1); expect(shape(actors.all.get(9).me).length).toBeGreaterThan(shape(actors.all.get(9).whole).length);
    actors.play([die]); run(12); const n = shape(lying().getObjectByName('lying').children[0]).length; actors.play([[{ do: 'reset', place: 2 }], [cell(5, corpse)]]); run(); expect(lying().userData.dented).toBeFalsy(); actors.play([[{ do: 'reset', place: 1 }], [cell(5, corpse)]]); run(); expect(shape(lying().getObjectByName('lying').children[0]).length).toBe(n); terrain.memory.forget(); expect(terrain.memory.body(4 * 80 + 5, foe.name)).toBeNull();
  });
  it('keeps every dent when the player hurries on', () => { const { actors, hit, die, lying } = scene(); actors.step([hit], true); actors.step([hit], true); actors.step(die, true); expect(actors.leaving.size).toBe(0); expect(lying().visible).toBe(true); expect(lying().userData.dented).toBe(true); });
  it('leaves a mark in the floor only when it leaves no body', () => { for (const left of [true, false]) { const { actors, terrain, run, cell, die } = scene(); actors.play([left ? die : [cell(5), { do: 'die', key: 9 }]]); run(13); expect(actors.leaving.size).toBe(0); expect(terrain.memory.marks.some((m) => m.kind === 'smear')).toBe(!left); } });
  it('does not dent the hero', () => { const { actors, run } = scene(); actors.play([[{ do: 'attack', key: 9, target: 1, hit: true }]]); run(8); expect(actors.all.get(1).blows).toEqual([]); });
});

describe('a corpse that is picked up', () => {
  it('leaves the floor the way it lay there, with its dents', () => {
    const { actors, run, cell, corpse, hit, die, lying, terrain } = scene(); actors.play([[hit]]); run(10); actors.play([die]); run(20); const was = lying(), shaped = shape(was.getObjectByName('lying')), { y } = was.rotation, size = was.scale.x; expect(terrain.memory.body(4 * 80 + 5, corpse.name).blows.length).toBeGreaterThan(0);
    actors.play([[{ do: 'move', key: 1, who: actors.all.get(1).who, from: { x: 4, y: 4 }, to: { x: 5, y: 4 } }]]); run(12);
    actors.play([[{ do: 'pickup', key: 1, x: 5, y: 4, thing: corpse }, cell(5, null, true)]]); const [p] = actors.pockets, [it] = p.items; expect(it.o.rotation.y).toBeCloseTo(y); expect(it.o.scale.x).toBeCloseTo(size); const now = shape(it.o.getObjectByName('lying')); expect(now.length).toBe(shaped.length); expect(Math.max(...now.map((v, i) => Math.abs(v - shaped[i])))).toBeLessThan(1e-5);
    expect(now.length).toBeGreaterThan(shape(get(corpse).getObjectByName('lying')).length); run(30); expect(actors.pockets.size).toBe(0); expect(it.o.parent).toBeNull();
  });
});
