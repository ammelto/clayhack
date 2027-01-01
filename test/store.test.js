// The storeroom, and the way through the finished pieces: everything that was ever made is there once, on a board that holds it, and nobody gets lost. See agents 41.02.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { dice } from './dungeon.js';
import { boxer, called, together } from './placed.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ??= class { postMessage() {} terminate() {} };
vi.mock('../src/view/plaque.js', () => ({ plaque: () => new THREE.Object3D(), wipe() {} }));
const { BAY, Store, stored, storeOf } = await import('../src/view/store.js'), { TitleSet } = await import('../src/view/title.js'), { WALL, labelOf, older, latest, prideAt } = await import('../src/view/whoops.js'), { roundOf } = await import('../src/view/classroom.js'), { shackRound } = await import('../src/view/shed.js'), K = await import('../src/view/keeps.js');
const piece = (i, size = [1.4, 0.4, 1]) => ({ id: `p${i}`, who: 'wizard', fate: 'burst', name: 'Clay', points: 1234, end: 'killed by a newt', size }), many = (n, r = dice(3)) => Array.from({ length: n }, (_, i) => piece(i, r() < 0.7 ? [1 + r(), 0.3 + 0.3 * r(), 1 + r()] : [2 + 5.9 * r(), 0.4 + 0.5 * r(), 1.5 + 2.9 * r()]));
const boxOf = (s) => new THREE.Box3(new THREE.Vector3(s.x - s.size.w / 2 - 20 * s.bay, s.y, s.z - s.size.d / 2), new THREE.Vector3(s.x + s.size.w / 2 - 20 * s.bay, s.y + s.size.h, s.z + s.size.d / 2));

describe('the storeroom', () => {
  it('has all of them but the newest, each once, from the newest to the oldest, on a board that holds it, and none in another', () => {
    for (let n = 0; n < 30; n++) { const all = many(100, dice(n + 1)), out = stored(all); expect(out.map((s) => s.p.id)).toEqual(older(all).map((p) => p.id)); expect(out.map((s) => s.p.id)).not.toContain(latest(all).id); let bay = 0; const boxes = out.map(boxOf);
      out.forEach((s, i) => { expect(s.bay === bay || s.bay === bay + 1).toBe(true); bay = s.bay; expect(Math.abs(s.x)).toBeLessThan(BAY.w / 2); expect(s.z).toBeLessThan(WALL + BAY.d); expect(boxes[i].min.z).toBeGreaterThan(0.3); expect(s.size.h).toBeLessThan(s.roof); for (let j = i + 1; j < out.length && out[j].bay === s.bay; j++) expect(boxes[i].intersectsBox(boxes[j])).toBe(false); }); }
    expect(stored([])).toEqual([]); expect(stored([piece(1), { who: 'knight' }])).toEqual([]);
  });
  it('is a room with place for more, in which nothing is in the way of anything', async () => {
    const box = await boxer(); for (const step of [1, 3, 6]) for (const n of [1, 9, 60]) { const all = many(n), room = storeOf(step, -9.5, all, [{ points: 12345, name: 'Clay' }]), bays = room.things.filter((t) => /^hall/.test(t.goes)); expect(bays.length).toBeGreaterThanOrEqual(2); expect(room.x1).toBeLessThan(-9.5); const boxes = room.things.filter((t) => t.make !== 'bulb' && t.make !== 'pier').map((t) => [called(t), box(t), t]), bad = [];
      boxes.forEach(([a, p, t], i) => { if (p.min.x < room.x0 || p.max.x > room.x1) bad.push(a); for (const [b, q, u] of boxes.slice(i + 1)) if (!together(t, u) && p.clone().expandByScalar(-0.1).intersectsBox(q)) bad.push(`${a} and ${b} ${p.min.x.toFixed(1)}..${p.max.x.toFixed(1)} ${q.min.x.toFixed(1)}..${q.max.x.toFixed(1)}`); }); expect(bad, `${step} ${n}`).toEqual([]); }
  });
  it('only has what is near out of the browser, and puts it away again', async () => {
    const asked = [], scene = new THREE.Scene(); K.comesFrom(async (id) => { asked.push(id); return null; }); const all = many(100), store = new Store(scene, () => {}); store.raise(6, -12.5, all, []); expect(store.bays).toBeGreaterThan(4); store.near(0); await null; const near = store.slots.filter((s) => s.bay < 2).length; expect(asked.length).toBe(near); expect(store.out.size).toBe(near); store.near(4); expect([...store.out.keys()].every((id) => Math.abs(store.slot(id).bay - 4) < 2)).toBe(true); store.clear(); expect([store.out.size, store.g.children.length, store.key]).toEqual([0, 0, null]);
  });
  it('tells on a label who it was and how it went, and no more than is known', () => { expect(labelOf(piece(1)).map((l) => l.text)).toEqual(['Clay, Wizard', '1,234 points', 'killed by a newt']); expect(labelOf({ who: 'cleric', xl: 3 }).map((l) => l.text)).toEqual(['Priest', 'level 3']); expect(labelOf({ ...piece(1), end: 'killed by a hallucinogen-distorted gnome lord, while sleeping off a potion' }).length).toBeLessThanOrEqual(4); });
});

describe('the way through them', () => {
  const title = (all, home = 6, aspect = 1.6) => { const t = Object.assign(Object.create(TitleSet.prototype), { stage: { camera: new THREE.PerspectiveCamera(30, aspect), calm: true, renderer: { domElement: { clientWidth: 1000, clientHeight: 600 } } }, yonder: { camera: new THREE.PerspectiveCamera(30, aspect, 0.04, 70) }, small: false, under: 0, beside: 0, on: true, seat: null, made: all, home, scores: () => [{ points: 5, name: 'Clay' }], changed() {}, now: { far: { room: home < 6 ? shackRound(home, false, all) : roundOf(all), things: [] }, set: { things: [] }, letters: 0 } }); t.store = new Store(new THREE.Scene(), () => {}); return t; };
  it('goes from the rack to the stand, and on along the shelves, and back again', () => {
    for (const home of [1, 2, 3, 4, 5, 6]) { const t = title(many(60), home); expect(t.beyond(1)).toBe(undefined); expect(t.beyond(-1)).toBe('pride'); t.visit('pride'); expect(t.beyond(1)).toBe(null); let n = 0; for (let to; (to = t.beyond(-1)); n++) { expect(to).toBe(`hall${n}`); expect(t.visit(to)).toBe(true); expect(Object.values(t.at).every(Number.isFinite)).toBe(true); } expect(n).toBe(t.store.bays); expect(n).toBeGreaterThan(2); expect(t.visit(`hall${n}`)).toBe(false); }
  });
  it('goes from one piece to the next, older ones to the left, and always back to where it is kept', () => { const all = many(12), t = title(all); t.visit('pride'); t.visit('piece:p11'); expect(t.beyond(1)).toBe(undefined); for (let i = 10; i >= 0; i--) { const to = t.beyond(-1); expect(to).toBe(`piece:p${i}`); t.visit(to); expect(t.homeOf(`p${i}`)).toMatch(/^hall\d/); } expect(t.beyond(-1)).toBe(undefined); expect(t.homeOf('p11')).toBe('pride'); });
  it('leads from the newest one on to all the others, and from one of those back to its shelf', () => { const t = title(many(12)); t.goesTo = () => null; t.visit('pride'); expect(t.leads(900, 300)).toBe(null); expect(t.leads(40, 300)).toBe('hall0'); t.goesTo = () => 'piece:p11'; expect(t.leads(500, 300)).toBe('piece:p11'); t.visit('piece:p11'); expect(t.leads(500, 300)).toBe('hall0'); t.goesTo = () => null; expect(t.leads(500, 300)).toBe('hall0'); t.visit('piece:p4'); expect(t.leads(500, 300)).toBe(t.homeOf('p4')); t.visit('hall0'); expect(t.leads(1, 1)).toBe(null); t.goesTo = () => 'scores'; expect(t.leads(1, 1)).toBe('scores'); });
  it('has nowhere to go without a piece', () => { const t = title([{ who: 'knight' }]); expect(t.visit('pride')).toBe(false); expect(t.beyond(-1)).toBe(undefined); });
  it('shows all of each piece, whatever the window, with nothing of the board above it in the way', () => {
    for (const aspect of [1.6, 0.66, 2.3]) for (const home of [1, 6]) { const all = many(40), t = title(all, home, aspect); t.visit('pride'); for (const p of all) { t.visit(`piece:${p.id}`); const s = t.store.slot(p.id), at = s || prideAt(home, all), x = s ? s.x : at.at.x, z = s ? s.z : at.at.z, v = t.sight(t.seat), { far } = v, c = new THREE.PerspectiveCamera(30, aspect, 0.01, 200); c.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.tilt) * far, v.y + Math.sin(v.tilt) * far, v.z + Math.cos(v.yaw) * Math.cos(v.tilt) * far); c.lookAt(v.x, v.y, v.z); c.updateMatrixWorld();
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = new THREE.Vector3(x + (a * at.size.w) / 2, at.y, z + (b * at.size.d) / 2), seen = q.clone().project(c); expect(Math.max(Math.abs(seen.x), Math.abs(seen.y)), `${p.id} ${aspect}`).toBeLessThan(1); if (s && s.roof < 9) { const f = (WALL + BAY.d - q.z) / (c.position.z - q.z); if (f > 0) expect(q.y + f * (c.position.y - q.y), `${p.id} ${aspect}`).toBeLessThan(s.y + s.roof + 0.05); } } } }
  });
});
