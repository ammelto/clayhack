// How everybody gets from one square to the next (view/gaits.js), and how their clay bends for it (view/limber.js). All of it is only for show.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { monsters } from '../src/engine/glyphs.js';
import { build } from '../src/models/registry.js';
import { dent } from '../src/models/bodies/dented.js';
import { Legs } from '../src/view/feet.js';
import { GAIT_NAMES, POSES, RATE, SETTLES, gaitFor, learning, learnt, plain, step } from '../src/view/gaits.js';
import { MOST, Limber, bent, measure, rowed } from '../src/view/limber.js';

const of = (name, has) => gaitFor(monsters.find((m) => m.name === name), has), people = { legs: true, arms: true }, flat = (v) => (typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : []), model = (name) => build({ kind: 'creature', name, letter: 'x', color: 7 });
const seen = Array.from({ length: POSES + SETTLES }, (_, i) => i + 0.5);      // the poses that are really shown

describe('a gait', () => {
  it('there is for every monster, and one that suits it', () => {
    for (const m of monsters) for (const has of [{}, people, { arms: true }]) expect(GAIT_NAMES, m.name).toContain(gaitFor(m, has));
    expect(['jackal', 'kitten', 'sewer rat', 'horse', 'mumak', 'newt', 'giant ant', 'cockatrice'].map((n) => of(n))).toEqual(['bound', 'pounce', 'scurry', 'canter', 'plod', 'waddle', 'skitter', 'strut']);
    expect(['cobra', 'acid blob', 'giant eel', 'long worm'].map((n) => of(n))).toEqual(['slither', 'ooze', 'swim', 'slither']); expect(['bat', 'killer bee', 'red dragon', 'ghost', 'dust vortex', 'fog cloud'].map((n) => of(n))).toEqual(['flutter', 'buzz', 'soar', 'drift', 'whirl', 'drift']);
    expect(['hill orc', 'hill giant', 'human zombie', 'leprechaun'].map((n) => of(n, people))).toEqual(['walk', 'stomp', 'shamble', 'skip']);
  });
  it('is that of somebody with legs for a hero, rocks along under a robe, and hops for a letter', () => { const who = { name: 'human', letter: '@', size: 2, moves: 'feet' }; expect(gaitFor(who, people)).toBe('walk'); expect(gaitFor(who, { arms: true })).toBe('sway'); expect(gaitFor(who, { ...people, flat: true })).toBe('hop'); });
  it('ends at rest, stays close by, and is down when it has landed', () => {
    for (const g of GAIT_NAMES) for (const side of [1, -1]) {
      const end = step(g, POSES + SETTLES + 0.6, side); for (const [k, v] of Object.entries(end)) { if (k === 'clay') { const { beat, waves, lift, hip, whole, long = 1, ...rest } = v; expect(long).toBe(1); for (const n of flat(rest)) expect(Math.abs(n), g).toBeLessThan(1e-9); continue; } for (const n of flat(v)) expect(Math.abs(Math.sin(k === 's' ? n - 1 : n)), `${g} ${k}`).toBeLessThan(1e-9); }
      for (let u = 0; u < 7; u += 0.1) { const p = step(g, u, side); expect(flat(p).every(Number.isFinite), g).toBe(true); expect(p.y ?? 0).toBeGreaterThanOrEqual(0); expect(p.y ?? 0).toBeLessThan(0.3); if (u >= POSES) expect(p.y ?? 0).toBe(0); expect(p.s ?? 1).toBeGreaterThan(0.7); expect(p.s ?? 1).toBeLessThan(1.2); }
      const shown = seen.map((u) => JSON.stringify(step(g, u, side))); expect(new Set(shown).size, g).toBe(shown.length);      // no pose is held
    }
  });
  it('is as long as the step in the game', async () => { const { readFileSync } = await import('node:fs'), last = +readFileSync(new URL('../src/view/actors.js', import.meta.url), 'utf8').match(/LAST = \{ move: ([\d.]+)/)[1]; expect(POSES / RATE).toBe(last); });
  it('is the plain old hop for whoever asks for less motion', () => { expect(plain(1.5).y).toBeCloseTo(0.2); expect(plain(1.5, true).y).toBeCloseTo(0.03); expect(plain(0).y).toBeCloseTo(0); expect(plain(POSES)).toEqual({ s: 0.9 }); for (const u of seen) expect(Object.keys(plain(u)).every((k) => k === 'y' || k === 's')).toBe(true); });
  it('is earned by a hero, a part of it with every ten levels', () => {
    expect([undefined, 1, 9, 10, 19, 20, 29, 30].map(learnt)).toEqual([0, 0, 0, 1, 1, 2, 2, 3]); const whole = step('walk', 1.5, 1), has = (n) => Object.entries(learning(whole, n)).filter(([, v]) => v !== undefined).map(([k]) => k).sort();
    expect(has(1)).toEqual(['feet', 'lean', 's', 'y']); expect(has(2)).toEqual(['feet', 'head', 'lean', 'left', 'right', 's', 'y']); expect(learning(whole, 3)).toBe(whole); expect(learning(whole, 1).feet).toBe(whole.feet);
  });
  it('pushes off, flies, and comes down heavily, one foot after the other', () => {
    const [push, air, , land, settle] = seen.map((u) => step('walk', u, 1)); expect(push.s).toBeLessThan(1); expect(air.y).toBeGreaterThan(push.y); expect(air.s).toBeGreaterThan(1); expect(land.s).toBeLessThan(0.9); expect(settle.s).toBeGreaterThan(1);
    expect(air.feet[0][0]).toBeGreaterThan(0.1); expect(air.feet[1][0]).toBeLessThan(-0.1); expect(Math.sign(air.right[0])).toBe(-Math.sign(air.left[0])); const other = step('walk', 1.5, -1); expect(other.right[0]).toBeCloseTo(air.left[0]); expect(other.roll).toBeCloseTo(-air.roll);
  });
  it('swings the legs at their joints, the first one ahead', () => {
    for (const name of ['valkyrie', 'gnome']) { const o = model(name), legs = Legs.of(o), z = (n) => o.getObjectByName(`foot-${n}`).position.z, rest = [z('right'), z('left')]; legs.swing(step('walk', 1.5, 1).feet, 1); expect(z('right')).toBeGreaterThan(rest[0] + 0.1); expect(z('left')).toBeLessThan(rest[1] - 0.1); legs.rest(); expect([z('right'), z('left')]).toEqual(rest); }
  });
});

const shapes = (o) => { const l = []; o.traverse((q) => q.isMesh && l.push(q.geometry)); return l; }, box = (o) => { let b = new THREE.Box3(), v = new THREE.Vector3(); o.updateMatrixWorld(true); o.traverse((q) => { const a = q.isMesh && q.geometry.attributes.position; for (let i = 0; a && i < a.count; i++) b.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(q.matrixWorld)); }); return b; };
describe('clay that goes along', () => {
  it('bends every kind of body, keeps it in one piece and off the floor below, and gives it back as it was', () => {
    for (const name of ['jackal', 'horse', 'newt', 'giant ant', 'cobra', 'acid blob', 'bat', 'ghost', 'cockatrice', 'valkyrie']) {
      const o = model(name), was = shapes(o), eyes = [], b = box(o), high = b.max.y - b.min.y; o.traverse((q) => q.userData.pupil && eyes.push(q)); const at = eyes.map((e) => e.position.clone()), gait = of(name) && name !== 'valkyrie' ? of(name, {}) : 'walk'; let l = null, moved = false;
      for (const side of [1, -1]) for (const u of seen) {
        const { clay } = step(gait, u, side); l ||= new Limber(o, !!clay.whole); expect(l.pose(clay)).toBe(true); const now = box(o); moved ||= l.parts.some((p) => { const a = p.g.attributes.position.array, c = p.from.attributes.position; for (let i = 0; i < c.count; i += 7) if (Math.abs(a[i * 3] - c.getX(i)) + Math.abs(a[i * 3 + 1] - c.getY(i)) + Math.abs(a[i * 3 + 2] - c.getZ(i)) > 0.03) return true; return false; });
        expect(now.min.y, name).toBeGreaterThan(b.min.y - 0.06); expect(now.max.y, name).toBeLessThan(b.max.y + 0.35); expect(now.max.z - now.min.z, name).toBeLessThan((b.max.z - b.min.z) * 1.3 + high * 0.4 + 0.2);
        for (const p of l.parts) if (p.N) { const n = p.g.attributes.normal; for (let i = 0; i < n.count; i += 41) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3); }
      }
      expect(moved, name).toBe(true); l.end(); expect(shapes(o).every((g, i) => g === was[i]), name).toBe(true); eyes.forEach((e, i) => expect(e.position).toEqual(at[i]));
    }
  }, 60000);
  it('leaves what hangs from a joint to the joint, and takes the eyes along when all of it winds', () => {
    const dog = new Limber(model('jackal'), false), blob = model('acid blob'), l = new Limber(blob, true); expect(dog.parts.every(({ o }) => { for (let p = o; p; p = p.parent) if (/^(head|tail|ear)$/.test(p.name)) return false; return true; })).toBe(true); expect(l.eyes.length).toBeGreaterThan(0);
    const z = l.eyes[0].o.position.z; l.pose(step('ooze', 1.5).clay); expect(l.eyes[0].o.position.z).toBeGreaterThan(z + 0.03); l.end(); expect(l.eyes[0].o.position.z).toBe(z);
  });
  it('knows when a blow has given the body another shape', () => { const o = model('jackal'), l = new Limber(o, false), { clay } = step('bound', 1.5); expect(l.fits(false)).toBe(true); l.pose(clay); expect(l.fits(false)).toBe(true); expect(l.fits(true)).toBe(false); l.rest(); dent(o, { at: [0.6, 0.25, 0], way: [-1, 0, 0] }); expect(l.fits(false)).toBe(false); l.end(); });
  it('bends only so many at once', () => { const o = model('acid blob'), { clay } = step('ooze', 1.5), all = Array.from({ length: MOST + 1 }, () => new Limber(o.clone(), true)); expect(all.map((l) => l.pose(clay)).filter(Boolean).length).toBe(MOST); all[0].rest(); expect(all[MOST].pose(clay)).toBe(true); for (const l of all) l.end(); expect(all[0].pose(clay)).toBe(true); all[0].end(); });
  it('has no more clay when it is drawn out, only a longer shape', () => {
    const B = { y0: 0, high: 1, wide: 0.4, mid: 0.1, belly: 0.1 }, e = 1e-4, o = [], f = (c, ...p) => new THREE.Vector3(...bent(c, B, ...p, o).slice(0, 3));
    for (const gait of ['ooze', 'slither', 'bound', 'canter', 'swim']) for (const u of seen) { const c = { ...step(gait, u).clay, legs: null }; for (const p of [[0.1, 0.4, 0.2], [-0.2, 0.7, -0.1]]) { const was = f(c, ...p), [x, y, z] = [0, 1, 2].map((i) => f(c, ...p.map((v, k) => v + (k === i ? e : 0))).sub(was).divideScalar(e)); expect(Math.abs(x.dot(y.cross(z)) - 1), `${gait} ${u}`).toBeLessThan(0.02); } }
  });
  it('swings a leg about the belly, and nothing above it', () => { const B = measure([[0, 0.3, 0, -0.1, 0, 0.2, 0.1, 0, -0.2, 0, 0.6, 0]]), o = [], c = { legs: [0.6, 0.6, -0.6, -0.6] }; expect(bent(c, B, 0.1, 0.5, 0.2, o).slice(0, 3)).toEqual([0.1, 0.5, 0.2]); expect(bent(c, B, 0.1, 0, 0.2, o)[2]).toBeGreaterThan(0.3); expect(bent(c, B, 0.1, 0, -0.2, o)[2]).toBeLessThan(-0.3); });
});

// How thick each leg is in a pose, against what it was: pairs of points across it, close to each other and far from where it begins.
const across = (l, which) => {
  const list = []; l.parts.forEach(({ P }, j) => { const by = new Map(); for (let i = 0; i < P.length / 3; i++) { const k = which(j, i); if (k === null) continue; if (!by.has(k)) by.set(k, []); by.get(k).push(i); } for (const [leg, own] of by) for (let n = 0; n < own.length; n += 5) { const a = own[n]; let far = 0, to = -1; for (const b of own) { const d = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); if (d < 0.07 && d > far) { far = d; to = b; } } if (far > 0.03) list.push({ j, a, b: to, far, leg }); } });
  return () => Math.max(...list.map(({ j, a, b, far }) => { const { g } = l.parts[j], at = g.attributes.position, v = (i) => new THREE.Vector3().fromBufferAttribute(at, i), up = new THREE.Matrix4().fromArray(l.parts[j].back).invert(); return Math.abs(v(a).applyMatrix4(up).distanceTo(v(b).applyMatrix4(up)) / far - 1); }));
};
describe('a leg', () => {
  it('keeps its thickness in every pose, however many there are', () => {
    for (const [name, many] of [['giant ant', 6], ['giant beetle', 6], ['cave spider', 8], ['giant spider', 8], ['centipede', 16], ['scorpion', 6], ['grid bug', 4], ['newt', 4], ['gecko', 4], ['crocodile', 4]]) {
      const l = new Limber(model(name), false), row = l.limbs(), legs = row.legs.filter((q) => !q.none); expect(legs.length, name).toBe(many); let worst = null, went = 0;
      for (const side of [1, -1]) for (const u of seen) { const { clay } = step(of(name), u, side); l.pose({ ...clay, wind: 0 }); worst ||= across(l, (j, i) => (row.much[j][i] > 0.97 ? row.of[j][i] : null)); expect.soft(worst(), `${name} ${u}`).toBeLessThan(0.05); for (const q of legs) went = Math.max(went, Math.abs(rowed(clay, q)[0])); } expect(went, name).toBeGreaterThan(0.2); l.end();
    }
  }, 60000);
  it('does so on whoever has it under them too', () => {
    for (const name of ['jackal', 'kitten', 'horse', 'mumak', 'sewer rat', 'cockatrice']) {
      const l = new Limber(model(name), false), B = l.body, hip = name === 'cockatrice' ? B.y0 + 0.36 * B.high : B.belly; let worst = null;
      for (const side of [1, -1]) for (const u of seen) { const { clay } = step(of(name), u, side); l.pose({ ...clay, long: 1, lift: 0 }); worst ||= across(l, (j, i) => { const { P } = l.parts[j]; return P[i * 3 + 1] < hip * 0.5 && Math.abs(P[i * 3]) > 0.03 && (name === 'cockatrice' || Math.abs(P[i * 3 + 2] - B.split) > B.gap) ? `${P[i * 3] > 0} ${P[i * 3 + 2] > B.split}` : null; }); expect.soft(worst(), `${name} ${u}`).toBeLessThan(0.06); } l.end();
    }
  }, 60000);
});
