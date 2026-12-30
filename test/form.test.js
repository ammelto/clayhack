// What is made by the new shape rules (src/models/form): it is light enough to be sculpted while the game is played, and its detail never changes its outline.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { sculpted } from 'claymation/kit';
import { wornOn } from '../src/game/pack.js';
import { RANKS, rankOf } from '../src/models/late.js';
import { build, creatures, modelKey } from '../src/models/registry.js';
import { figure, toned } from '../src/models/form/figure.js';
import { strokes, round } from '../src/models/form/marks.js';
import { LEAST, rules } from '../src/models/form/rules.js';
import { ball, join, limb } from '../src/models/form/shapes.js';

const NEW = ['gnome', 'red dragon', 'blue dragon', 'mind flayer', 'master mind flayer', 'tourist:1', 'tourist:14', 'tourist:30', ...['archeologist', 'barbarian', 'cave dweller', 'healer', 'knight', 'monk', 'cleric', 'rogue', 'ranger', 'samurai', 'valkyrie', 'wizard'].flatMap((n) => [`${n}:1`, `${n}:30`]), ...['fox', 'mumak', 'hill orc', 'minotaur', 'balrog', 'arch-lich', 'baby red dragon', 'cobra', 'crocodile', 'soldier ant', 'giant bat', 'large mimic', 'fire vortex', 'black pudding', 'shark']], make = (who, more) => { const [name, level] = who.split(':'); return build({ kind: 'creature', name, letter: '?', color: 7, ...(level && { level: +level }), ...more }); }, size = (o) => { let points = 0, pieces = 0; o.traverse((m) => { if (m.isMesh) { points += m.geometry.attributes.position.count; pieces++; } }); return { points, pieces }; };
// What a model covers seen along one axis, in squares a fiftieth wide.
const shadow = (o, a, b) => { const cells = new Set(), p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh) return; const at = m.geometry.attributes.position, ix = m.geometry.index; for (let i = 0; i < ix.count; i += 3) { p.forEach((v, k) => v.fromBufferAttribute(at, ix.getX(i + k)).applyMatrix4(m.matrixWorld)); const c = p[0].clone().add(p[1]).add(p[2]).divideScalar(3); for (const v of [...p, c]) cells.add(`${Math.round(v[a] * 50)},${Math.round(v[b] * 50)}`); } }); return cells; };
const same = (a, b) => { let n = 0; for (const c of a) if (b.has(c)) n++; return n / (a.size + b.size - n); };

describe('the shape rules', () => {
  it('go from broad and thick to slim, a little at a time', () => { let was = rules(0); expect(was.wide).toBeCloseTo(1.22); expect(rules(1)).toMatchObject({ wide: 1, limb: 1 }); for (let t = 0.1; t <= 1.001; t += 0.1) { const now = rules(t); for (const k of Object.keys(now)) expect(now[k], k).toBeLessThan(was[k]); was = now; } });
  it('ask for nothing smaller than a fingertip', () => { for (const t of [0, 0.5, 1]) { expect(rules(t).stroke * 2).toBeGreaterThan(LEAST); expect(rules(t).thumb * 2).toBeGreaterThan(LEAST); } });
  it('leave out only what is too far off to matter', () => { const parts = [ball(0, 0, 0, 0.1), limb([[0.1, 0, 0, 0.05], [0.3, 0.1, 0, 0.04], [0.4, 0.3, 0, 0.03]]), ball(0.4, 0.4, 0, 0.06, 0.04, 0.05)], quick = join(0.03, ...parts), slow = join(0.03, ...parts.map((f) => (x, y, z) => f(x, y, z))); let near = 0; for (let i = 0; i < 20000; i++) { const p = [Math.sin(i) * 0.5, Math.sin(i * 1.7) * 0.5, Math.sin(i * 2.3) * 0.3], d = slow(...p); if (Math.abs(d) > 0.02) continue; near++; expect(quick(...p)).toBeCloseTo(d, 6); } expect(near).toBeGreaterThan(100); });
  it('carve into the form and never out of it', () => { const f = ball(0, 0.3, 0, 0.2), marks = strokes(f, [round([[0, 0.4], [0, 0.3], [0, 0.2]])], 0.03, 0.5); for (let i = 0; i < 4000; i++) expect(marks(Math.sin(i) * 0.3, 0.3 + Math.sin(i * 1.7) * 0.3, Math.sin(i * 2.3) * 0.3)).toBeGreaterThanOrEqual(0); expect(marks(0, 0.3, 0.2)).toBeGreaterThan(0.005); expect(marks(0, 0.3, -0.2)).toBe(0); });
  it('hang what is added in a joint from that joint, where it was made', () => { const o = figure((P) => { P.add(0xff0000, [-0.1, 0, -0.1, 0.1, 0.2, 0.1], ball(0, 0.1, 0, 0.1)); P.part('head', [0, 0.2, 0], () => P.add(0x00ff00, [-0.1, 0.15, -0.1, 0.1, 0.35, 0.1], ball(0, 0.25, 0, 0.1))); }), b = new THREE.Box3().setFromObject(o.getObjectByName('head')); expect(b.max.y).toBeCloseTo(0.35, 1); expect(b.min.y).toBeGreaterThan(0.1); });
});

describe.each(NEW)('the new %s', (name) => {
  const work = {}, tones = {}, t = performance.now(), whole = sculpted(work, () => toned(tones, () => make(name))), ms = performance.now() - t;
  it('is light enough to be made in the middle of a game', () => { const { points, pieces } = size(whole); expect(points).toBeLessThan(20000); expect(pieces).toBeLessThan(40); console.info(name, points, 'points', Math.round(ms), 'ms'); });
  it('is put together on the page out of what the worker made, without being sculpted again', () => {
    const from = {}, again = sculpted({ from: work.pieces }, () => toned({ ...from, from: tones.tones }, () => make(name))), list = (o) => { const l = []; o.traverse((m) => { if (m.isMesh) l.push(m.geometry.attributes); }); return l; };
    const a = list(whole), b = list(again); expect(b.length).toBe(a.length); b.forEach((g, i) => { expect(g.position.count).toBe(a[i].position.count); if (g.color) expect(Math.max(...g.color.array.map((v, k) => Math.abs(v - a[i].color.array[k])))).toBe(0); });
  });
  it('has the same outline fired as in play', () => { const fired = make(name, { play: false }); for (const [a, b] of [['x', 'y'], ['z', 'y'], ['x', 'z']]) expect(same(shadow(whole, a, b), shadow(fired, a, b)), a + b).toBeGreaterThan(0.9); });
  it('has two eyes of its own that can blink, and no kit eye', () => { const eyes = []; whole.traverse((o) => { if (o.userData.pupil) eyes.push(o); }); expect(eyes.length).toBe(name === 'black pudding' ? 3 : 2); });
});

// The hero is the one thing that moves along the scale, a step for each of NetHack's rank titles.
const GROWS = creatures.filter((d) => d.grows).map((d) => [].concat(d.name)[0]), TITLES = [1, 3, 6, 10, 14, 18, 22, 26, 30];
describe.each(GROWS)('the %s, who grows', (name) => {
  const ranks = TITLES.map((l) => make(`${name}:${l}`)), box = (o) => new THREE.Box3().setFromObject(o);
  it('has a shape for each rank title, and only for those', () => { const key = (level) => modelKey({ kind: 'creature', name, letter: '@', color: 15, level }); expect(TITLES.map(rankOf)).toEqual([...Array(RANKS).keys()]); expect(new Set(TITLES.map(key)).size).toBe(RANKS); for (let l = 1; l <= 30; l++) expect(key(l), l).toBe(key(TITLES[rankOf(l)])); });
  it('is never plainer than one of a lower rank', () => { const pieces = ranks.map((o) => size(o).pieces); for (let i = 1; i < RANKS; i++) expect(pieces[i], `rank ${i}`).toBeGreaterThanOrEqual(pieces[i - 1]); expect(pieces.at(-1)).toBeGreaterThan(pieces[0] + 5); });
  it('stays the same person: as tall, and a little slimmer each time', () => { const all = ranks.map(box); for (let i = 1; i < RANKS; i++) { expect(all[i].max.y).toBeCloseTo(all[0].max.y, 1); expect(all[i].max.x - all[i].min.x).toBeLessThan(all[i - 1].max.x - all[i - 1].min.x + 0.005); } });
  it('is light enough in the most that can be worn', () => {
    const thing = (n, color = 3, cls = 'armor') => ({ kind: 'object', name: n, cls, color }), most = ['cornuthaum', 'leather gloves', 'speed boots'].map((n) => thing(n)), eyes = thing('towel', 5, 'tool'), amulet = thing('x', 6, 'amulet');
    for (const level of [1, 22, 30]) for (const over of [['red dragon scale mail', 'cloak of protection'], ['ring mail', 'alchemy smock'], ['red dragon scale mail'], ['dwarvish mithril-coat'], ['ring mail'], ['robe']]) { const wears = Object.fromEntries([...most, ...over.map((n) => thing(n))].map((t) => [wornOn(t), t])); expect([level, over, size(make(`${name}:${level}`, { wears: { ...wears, eyes, amulet } })).points < 20000]).toEqual([level, over, true]); }
  }, 30000);
});
