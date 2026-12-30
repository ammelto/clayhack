// One model for each trap, so an old hand can tell them apart at a glance. They are the same in every part of the dungeon, and are only drawn once NetHack says they were found.
//
// A trap also moves: move(part, t, go) poses the joints made with P.part. t is seconds; go runs from 0 to 1 when somebody sets it off, and is 0 the rest of the time. part(name) is a
// joint, whose place at rest is part(name).rest. What is only a contraption stands still, and twitches now and then. What is magic is never still: it is not clay that anyone could make.
//
// Pits, holes and trap doors go down into the floor. `hole` is what its tile leaves open for them (form/way.js).
import * as THREE from 'three';
import { figure } from '../form/figure.js';
import { BONE, GOLD, WOOD, box } from '../form/ornament.js';
import { TAU, abs, cl, floor, hypot, join, limb, line, max, min, saw, side, sin, sm, smax, ball as egg } from '../form/shapes.js';
import { PIT, SHAFT, blend, dark, edgeOf, luck } from '../form/way.js';

const cos = Math.cos, STEEL = 0xc9cfd8, IRON = 0x7a7e8a, RED = 0xd1483f, EARTH = 0xb98d63, ROCK = 0xa29a94, NIGHT = 0x17111c, STONE = 0xb8a48c, bowl = (t) => (abs(t) < 1 ? (1 - t * t) ** 2 : 0);

// ---- bits of clay, each with the room it takes up ----
const bit = (f, ...b) => ({ f, b });
const ball = (x, y, z, a, b = a, c = a) => bit(egg(x, y, z, a, b, c), x - a, y - b, z - c, x + a, y + b, z + c);
const slab = (x, y, z, w, h, d, r = 0.02) => bit(box(x, y, z, w, h, d, r), x - w, y - h, z - d, x + w, y + h, z + d);
const disc = (x, y, z, r, h, soft = 0.02) => bit((a, b, c) => 0.9 * smax(hypot(a - x, c - z) - r, abs(b - y) - h, soft), x - r, y - h, z - r, x + r, y + h, z + r);
const hoop = (x, y, z, R, r) => bit((a, b, c) => hypot(hypot(a - x, c - z) - R, b - y) - r, x - R - r, y - r, z - R - r, x + R + r, y + r, z + R + r);
const string = (list, steps) => bit(limb(list, steps), ...[0, 1, 2].map((k) => min(...list.map((p) => p[k] - p[3])) - 0.01), ...[0, 1, 2].map((k) => max(...list.map((p) => p[k] + p[3])) + 0.01));
const rod = (a, b, r, q = r) => string([[...a, r], [...a.map((v, i) => (v + b[i]) / 2), (r + q) / 2], [...b, q]], 4);
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)).flat(), round = (n, f, from = 0) => many(n, (i) => { const a = from + (i / n) * TAU; return f(cos(a), sin(a), i, a); });
// A stone with a few flats knocked off it.
const rock = (x, y, z, r, seed = 1, flat = 0.86) => { const cuts = many(8, (i) => { const a = i * 2.4 + seed, u = sin(i * 1.7 + seed * 2) * 0.9, l = hypot(cos(a), u, sin(a)), w = [cos(a) / l, u / l, sin(a) / l]; return [side([x + w[0] * r * 0.76, y + w[1] * r * flat * 0.76, z + w[2] * r * 0.76], w)]; }), e = egg(x, y, z, r, r * flat, r); return bit((a, b, c) => { let d = e(a, b, c); for (const f of cuts) d = smax(d, f(a, b, c), 0.12 * r); return 0.9 * d; }, x - r, y - r, z - r, x + r, y + r, z + r); };
// Presses some bits together into one piece. k: how far the seams between them are rubbed.
const put = (P, color, list, { k = 0.008, ...o } = {}) => { const all = [list].flat(2); P.add(color, [0, 1, 2, 3, 4, 5].map((i) => (i < 3 ? min : max)(...all.map((q) => q.b[i])) + (i < 3 ? -0.012 : 0.012)), all.length > 1 ? join(k, ...all.map((q) => q.f)) : all[0].f, { detail: 46, melt: 0.016, ...o }); };

// Without a floor to go down into they are drawn up out of what they stand on, as stairs are (stairs.js).
const flattened = (g) => { const o = new THREE.Group(); g.scale.y = 0.3; g.position.y = 0.17; o.add(g); return o; };

// ---- how they move ----
const up = (go) => (go < 0.2 ? go / 0.2 : (1 - go) / 0.8), hump = (go) => sin(go * Math.PI);
// Still for nearly all the time, and then a short rattle that dies away.
const tic = (t, every = 3, long = 0.5, fast = 5) => { const q = (t % every) / long; return q < 1 ? sin(q * Math.PI * fast) * (1 - q) : 0; };
const lift = (o, y) => { o.position.y = o.rest.y + y; }, grow = (o, x, y = x, z = x) => o.scale.set(max(0.01, x), max(0.01, y), max(0.01, z));
const one = (sym, make, move, more) => ({ sym: [sym], make: (K, spec) => { const g = figure((P) => make(P, spec)); return more?.hole && !spec.form ? flattened(g) : g; }, move, ...more });
// One version of something at a time, a few times a second, as an animator swaps them. go: they come faster and are bigger.
const swaps = (P, n, name, at, make) => { for (let i = 0; i < n; i++) { const o = P.part(`${name}${i}`, at, () => make(i)).parent; o.visible = i === 0; } };
const swapped = (part, n, name, t, every, size = 1) => { const now = floor(t / every), show = (now + floor(luck(now, 3) * (n - 1))) % n; for (let i = 0; i < n; i++) { const o = part(`${name}${i}`); o.visible = i === show; grow(o, size); } };

// The stone that gives way when it is stepped on: it sits a little too high in its frame.
const plate = (P, color = STONE) => { put(P, color, bit((x, y, z) => { const a = max(abs(x), abs(z)); return 0.86 * smax(max(a - 0.35, y - 0.05), 0.245 - a + 0.02 * sm(0, 0.05, y), 0.02); }, -0.36, 0, -0.36, 0.36, 0.06, 0.36), { detail: 40 }); put(P, dark(color, 0.76), bit((x, y, z) => box(0, 0.025, 0, 0.222, 0.045, 0.222, 0.03)(x, y, z) + 0.012 * bowl(hypot(x, z) / 0.2), -0.24, 0, -0.24, 0.24, 0.08, 0.24), { melt: 0, detail: 40 }); };
const swirl = (r, y, turns, from, w) => string(many(16, (i, t) => { const a = from + t * TAU * turns, R = 0.04 + t * r; return [[cos(a) * R, y, sin(a) * R, w * (0.65 + 0.35 * sin(t * Math.PI))]]; }), 40);
const portal = (sym, a, b, more) => one(sym, (P) => { put(P, a, hoop(0, 0.045, 0, 0.36, 0.052), { shine: 0.8 }); P.part('swirl', [0, 0.04, 0], () => put(P, b, [0, Math.PI].map((from) => swirl(0.24, 0.04, 1.4, from, 0.036)), { shine: 0.8, melt: 0 })); if (more) P.part('sign', [0, 0, 0], () => more(P)); },
  (part, t, go) => { const o = part('swirl'); o.rotation.y = t * 1.4 + go * 9; grow(o, 1, 1 + 5 * hump(go)); if (part('sign')) lift(part('sign'), 0.04 * sin(t * 2) + 0.3 * hump(go)); });

// ---- what goes down ----
// A shaft from the edge of the hole into the dark. Its sides are the earth under the floor, laid down in layers.
const shaft = (P, name, color) => { const e = edgeOf(name); P.add(color, [-0.47, SHAFT, -0.47, 0.47, 0.01, 0.47], (x, y, z) => { const d = e(x, z); return 0.8 * smax(max(d - 0.05, y + 0.004, SHAFT + 0.01 - y), -max(d + 0.004 + 0.02 * line(saw(y / 0.13) - 0.5, 0.25), SHAFT + 0.05 - y), 0.014); }, { detail: 34, melt: 0, sunk: true, paint: (x, y, z) => blend(color, NIGHT, max(sm(-0.05, -0.36, y), sm(-0.02, -0.07, e(x, z)) * sm(-0.3, -0.4, y))) }); };
// A pit has a bottom that one can stand on, and what was dug out of it lies round its edge.
const dugOut = (P, color = EARTH) => {
  const e = edgeOf('pit'), r = 0.36; P.add(color, [-0.42, PIT - 0.09, -0.42, 0.42, 0.01, 0.42], (x, y, z) => { const d = hypot(x, z), low = PIT - 0.012 + 0.2 * sm(0.2, 0.37, d) ** 2; return 0.75 * max(e(x, z) - 0.03, PIT - 0.07 - y, y - (d < r ? min(low, -0.004) : -0.004)); }, { detail: 40, melt: 0, sunk: true, paint: (x, y, z) => blend(color, NIGHT, 0.72 * sm(0, PIT, y) + 0.1 * sm(0.3, 0.1, hypot(x, z))) });
  put(P, blend(color, 0xffffff, 0.08), bit((x, y, z) => { const a = Math.atan2(x, z), w = 0.075 + 0.02 * sin(a * 3 + 0.6), h = 0.062 + 0.018 * sin(a * 2 + 2) + 0.014 * sin(a * 5); return 0.7 * w * (hypot((hypot(x, z) - 0.41) / w, y / h) - 1 + 0.16 * bowl((saw((a / TAU) * 7 + 0.3 * sin(a * 2)) - 0.5) / 0.16)); }, -0.51, 0, -0.51, 0.51, 0.1, 0.51), { detail: 38, melt: 0 });
};
// A pebble that comes loose from the edge and drops in, every so often.
const crumb = (P, color = ROCK) => P.part('crumb', [0.33, 0.1, 0.1], () => put(P, color, rock(0.33, 0.1, 0.1, 0.05, 4), { melt: 0 }));
const falls = (part, t, go) => { const o = part('crumb'), p = go || (t % 3.4) / 3.4, in_ = cl((p - 0.6) / 0.35); o.position.set(o.rest.x * (1 - 0.75 * in_), o.rest.y + 0.12 * sin(in_ * Math.PI) - 0.2 * in_, o.rest.z * (1 - in_)); grow(o, 1 - in_ * in_); o.rotation.z = in_ * 4; };

const bang = (P, x, y, z) => put(P, RED, [rod([x, y + 0.2, z], [x, y + 0.08, z], 0.042, 0.03), ball(x, y, z, 0.038)], { k: 0.002, shine: 0.6, melt: 0 });
const rattles = (part, t, go) => { const o = part('all'), k = tic(t, 2.9, 0.5, 7) + 1.6 * hump(go) * sin(go * 40); o.rotation.set(0, 0.05 * k, 0.05 * k); lift(o, 0.03 * abs(k)); };

export default [
  // Three arrows in their slots, drawn back.
  one('S_arrow_trap', (P) => { plate(P); P.part('arrows', [0, 0, 0], () => { const at = many(3, (i) => [[(i - 1) * 0.14, 0.03, 0.05], [(i - 1) * 0.17, 0.3, -0.05]]).reduce((l, p, i) => (i % 2 ? l[l.length - 1].push(p) : l.push([p]), l), []); put(P, WOOD, at.map(([a, b]) => rod(a, b, 0.022)), { melt: 0 }); put(P, STEEL, at.map(([, [x, y, z]]) => bit((a, b, c) => { const t = cl((b - y + 0.03) / 0.16), w = 0.066 * (1 - t); return 0.6 * max((abs(a - x) + abs(c - z + 0.05 * t) * 1.6) - w, y - 0.03 - b); }, x - 0.07, y - 0.04, z - 0.12, x + 0.07, y + 0.15, z + 0.06)), { shine: 0.7, melt: 0, detail: 54 }); }); },
    (part, t, go) => lift(part('arrows'), -0.04 + 0.025 * tic(t, 3.2) + 0.55 * up(go))),
  one('S_dart_trap', (P) => { plate(P); P.part('darts', [0, 0, 0], () => { put(P, RED, round(5, (c, s) => rod([c * 0.12, 0.05, s * 0.12], [c * 0.17, 0.2, s * 0.17], 0.04, 0.026), 0.3), { melt: 0 }); put(P, STEEL, round(5, (c, s) => rod([c * 0.168, 0.19, s * 0.168], [c * 0.195, 0.31, s * 0.195], 0.026, 0.008), 0.3), { shine: 0.7, melt: 0, detail: 54 }); }); },
    (part, t, go) => { const o = part('darts'); o.rotation.y = 0.14 * tic(t, 3.6); lift(o, -0.02 + 0.5 * up(go)); }),
  one('S_falling_rock_trap', (P) => { plate(P); P.part('rocks', [0, 0.05, 0], () => { put(P, ROCK, [rock(0, 0.17, -0.02, 0.17, 1), rock(0.2, 0.12, 0.1, 0.095, 5)], { melt: 0 }); put(P, 0x8d8580, [rock(-0.18, 0.12, 0.12, 0.105, 3), rock(0.03, 0.35, 0, 0.095, 2)], { melt: 0 }); }); },
    (part, t, go) => { const o = part('rocks'), k = tic(t, 2.6, 0.5, 9); o.rotation.set(0.06 * k, 0, 0.05 * k); lift(o, go ? (go < 0.45 ? 0.95 * (1 - (go / 0.45) ** 2) : 0.2 * hump((go - 0.45) / 0.55)) : 0); }),
  // One board stands up at its end, and squeaks.
  one('S_squeaky_board', (P) => {
    const board = (x, y, l = 0.42) => bit((a, b, c) => 0.9 * box(x, y, 0, 0.115, 0.03, l, 0.018)(a, b, c) + 0.008 * line(saw((a - x + 0.02 * sin(c * 9)) / 0.075) - 0.5, 0.2) * sm(0, 0.02, b - y), x - 0.12, y - 0.04, -l, x + 0.12, y + 0.04, l); put(P, 0xb4733a, board(-0.255, 0.02)); put(P, 0xa4662f, board(0.255, 0.02, 0.39));
    P.part('board', [0, 0.03, 0.36], () => { put(P, 0xc4834a, board(0, 0.06), { melt: 0 }); put(P, 0x6d6a74, [ball(-0.05, 0.095, 0.33, 0.026, 0.018), ball(0.05, 0.095, 0.33, 0.026, 0.018)], { melt: 0, shine: 0.5 }); });
    put(P, GOLD, [-1, 1].map((s) => string([[s * 0.2, 0.08, -0.3, 0.022], [s * 0.27, 0.16, -0.33, 0.026], [s * 0.2, 0.23, -0.36, 0.024], [s * 0.27, 0.31, -0.39, 0.018]])), { melt: 0 });
  }, (part, t, go) => { part('board').rotation.x = 0.1 + 0.04 * tic(t, 3.1, 0.6, 7) + 0.28 * abs(hump(go) * sin(go * 16)); }),
  one('S_bear_trap', (P) => {
    put(P, IRON, [hoop(0, 0.04, 0, 0.32, 0.034), disc(0, 0.035, 0, 0.115, 0.03), rod([-0.4, 0.04, 0], [0.4, 0.04, 0], 0.036)], { shine: 0.5, k: 0.02 });
    for (const [name, s] of [['near', 1], ['far', -1]]) P.part(name, [0, 0.045, 0], () => {
      put(P, 0x8c919e, string(many(9, (n, t) => [[cos(t * Math.PI) * 0.3, 0.065, s * sin(t * Math.PI) * 0.3, 0.034]]), 24), { shine: 0.5, melt: 0 });
      put(P, STEEL, many(6, (n) => { const a = ((n + 0.5) / 6) * Math.PI, c = cos(a), z = s * sin(a); return rod([c * 0.3, 0.07, z * 0.3], [c * 0.25, 0.23, z * 0.25], 0.046, 0.01); }), { shine: 0.7, melt: 0, detail: 52 });
    });
  }, (part, t, go) => { const shut = go ? (go < 0.14 ? go / 0.14 : go < 0.6 ? 1 : (1 - go) / 0.4) : 0.05 + 0.05 * tic(t, 3.1); part('near').rotation.x = -1.25 * shut; part('far').rotation.x = 1.25 * shut; }),
  one('S_land_mine', (P) => { put(P, 0x7f9a4a, bit((x, y, z) => 0.85 * smax(hypot(x, z) - 0.31 + 0.02 * line(saw((Math.atan2(x, z) / TAU) * 8) - 0.5, 0.16), y - 0.115 + 0.35 * max(0, hypot(x, z) - 0.17), 0.04), -0.32, 0, -0.32, 0.32, 0.13, 0.32)); P.part('button', [0, 0.1, 0], () => put(P, RED, disc(0, 0.13, 0, 0.115, 0.036, 0.03), { shine: 0.7, melt: 0 })); put(P, 0x3a3444, round(4, (c, s) => rod([c * 0.21, 0.09, s * 0.21], [c * 0.225, 0.2, s * 0.225], 0.03, 0.022), 0.78), { melt: 0.01 }); },
    (part, t, go) => { const o = part('button'), b = max(0, 1 - (t % 1.5) / 0.35); lift(o, 0.022 * b - 0.05 * hump(go)); grow(o, 1 + 0.14 * b + 0.5 * hump(go) * (go > 0.3 ? 1 : 0)); }),
  // A boulder on two rails, held back by a wedge.
  one('S_rolling_boulder_trap', (P) => { plate(P); put(P, WOOD, [-0.13, 0.13].map((z) => rod([-0.4, 0.075, z], [0.4, 0.075, z], 0.036)), { melt: 0.01 }); put(P, RED, bit((x, y, z) => 0.8 * smax(max(abs(z) - 0.085, 0.05 - y, x - 0.33), y - 0.06 - (x - 0.17) * 0.95, 0.012), 0.15, 0.04, -0.1, 0.35, 0.24, 0.1), { melt: 0 }); P.part('boulder', [-0.06, 0.29, 0], () => put(P, ROCK, rock(-0.06, 0.29, 0, 0.215, 2, 1), { melt: 0 })); },
    (part, t, go) => { const o = part('boulder'), x = 0.02 * tic(t, 3.3, 0.6, 5) - 0.4 * sin(go * Math.PI); o.position.x = o.rest.x + x; o.rotation.z = -x / 0.2; }),
  one('S_sleeping_gas_trap', (P) => {
    plate(P); P.part('gas', [0, 0.06, 0], () => put(P, 0xb8a0e8, [ball(0, 0.16, 0, 0.17, 0.13, 0.15), ball(-0.17, 0.13, 0.06, 0.12, 0.095, 0.11), ball(0.17, 0.14, 0.04, 0.13, 0.105, 0.11), ball(0.02, 0.28, -0.02, 0.115)], { k: 0.05, melt: 0 }));
    [[0.12, 0.38, 0.06], [0.22, 0.52, 0.045]].forEach(([x, y, w], n) => P.part(`z${n}`, [x, y, 0], () => put(P, BONE, string([[x - w, y + w, 0, 0.02], [x + w * 0.9, y + w, 0, 0.02], [x + w * 0.98, y + w * 0.9, 0, 0.02], [x - w * 0.98, y - w * 0.9, 0, 0.02], [x - w * 0.9, y - w, 0, 0.02], [x + w, y - w, 0, 0.02]], 30), { melt: 0, detail: 60 })));
  }, (part, t, go) => { const puff = 0.05 * sin(t * 1.5) + 0.8 * hump(go); grow(part('gas'), 1 + puff, 1 + puff * 0.7 - 0.05 * sin(t * 1.5)); for (const n of [0, 1]) { const p = (t * 0.35 + n * 0.5) % 1, o = part(`z${n}`); o.position.set(0.1 + 0.05 * sin(p * 9), 0.3 + 0.4 * p, 0); grow(o, sin(p * Math.PI)); } }),
  // A pipe that spits, and what has come of the iron round it.
  one('S_rust_trap', (P) => { plate(P, 0xa8826c); put(P, 0xb8602c, [ball(0.12, 0.06, 0.16, 0.09, 0.028, 0.07), ball(0.02, 0.06, -0.17, 0.1, 0.03, 0.06)], { k: 0.02 }); put(P, 0x96552f, [rod([-0.23, 0.02, 0], [-0.21, 0.2, 0], 0.062, 0.056), hoop(-0.21, 0.2, 0, 0.05, 0.026)], { k: 0.02 }); swaps(P, 3, 'jet', [-0.2, 0.2, 0], (i) => put(P, 0x5fb0e6, [string([[-0.205, 0.17, 0, 0.034], [-0.12, 0.33 + 0.02 * i, 0, 0.044], [0.05, 0.3 + 0.015 * i, 0.01 * (i - 1), 0.05], [0.19, 0.11, 0, 0.056 - 0.006 * i]]), ball(0.24, 0.06, 0, 0.115 + 0.012 * i, 0.045, 0.1), ball(0.13 + 0.05 * i, 0.38 - 0.06 * i, 0.03 * (i - 1), 0.032)], { shine: 1, k: 0.05, melt: 0 })); },
    (part, t, go) => swapped(part, 3, 'jet', t, 0.14, 1 + 0.45 * hump(go))),
  one('S_fire_trap', (P) => { plate(P, 0x9a8a80); put(P, 0x4a4048, hoop(0, 0.075, 0, 0.17, 0.034)); swaps(P, 3, 'fire', [0, 0.06, 0], (i) => { const a = i * 2.1, l = [0.02, -0.05, 0.05][i], h = [0.5, 0.42, 0.56][i]; put(P, 0xf05a1c, [string([[0, 0.1, 0, 0.13], [-l * 0.6, 0.1 + h * 0.4, 0, 0.1], [l, 0.06 + h, 0, 0.01]]), ...round(3, (c, s, k) => string([[c * 0.08, 0.09, s * 0.08, 0.075], [c * 0.15, 0.18 + 0.03 * ((k + i) % 3), s * 0.15, 0.052], [c * 0.14 + l, 0.28 + 0.05 * ((k + i) % 3), s * 0.14, 0.01]]), a)], { shine: 1, k: 0.04, melt: 0 }); put(P, 0xffd04a, string([[l * 0.4, 0.1, 0.115, 0.05], [0, 0.18, 0.105, 0.036], [l * 0.6, 0.27, 0.075, 0.01]]), { shine: 1, melt: 0 }); }); },
    (part, t, go) => swapped(part, 3, 'fire', t, 0.17, 1 + 0.7 * hump(go))),
  portal('S_teleportation_trap', 0xb158ad, 0xf0b0f4),
  // The levels it goes to, one over another.
  portal('S_level_teleporter', RED, 0xffb08a, (P) => many(3, (i) => [put(P, [0xf6e6cc, 0xe8c49a, 0xd89a6a][i], slab(0, 0.42 - i * 0.12, 0, 0.12 + 0.012 * i, 0.03, 0.09 + 0.012 * i, 0.02), { melt: 0 })])),
  one('S_magic_portal', (P) => { put(P, 0x9a7ae8, bit((x, y, z) => hypot(hypot(x, y - 0.42) - 0.33, z) - 0.062 - 0.01 * sin(Math.atan2(y - 0.42, x) * 8), -0.41, 0.01, -0.08, 0.41, 0.83, 0.08), { shine: 0.8 }); P.part('swirl', [0, 0.42, 0], () => put(P, 0xe0d0ff, [0, Math.PI].map((from) => { const s = swirl(0.23, 0, 1.5, from, 0.036); return bit((x, y, z) => s.f(x, z, y - 0.42), -0.3, 0.12, -0.05, 0.3, 0.72, 0.05); }), { shine: 0.8, melt: 0 })); put(P, 0x8a8494, [-1, 1].map((s) => rock(s * 0.19, 0.05, 0, 0.13, s + 3, 0.6)), { k: 0.05 }); },
    (part, t, go) => { const o = part('swirl'); o.rotation.z = t * 1.3 + go * 9; grow(o, 1 + 0.3 * hump(go)); }),
  // A statue that looks back.
  one('S_statue_trap', (P) => { plate(P, 0xc9c2b6); P.part('figure', [0, 0.05, 0], () => { put(P, 0xd8d2c8, [bit((x, y, z) => 0.8 * smax(hypot(x, z) - 0.17 + 0.28 * (y - 0.05) + 0.012 * line(saw((Math.atan2(x, z) / TAU) * 7) - 0.5, 0.2) * sm(0.24, 0.1, y), max(y - 0.36, 0.05 - y), 0.03), -0.18, 0.04, -0.18, 0.18, 0.37, 0.18), ball(0, 0.44, 0, 0.13, 0.125, 0.12), ...[-1, 1].map((s) => string([[s * 0.1, 0.3, 0, 0.05], [s * 0.19, 0.22, 0.05, 0.045], [s * 0.1, 0.19, 0.14, 0.04]])), rod([0, 0.45, 0.1], [0, 0.42, 0.135], 0.03, 0.026)], { k: 0.035, melt: 0 }); put(P, RED, [-1, 1].map((s) => ball(s * 0.052, 0.475, 0.1, 0.026)), { shine: 0.8, melt: 0 }); }); },
    (part, t, go) => { const o = part('figure'), k = tic(t, 4, 0.5, 5) + hump(go) * 2 * sin(go * 30); o.rotation.set(0, 0.12 * k, 0.04 * k); lift(o, 0.18 * hump(go)); }),
  one('S_magic_trap', (P) => { put(P, 0x4a72c4, hoop(0, 0.04, 0, 0.35, 0.042), { shine: 0.8 }); P.part('star', [0, 0.04, 0], () => put(P, GOLD, round(5, (c, s, i) => { const a = Math.PI * 0.8 * i + Math.PI / 2, b = a + Math.PI * 0.8; return rod([cos(a) * 0.31, 0.04, sin(a) * 0.31], [cos(b) * 0.31, 0.04, sin(b) * 0.31], 0.028); }), { shine: 0.8, melt: 0, k: 0.02 })); P.part('orb', [0, 0.12, 0], () => put(P, 0xf0a0ff, ball(0, 0.12, 0, 0.09), { shine: 1, melt: 0 })); },
    (part, t, go) => { part('star').rotation.y = t * 0.7 + go * 7; const o = part('orb'); lift(o, 0.09 + 0.05 * sin(t * 2.3) + 0.45 * hump(go)); grow(o, 1 + 0.6 * hump(go)); }),
  one('S_anti_magic_trap', (P) => { put(P, 0x5a5464, disc(0, 0.045, 0, 0.33, 0.04)); put(P, RED, [hoop(0, 0.095, 0, 0.27, 0.042), rod([-0.19, 0.095, -0.19], [0.19, 0.095, 0.19], 0.042)], { k: 0.03, melt: 0 }); P.part('star', [0, 0.1, 0], () => put(P, GOLD, round(5, (c, s) => rod([0, 0.09, 0], [c * 0.16, 0.09, s * 0.16], 0.055, 0.014)), { k: 0.03, shine: 0.8, melt: 0 })); },
    (part, t, go) => { const o = part('star'); o.rotation.y = -t * 0.6; grow(o, 1 - 0.8 * hump(go)); }),
  // Rolled out of six colours, and in the middle something that has not made up its mind.
  one('S_polymorph_trap', (P) => {
    const C = [RED, 0xf0893a, GOLD, 0x5c9c4c, 0x4a72c4, 0xb158ad]; P.part('ring', [0, 0.06, 0], () => put(P, C[0], hoop(0, 0.06, 0, 0.29, 0.075), { shine: 0.7, melt: 0, paint: (x, y, z) => C[floor(saw(Math.atan2(z, x) / TAU + 0.5 + 0.1 * (hypot(x, z) - 0.29) / 0.075) * 5.999)] }));
    P.part('blob', [0, 0.06, 0], () => put(P, 0xffffff, [ball(0, 0.15, 0, 0.115, 0.12, 0.11), string([[0, 0.22, 0, 0.06], [0.05, 0.33, 0, 0.042], [0.02, 0.41, 0.02, 0.022]]), ball(-0.09, 0.21, 0.03, 0.05), ball(0.09, 0.13, 0.05, 0.05)], { shine: 0.7, k: 0.05, melt: 0 }));
  }, (part, t, go) => { part('ring').rotation.y = t * 0.9 + go * 8; const w = 0.18 * sin(t * 3.1) + 0.6 * hump(go) * sin(go * 20); grow(part('blob'), 1 - w * 0.6, 1 + w + 0.6 * hump(go), 1 - w * 0.4); part('blob').rotation.y = t; }),
  one('S_vibrating_square', (P) => { P.part('square', [0, 0, 0], () => { put(P, 0xb158ad, slab(0, 0.035, 0, 0.3, 0.045, 0.3, 0.035), { shine: 0.6, melt: 0 }); put(P, GOLD, bit((x, y, z) => hypot(max(0, abs(max(abs(x), abs(z)) - 0.18) - 0.012), max(0, y - 0.08)) - 0.022, -0.22, 0.05, -0.22, 0.22, 0.11, 0.22), { shine: 0.7, melt: 0 }); }); put(P, 0xf6d0f4, round(4, (c, s) => [0, 1].map((k) => { const r = 0.38 + 0.075 * k, l = 0.2 - 0.07 * k; return slab(c * r, 0.025, s * r, abs(s) * l + 0.024, 0.024, abs(c) * l + 0.024, 0.02); })), { melt: 0 }); },
    (part, t, go) => { const o = part('square'), k = 0.014 + 0.045 * hump(go); o.position.set(k * sin(t * 47), 0.01 + k * 0.6 * sin(t * 39) + 0.12 * hump(go), k * sin(t * 53)); }),
  one('S_trapped_door', (P) => { P.part('all', [0, 0, 0], () => { put(P, 0xb4733a, bit((x, y, z) => 0.9 * box(0, 0.29, 0, 0.21, 0.29, 0.055, 0.02)(x, y, z) + 0.024 * line(saw(x / 0.14 + 0.5) - 0.5, 0.15), -0.22, 0, -0.07, 0.22, 0.59, 0.07), { melt: 0 }); put(P, IRON, [0.13, 0.47].map((y) => slab(0, y, 0, 0.215, 0.034, 0.07, 0.015)), { shine: 0.4, melt: 0 }); bang(P, -0.02, 0.21, 0.08); put(P, GOLD, ball(0.14, 0.3, 0.075, 0.036), { shine: 0.6, melt: 0 }); }); }, rattles),
  one('S_trapped_chest', (P) => { P.part('all', [0, 0, 0], () => { put(P, 0xb4733a, bit((x, y, z) => 0.85 * smax(max(abs(x) - 0.28, (y > 0.2 ? hypot(z, (y - 0.2) * 1.15) : abs(z)) - 0.18), -y, 0.025) + 0.026 * line((y - 0.2) / 0.05, 0.5) + 0.014 * line(saw(y / 0.1) - 0.5, 0.14) * sm(0.2, 0.17, y), -0.29, 0, -0.19, 0.29, 0.38, 0.19), { melt: 0 }); put(P, IRON, [-1, 1].map((s) => bit((x, y, z) => 0.85 * max(abs(x - s * 0.19) - 0.034, abs((y > 0.2 ? hypot(z, (y - 0.2) * 1.15) : abs(z)) - 0.183) - 0.014, -y), s * 0.19 - 0.045, 0, -0.21, s * 0.19 + 0.045, 0.39, 0.21)), { shine: 0.4, melt: 0 }); bang(P, 0, 0.1, 0.2); }); }, rattles),
  one('S_pit', (P) => { dugOut(P); crumb(P); }, falls, { way: true, hole: 'pit' }),
  one('S_spiked_pit', (P) => { dugOut(P, 0x9a7a62); P.part('spikes', [0, PIT, 0], () => put(P, STEEL, round(7, (c, s, i) => rod([c * 0.23, PIT - 0.03, s * 0.23], [c * 0.21, 0.07 + 0.05 * luck(i, 4), s * 0.21], 0.052, 0.008), 0.2), { shine: 0.7, melt: 0, sunk: true, paint: (x, y) => dark(STEEL, 0.5 + 0.5 * sm(PIT, 0, y)) })); }, (part, t, go) => grow(part('spikes'), 1, 1 + 0.05 * tic(t, 3.4) + 0.8 * up(go), 1), { way: true, hole: 'pit' }),
  // Two leaves that hang a little open over the dark, and let go.
  one('S_trap_door', (P) => {
    shaft(P, 'trap', 0x6d5a50); put(P, WOOD, [-1, 1].flatMap((s) => [slab(s * 0.39, 0.015, 0, 0.055, 0.045, 0.44, 0.02), slab(0, 0.012, s * 0.39, 0.44, 0.04, 0.05, 0.02)]));
    for (const [name, s] of [['left', -1], ['right', 1]]) P.part(name, [s * 0.335, 0.012, 0], () => { put(P, 0xc4834a, bit((x, y, z) => 0.9 * box(s * 0.18, 0.012, 0, 0.152, 0.028, 0.325, 0.015)(x, y, z) + 0.02 * line(saw(z / 0.217 + 0.5) - 0.5, 0.11), min(s * 0.33, s * 0.02), -0.03, -0.34, max(s * 0.33, s * 0.02), 0.05, 0.34), { melt: 0, sunk: true }); put(P, IRON, [-1, 1].map((k) => slab(s * 0.215, 0.042, k * 0.2, 0.12, 0.016, 0.034, 0.012)), { shine: 0.4, melt: 0 }); });
  }, (part, t, go) => { const a = 0.2 + 0.05 * tic(t, 3.3, 0.6, 5) + 1.1 * (go < 0.15 ? go / 0.15 : go < 0.7 ? go && 1 : (1 - go) / 0.3); part('left').rotation.z = -a; part('right').rotation.z = a; }, { way: true, hole: 'trap' }),
  // The floor fell in. What is left of it at the edge has come loose.
  one('S_hole', (P, { form }) => { const own = parseInt(form?.split('/')[2] || 'd6b48c', 16), e = edgeOf('gap'); shaft(P, 'gap', 0x5d4e48); put(P, dark(own, 0.92), round(9, (c, s, i, a) => { let r = 0.3; while (e(c * r, s * r) < 0.02 && r < 0.46) r += 0.005; const q = 0.052 + 0.07 * luck(i, 6); return rock(c * (r + 0.03), 0.012, s * (r + 0.03), q, i * 1.7, 0.62); }, 0.2), { melt: 0, k: 0.004, detail: 40 }); crumb(P, dark(own, 0.85)); }, falls, { way: true, hole: 'gap' }),
];
