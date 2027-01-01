// The clay class of the title: every hero there is to be stands on the rack, there is room for all of it, the camera gets from each to each, and nobody of the class is ever seen: only their shadows are, on the wall.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { build, propNamed } from '../src/models/registry.js';
import { CAST, CLASS, DAY, LIMBS, MUG, SPEED, STILL, along, arrivals, figure, narrowOf, steam } from '../src/view/arrivals.js';
import { boxer, called, together } from './placed.js';

let C, TitleSet, all, room, racks, round;      // round: the class itself, behind the rack
beforeAll(async () => {
  globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; C = await import('../src/view/classroom.js'); ({ TitleSet } = await import('../src/view/title.js')); const boxOf = await boxer(), of = (rack) => { const r = C.classOf(rack); return { rack, room: r, all: boxed(r) }; }, boxed = (r) => r.things.map((t) => [called(t), boxOf(t), t]); racks = { wide: of(C.RACK), tall: of(C.TALL) }; const r = C.roundOf(); round = { room: r, all: boxed(r) }; ({ room, all } = racks.wide);
}, 60000);
// The title without a page: only what decides where the camera is, and who has been chosen. more: how much of the picture is covered, and whether it is a small screen.
const title = (aspect, more = {}) => Object.assign(Object.create(TitleSet.prototype), { stage: { camera: { aspect }, calm: false }, small: false, under: 0, beside: 0, ...more, on: true, heroes: ROLES.map(() => ({ o: null })), seat: null });
const eyeOf = ({ x, y, z, yaw, tilt, far }) => new THREE.Vector3(x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far);

describe('the clay class', () => {
  for (const kind of ['wide', 'tall']) it(`has every hero there is to be on the ${kind} rack, in the order of the form, each at a place of its own`, () => {
    const { rack, room } = racks[kind], seat = (n) => C.seatOf(n, rack); ROLES.forEach((role, n) => { const s = seat(n), h = room.things.filter((t) => t.hero === n); expect(h.length, role.model).toBe(1); expect([h[0].creature, h[0].x, h[0].y, h[0].z]).toEqual([role.model, s.x, s.y, s.z]); expect(s.y).toBe(rack.floor + C.FOOT.high); expect(room.things.some((t) => t.make === 'foot' && t.x === s.x && t.z === s.z && Math.abs(t.y + t.high - s.y) < 1e-9), role.model).toBe(true); if (n && seat(n - 1).row === s.row) expect(s.x).toBeGreaterThan(seat(n - 1).x); });
    expect(new Set(ROLES.map((_, n) => { const s = seat(n); return `${s.x} ${s.z}`; })).size).toBe(ROLES.length);
  });
  for (const kind of ['wide', 'tall']) it(`keeps every hero in a cell of their own in the ${kind} box, clear of its walls, and no two behind each other`, () => {
    const { rack } = racks[kind], rows = rack.rows.filter((r) => r.seats), side = rack.w / 2 - 0.42, all = ROLES.map((_, n) => C.seatOf(n, rack));
    for (const s of all) { const r = rows[s.row], walls = [-side, ...r.walls, side], left = Math.max(...walls.filter((x) => x < s.x)), right = Math.min(...walls.filter((x) => x > s.x)); expect(s.x - left, `${s.n}`).toBeGreaterThan(C.FOOT.r + 0.1); expect(right - s.x, `${s.n}`).toBeGreaterThan(C.FOOT.r + 0.1); expect(s.z - r.z0).toBeGreaterThan(C.FOOT.r + 0.1); expect(r.z1 - s.z).toBeGreaterThan(C.FOOT.r + 0.1); expect(all.filter((o) => o !== s && o.row === s.row && o.x > left && o.x < right)).toEqual([]); }
    if (kind === 'wide') for (const s of all) expect(all.some((o) => o.row === s.row + 1 && Math.abs(o.x - s.x) < 1)).toBe(false);
  });
  it('lies flat, so that it cannot fall over: lower than a hero, and longer than it is high by far', () => { for (const rack of [C.RACK, C.TALL]) { expect(rack.high).toBeLessThan(C.FIGURE); expect(rack.d).toBeGreaterThan(8 * rack.high); expect(rack.w).toBeGreaterThan(8 * rack.high); } });
  it('has every creature on the rack as big next to the heroes as in play, by what NetHack says of it, and what is built as big as in the dungeon', async () => {
    const { monsters } = await import('../src/engine/glyphs.js'), { LOTS } = await import('../src/view/diorama.js'), { bigOf } = await import('../src/view/size.js'); for (const [name, size] of Object.entries(C.KINDS)) expect(monsters.find((m) => m.name === name).size, name).toBe(size); for (const name of Object.keys(C.PLAY)) if (name !== 'mound') expect(LOTS[name].big, name).toBe(C.PLAY[name]); expect(LOTS.hill.big).toBe(C.PLAY.mound);
    for (const { room } of Object.values(racks)) for (const t of room.things) { if (t.hero !== undefined) expect(t.size).toBe(C.FIGURE); else if (t.creature) expect(t.size, t.creature).toBe(C.FIGURE * bigOf(C.KINDS[t.creature])); if (t.scenery) expect(t.size, t.scenery).toBe(C.FIGURE * C.PLAY[t.scenery]); }
  });
  it('has a model for all of it', () => { for (const { room } of [...Object.values(racks), round]) for (const t of room.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  for (const kind of ['wide rack', 'tall rack', 'class']) it(`has room for all of it: the ${kind}`, () => {
    const { room, all } = racks[kind.split(' ')[0]] || round, inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3), bad = [];
    all.forEach(([a, p, t], i) => { if (!inside.containsBox(p)) bad.push(`${a} is not in the room: ${JSON.stringify([p.min, p.max, t.x])}`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)} and ${u.x.toFixed(1)}, ${u.z.toFixed(1)}`); }); expect(bad).toEqual([]);
  });
  it('has nothing on its tables that hangs over the edge', () => {
    const { all } = round, tables = all.filter(([, , t]) => t.make === 'table').map(([, b]) => b); for (const [a, b, t] of all) if (t.y === 4.6 && !t.make) { const mid = b.getCenter(new THREE.Vector3()); expect(tables.some((o) => mid.x > o.min.x && mid.x < o.max.x && mid.z > o.min.z && mid.z < o.max.z), `${a} is on a table`).toBe(true); }
  });
  // On a phone it starts from so far away that it is outside the room, and what hangs on a wall is left out with that wall.
  for (const [name, aspect, more] of [['wide', 1.6], ['a phone upright', 0.53, { small: true, under: 0.6 }], ['a tall phone', 0.46, { small: true, under: 0.5 }], ['a phone on its side', 2.03, { small: true, beside: 0.5 }]]) it(`${name}: the camera sees every hero, and goes from any to any through nothing`, () => {
    const rack = C.rackFor(aspect), { all } = racks[rack === C.TALL ? 'tall' : 'wide'], solid = all.map(([a, b]) => [a, b.clone().expandByScalar(0.1)]), bad = new Set(), spots = [null, 'cast', ...ROLES.keys()], look = (eye, what) => { for (const [a, b] of solid) if (b.containsPoint(eye)) bad.add(`${what}: in ${a}`); if (eye.y < 1) bad.add(`${what}: in the floor`); };
    const seen = (v, n, what) => { const eye = eyeOf(v), s = C.seatOf(n, rack), to = new THREE.Vector3(s.x, s.y + 0.8, s.z), ray = new THREE.Ray(eye, to.clone().sub(eye).normalize()), hit = new THREE.Vector3(); for (const [a, b, t] of all) if (t.hero !== n && t.make !== 'stand' && ray.intersectBox(b, hit) && hit.distanceTo(eye) < to.distanceTo(eye) - 0.8) bad.add(`${what} ${n}: behind ${a}`); };
    for (const n of ROLES.keys()) { seen(title(aspect, more).view(n), n, 'close by'); seen(title(aspect, more).view(null), n, 'on the title'); seen(title(aspect, more).view('cast'), n, 'on the shelf'); }
    for (const from of spots) for (const to of spots) { if (from === to) continue; const t = title(aspect, more); t.go(from, true); t.go(to); for (let i = 0; i < 60 && t.trip; i++) { t.step(0.04); look(eyeOf(t.at), `${from} to ${to}`); } expect(t.trip).toBe(null); }
    expect([...bad]).toEqual([]);
  });
  // What is in the picture is measured with the camera itself, against what the buttons leave free.
  const pictured = (aspect, more, seat) => { const v = title(aspect, more).view(seat), c = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(v.lens)), aspect, 0.1, 300), [x, y, z] = eyeOf(v).toArray(); c.position.set(x, y, z); c.lookAt(v.x, v.y, v.z); if (more.beside) c.setViewOffset(1000 * aspect, 1000, 500 * aspect * more.beside, 0, 1000 * aspect, 1000); c.updateProjectionMatrix(); c.updateMatrixWorld(); return (px, py, pz) => { const p = new THREE.Vector3(px, py, pz).project(c); return [(p.x + 1) / 2, (1 - p.y) / 2]; }; };
  for (const [name, aspect, more] of [['the closed Duo', 382 / 580, { under: 0.2 }], ['a tall phone', 393 / 740, { under: 0.17 }], ['a phone on its side', 750 / 370, { beside: 0.29 }], ['a small tablet', 760 / 900, { under: 0.15 }]]) it(`${name}: shows every hero on the shelf, whole, clear of the form and big enough for a finger`, () => {
    const how = { small: true, under: 0, beside: 0, ...more }, rack = C.rackFor(aspect), on = pictured(aspect, how, 'cast'), wide = aspect > 1 ? 750 : 382; for (const n of ROLES.keys()) { const s = C.seatOf(n, rack), [x, y] = on(s.x, s.y, s.z + 0.6), [x1] = on(s.x + 2.05, s.y, s.z + 0.6), [, top] = on(s.x, s.y + 2.25, s.z + 0.6); expect(x - (x1 - x) / 2.6, `${n} left`).toBeGreaterThan(0); expect(x + (x1 - x) / 2.6, `${n} right`).toBeLessThan(1 - how.beside); expect(top, `${n} top`).toBeGreaterThan(0); expect(y, `${n} feet`).toBeLessThan(1 - how.under); expect((x1 - x) * wide, `${n} for a finger`).toBeGreaterThan(44); }
  });
  it('keeps whoever is close by clear of the options, on a phone held either way', () => { for (const [aspect, how] of [[382 / 580, { under: 0.62 }], [393 / 740, { under: 0.5 }], [750 / 370, { beside: 0.5 }]]) for (const n of ROLES.keys()) { const s = C.seatOf(n, C.rackFor(aspect)), on = pictured(aspect, { small: true, under: 0, beside: 0, ...how }, n), [x, feet] = on(s.x, s.y, s.z), [, top] = on(s.x, s.y + 2.1, s.z); expect(top, `${n}`).toBeGreaterThan(0); expect(feet, `${n}`).toBeLessThan(1 - (how.under || 0)); expect(x, `${n}`).toBeCloseTo((1 - (how.beside || 0)) / 2, 1); } });
  it('has nothing on its shelves that moves, whoever is chosen and whoever walks past', () => {
    const t = title(1.6), root = new THREE.Group(), stand = (x) => { const o = new THREE.Group(); o.position.set(x, 1, 2); o.scale.setScalar(1.3); const eye = new THREE.Group(); eye.userData.pupil = true; o.add(eye); root.add(o); return o; }, look = (l) => JSON.stringify(l.map((o) => { o.updateMatrixWorld(true); return [o.matrixWorld.elements, o.children[0].matrixWorld.elements]; })), shown = [];
    Object.assign(t, { root, since: null, put: () => {}, shadows: { g: { visible: true }, show: (at, big) => { expect(big).toBe(1); shown.push(at); } } }); t.heroes.forEach((h, n) => Object.assign(h, { o: stand(n), x: n, y: 1, z: 2, size: 1.3 })); const all = t.heroes.map((h) => h.o), was = look(all);
    for (const n of [null, 3, 11]) { t.seat = n; for (let i = 0; i < 12 * 40; i++) { t.pose(i / 12); if (i % 5 === 0) expect(look(all)).toBe(was); } } expect(new Set(shown).size).toBeGreaterThan(100); t.stage.calm = true; shown.length = 0; for (let i = 0; i < 30; i++) t.pose(i / 12); expect(new Set(shown)).toEqual(new Set([STILL]));
  });
});

describe('those who take the class', () => {
  it('are never seen anywhere: there is no model of them', async () => {
    const { shopOf } = await import('../src/view/shop.js'), { plinthOf } = await import('../src/view/plinth.js'), shop = shopOf({ x0: -5, x1: 5, y0: 0, y1: 0, z0: -10, z1: -7.6, stands: [0, 0] }, new THREE.Vector3()); for (const t of [...room.things, ...round.room.things, ...shop.things, ...plinthOf(40, 40).room.things]) expect(t.name || '').not.toMatch(/^student/); expect(propNamed('student-0')).toBeFalsy();
    for (const [where, things] of [['workshop', shop.things], ['sculpture', plinthOf(40, 40).room.things]]) for (const left of ['shop-stool', 'class-cardigan', 'class-mug', 'class-specs', 'class-sketch']) expect(things.some((t) => t.name === left), `${left} in the ${where}`).toBe(true);
  });
  // t: seconds. Everything there is to know about the shadows for two rounds of them.
  const day = (each) => { for (let i = 0; i < 12 * 180; i++) for (const s of arrivals(i / 12)) each(s, i / 12); };
  it('come in one after another, with some time between them, and are only there now and then', () => { let some = 0, most = 0; const who = new Set(), n = 12 * 176, seen = (s) => Math.abs(s.x) < 13; for (let i = 0; i < n; i++) { const l = arrivals(i / 12); some += l.some(seen); most = Math.max(most, l.length); for (const s of l) who.add(s.who); } expect(arrivals(0)).toEqual([]); expect(who.size).toBe(CLASS.length); expect(most).toBe(2); expect(some / n).toBeGreaterThan(0.35); expect(some / n).toBeLessThan(0.6); for (const [narrow, from, to] of [[0, 7, 12.5], [1, 0, 5]]) { const l = arrivals(STILL, narrow); expect(l.map((s) => s.act)).toEqual(['greet', 'greet']); expect(Math.sign(l[1].x - l[0].x)).toBe(l[0].way); expect(l[1].way).toBe(-l[0].way); for (const s of l) { expect(Math.abs(s.x)).toBeGreaterThan(from); expect(Math.abs(s.x)).toBeLessThan(to); } } });
  it('stop where they can be seen, in a wide picture and in a tall one', () => { for (const [narrow, edge] of [[0, 12.1], [1, 5]]) for (let i = 0; i < 12 * 90; i++) for (const s of arrivals(i / 12, narrow)) if (s.act) expect(Math.abs(s.x), `${s.act} ${narrow}`).toBeLessThan(edge); });
  it('stop further to the left the less wide the picture is', () => {
    expect([2.4, 1.6, 1, 0.46].map(narrowOf)).toEqual([0, 0, 1, 1]); let last = Infinity;
    for (const aspect of [1.6, 1.5, 4 / 3, 1.2, 1]) { const [, far] = arrivals(STILL, narrowOf(aspect)).map((s) => s.x).sort((a, b) => a - b); expect(far).toBeLessThan(last); last = far; }
    expect(Math.max(...arrivals(STILL, narrowOf(4 / 3)).map((s) => s.x))).toBeLessThan(10.6);
  });
  it('come and go from out of the picture, and never jump', () => {
    for (const narrow of [0, 1]) DAY.forEach((trip, n) => { const list = []; for (let t = 0, s; (s = along(trip, t, narrow)); t += 1 / 24) list.push(s); expect(Math.abs(list[0].x), n).toBeGreaterThan(23); expect(Math.abs(list.at(-1).x), n).toBeGreaterThan(23); for (let i = 1; i < list.length; i++) { expect(Math.abs(list[i].x - list[i - 1].x), n).toBeLessThan(SPEED * CLASS[trip.who].tall * CAST / 24 + 1e-6); expect(list[i].gone).toBeGreaterThanOrEqual(list[i - 1].gone - 1e-9); } });
  });
  it('get ready for the day: each of them stops for something of their own, and none of it is at a figure', () => { const acts = new Set(); day((s) => { if (s.act) acts.add(s.act); }); expect([...acts].sort()).toEqual(['greet', 'heave', 'look', 'sip', 'tie']); });
  it('are put together like people: nothing gets longer or shorter, and no foot goes through the floor', () => {
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); day((s, t) => { const f = figure(s); for (const l of f.legs) { expect(far(l.hip, l.knee), t).toBeCloseTo(LIMBS.thigh, 3); expect(far(l.knee, l.ankle), t).toBeCloseTo(LIMBS.shin, 3); expect(l.ankle[1], t).toBeGreaterThan(0.03); expect(l.toe[1], t).toBeGreaterThan(0); } for (const a of f.arms) { expect(far(a.shoulder, a.elbow), t).toBeCloseTo(LIMBS.upper, 3); expect(far(a.elbow, a.hand), t).toBeCloseTo(LIMBS.fore, 3); } expect(f.head[1], t).toBeGreaterThan(0.8); });
  });
  it('never let go of what they carry, and drink from the rim of the mug', () => {
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let drunk = 0; day((s, t) => {
      const f = figure(s), { has } = CLASS[s.who]; if (has === 'clay') expect(far(f.arms[1].hand, f.held), t).toBeLessThan(0.08); if (has !== 'mug') return; for (const a of f.arms) expect(far(a.hand, f.held), t).toBeLessThan(MUG.up); if (f.tip < 0.6) return; drunk++;
      const rim = [f.held[0] - MUG.r * Math.cos(f.tip) - MUG.up * Math.sin(f.tip), f.held[1] - MUG.r * Math.sin(f.tip) + MUG.up * Math.cos(f.tip)]; expect(far(rim, f.head), t).toBeGreaterThan(0.05); expect(far(rim, f.head), t).toBeLessThan(0.08); expect(rim[0]).toBeGreaterThan(f.head[0]);
    }); expect(drunk).toBeGreaterThan(10);
  });
  it('have coffee that steams all the while: from inside the mug, up, thinner and thinner, and never all at once somewhere else', () => {
    const last = new Map(); let seen = 0; day((s, t) => {
      if (CLASS[s.who].has !== 'mug') return; seen++; const f = figure(s), now = steam(f, t), before = last.get(s.trip); last.set(s.trip, { t, f, now });
      now.forEach((row, n) => {
        const [x, y] = row[0], end = row.at(-1), { turn } = f, dx = x - f.held[0], dy = y - f.held[1]; expect(Math.abs(dx * Math.cos(turn) + dy * Math.sin(turn)), t).toBeLessThan(MUG.r * 0.7); expect(dy * Math.cos(turn) - dx * Math.sin(turn), t).toBeLessThan(MUG.up);
        expect(end[1] - y, t).toBeGreaterThan(0.1); expect(end[2]).toBe(0); row.forEach((p, i) => { if (i) { expect(p[1]).toBeGreaterThan(row[i - 1][1]); expect(p[2]).toBeLessThan(row[i - 1][2]); } if (before && t - before.t < 0.1) for (const k of [0, 1]) expect(Math.abs(p[k] - f.held[k] - before.now[n][i][k] + before.f.held[k]), t).toBeLessThan(0.02); });
      });
    }); expect(seen).toBeGreaterThan(100);
  });
  it('stand up straight when they stop', () => { day((s, t) => { if (s.act && s.act !== 'heave') for (const l of figure(s).legs) expect(Math.abs(l.knee[0] - (l.hip[0] + l.ankle[0]) / 2), t).toBeLessThan(0.06); }); });
  it('do not slide: a foot that stands stays where it is', () => {
    const trip = DAY[2], { tall } = CLASS[trip.who]; let stood = 0; for (let i = 24; i < 48; i++) { const a = along(trip, i / 24), b = along(trip, (i + 1) / 24), f = figure({ ...a, who: trip.who }), g = figure({ ...b, who: trip.who }); if (a.near < 1 || b.near < 1) continue; f.legs.forEach((l, n) => { const m = g.legs[n]; if (l.ankle[1] < 0.0401 && m.ankle[1] < 0.0401) { stood++; expect(Math.abs(a.x + a.way * l.ankle[0] * tall * CAST - b.x - b.way * m.ankle[0] * tall * CAST)).toBeLessThan(0.02 * tall); } }); } expect(stood).toBeGreaterThan(5);
  });
});
describe('while the title is still being made', () => {
  // Pictures are only drawn when somebody says so (draw).
  const made = (more) => { const marks = new Set(), drawn = [], t = title(1.6, { now: { letters: 0 }, set: { missing: 3 }, hung: {}, rise: vi.fn(), cover: vi.fn(), part: vi.fn(), bare: vi.fn(async () => {}), ...more }); Object.assign(t.now, { set: t.set, far: { missing: 0 } }); t.stage.renderer = { domElement: { toggleAttribute: (k, on) => (on ? marks.add(k) : marks.delete(k)) } }; vi.stubGlobal('requestAnimationFrame', (f) => drawn.push(f)); t.veil(true); return { t, marks, draw: async (n) => { for (; n > 0; n--) await Promise.all(drawn.splice(0).map((f) => f())); } }; };
  afterEach(() => vi.unstubAllGlobals());
  it('nothing of it is shown until all of it is there', () => { const { t, marks } = made(); t.wait(0.1); expect(t.cover).toHaveBeenCalled(); expect([t.veiled, marks.has('data-veiled')]).toEqual([true, true]); t.set.missing = 0; t.now.letters = 1; t.wait(0.1); expect(t.veiled).toBe(true); t.now.letters = 0; t.hung = null; t.wait(0.1); expect(t.veiled).toBe(true); t.hung = {}; t.now.far.missing = 1; t.wait(0.1); expect(t.veiled).toBe(true); t.now.far.missing = 0; t.also = () => false; t.wait(0.1); expect(t.veiled).toBe(true); t.also = () => true; t.wait(0.1); expect([t.veiled, marks.size]).toEqual([false, 0]); });
  it('is not covered when there is nothing to wait for, as when a phone is turned back', () => { const { t } = made({ set: { missing: 0 } }); t.wait(0.1); expect(t.cover).not.toHaveBeenCalled(); expect(t.veiled).toBe(false); });
  it('says how much of it there is', () => { const { t } = made(); t.now.letters = 1; for (const n of [3, 2, 0]) { t.set.missing = n; t.wait(0.1); } expect(t.part.mock.calls.map(([p]) => p)).toEqual([0, 0.25, 0.75]); });
  it('is uncovered only when its first pictures have been drawn, and everything else waits for that', async () => { const { t, draw } = made(); t.set.missing = 0; t.wait(0.1); await draw(2); expect(t.bare).not.toHaveBeenCalled(); await draw(1); expect(t.bare).toHaveBeenCalledTimes(1); expect(t.rise).toHaveBeenCalledTimes(1); });
  it('stays covered when something has to be made again meanwhile', async () => { const { t, draw } = made(); t.set.missing = 0; t.wait(0.1); await draw(1); t.set.missing = 2; t.veil(true); await draw(4); expect(t.bare).not.toHaveBeenCalled(); });
  it('a slow machine is waited for as long as something more comes', () => { const { t } = made(); t.set.missing = 40; for (let i = 0; i < 400; i++) { if (i % 10 === 0) t.set.missing--; t.wait(1); if (!t.set.missing) break; expect(t.veiled, `${i}`).toBe(true); } t.wait(1); expect(t.veiled).toBe(false); });
  it('when nothing comes any more, what there is is shown', () => { const { t } = made(); for (let i = 0; i < 14; i++) t.wait(1); expect(t.veiled).toBe(true); for (let i = 0; i < 3; i++) t.wait(1); expect(t.veiled).toBe(false); });
  it('nobody waits who goes on to the heroes', () => { const { t } = made(); t.stage.calm = true; t.view = () => ({}); t.dim = () => {}; t.go('cast'); expect(t.veiled).toBe(false); });
});
