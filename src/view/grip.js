// How clay is formed in the sculptor's imagination. No hand is ever seen in the dungeon: the clay dents, squeezes and smears as if it were gripped by something you can't see.
// A figure is squeezed up out of a lump, squeeze by squeeze, or pressed back into one. Fingers go in on one side and the thumb on the other, and the next time from another side.
//
// Magic takes no hands at all. Then it is impossible clay: the lump floats, it runs, the old colour and the new one are marbled through each other, and it glows.
//
// Only a wound leaves a mark (bodies/dented.js). Whatever is done here is done to a copy of the clay: when it is over the body has the very shape it had before, dents and all, which it shares with
// all others of its kind.
import * as THREE from 'three';
import { clayOf, colorOf } from '../models/bodies/dented.js';
import { whole } from '../models/form/lighter.js';

export const FPS = 12, MOST = 6;      // MOST: how many bodies are formed at once. Any more are there at once, as they are for whoever wants less motion.
const { PI, abs, cos, hypot, max, min, sin, sqrt } = Math, unit = (t) => max(0, min(1, t)), soft = (t) => { t = unit(t); return t * t * (3 - 2 * t); }, bump = (u) => { const q = 1 - u * u; return q > 0 ? q * q : 0; };

// ---- What the clay is like, p of the way through (0 to 1). No three.js in it, so it can be tested alone. At the end of each there is nothing left of it but what `rest` says.
//   raw: how much of a lump it still is, 1 to 0      tall: how it is drawn out or pushed down, and wide: how wide it is then      hold: how deep the fingers are in it, 0 to 1      turn: from which side
//   twist: how far its top is turned against its foot      run: how far it runs, up: how high it floats, lit: how much it glows      into: how much of it has the colour of the clay round it
//   wilt, side: how far it hangs over, in radians, and which way: 0 is forwards, a quarter turn to its left (slump.js)
export const still = { raw: 0, tall: 1, hold: 0, turn: 0, twist: 0, run: 0, up: 0, lit: 0, wilt: 0, side: 0 };
// Squeezed up out of a lump, in so many squeezes. Clay only changes while it is held.
export function kneaded(p, times = 2) {
  if (p >= 1) return { ...still }; const at = max(0, p) * times, n = min(times - 1, Math.floor(at)), q = at - n, hold = sin(PI * unit(q * 0.92 + 0.08)), done = (n + soft(q * 1.25)) / times;
  return { ...still, raw: (1 - done) ** 1.4, tall: 1 + 0.16 * hold * (1 - done * 0.6) - 0.34 * (1 - done) ** 2, hold: hold * (1 - 0.45 * done), turn: n * 2.2, twist: 0.5 * (1 - done) * (n % 2 ? -1 : 1) };
}
// What stands on the land is made the way the walls are (stir.js), pose by pose and fast, as if by hands you can't see. n: which pose it is, twelve to a second. undefined: there is nothing of it yet, and null: it is done.
//   pinched: pulled up out of the slab in so many pinches of three poses each: taken hold of, drawn up too high, let go of, so that it settles. Each comes from another side, and more of what it is shows after it.
//   stuck: a lump of clay set on top of that, pressed down until it holds, and worked into shape.
//   made: what is small, softly, by what shape it is (WAYS). rolled: a pellet is pressed on, and pinched into shape from two sides. drawn: what is slender is pulled up out of a stub until it is too long, sags, and is nipped at the end.
//     pressed: what is low is pushed flat with a thumb.
//   pushed: a pebble, pushed into the clay with a thumb.
const PINCH = 3, GRAB = [[0.9, 1.07, 0.8], [1.13, 0.93, 1], [0.95, 1.03, 0.5]], STUCK = [[1.3, 0.88, 1, 0.5], [0.6, 1.08, 0.75, 1], [0.92, 1, 0.4, 0.8], [1.08, 0.96, 0.12, 0.4]], PUSHED = [[1.9, 0.6], [0.55, 1.14], [1.15, 0.96]];
// Each pose is [tall, wide, raw, hold].
const WAYS = {
  rolled: [[0.42, 0.62, 1, 0], [0.34, 0.86, 0.95, 0.5], [0.72, 0.8, 0.7, 1], [0.66, 0.92, 0.5, 0.3], [1.06, 0.93, 0.26, 0.8], [0.95, 1.03, 0.1, 0.2]],
  drawn: [[0.2, 0.8, 1, 0], [0.42, 0.72, 0.8, 0.8], [0.8, 0.78, 0.5, 1], [1.16, 0.86, 0.24, 0.8], [0.9, 1.05, 0.12, 0.1], [1.04, 0.98, 0.04, 0.4]],
  pressed: [[1.5, 0.5, 1, 0], [1, 0.75, 0.7, 0.3], [0.6, 1.1, 0.3, 0], [1.1, 0.97, 0.08, 0]],
};
export const pinches = (times) => times * PINCH, STICKS = STUCK.length, PUSHES = PUSHED.length; export const makes = (way) => WAYS[way].length;
// How something is made that is so tall and so wide.
export const wayOf = (tall, wide) => (tall > wide * 1.35 ? 'drawn' : tall < wide * 0.75 ? 'pressed' : 'rolled');
export function pinched(n, times = 2) {
  if (n < 0) return undefined; if (n >= times * PINCH) return null; const k = Math.floor(n / PINCH), [tall, wide, hold] = GRAB[n % PINCH], up = (i) => (i / times) ** 0.8, done = n % PINCH ? up(k + 1) : max(0.22, up(k));
  return { ...still, raw: (1 - (k + (n % PINCH ? 0.8 : 0)) / times) ** 1.2 * 0.95, tall: tall * done, wide, hold, turn: k * 2.2, twist: n % PINCH === 1 ? 0.3 * (1 - k / times) * (k % 2 ? -1 : 1) : 0 };
}
export function stuck(n) { if (n < 0) return undefined; if (n >= STUCK.length) return null; const [tall, wide, raw, hold] = STUCK[n]; return { ...still, tall, wide, raw, hold, turn: n * 1.7 }; }
export function made(way, n) { if (n < 0) return undefined; const p = WAYS[way]; if (n >= p.length) return null; const [tall, wide, raw, hold] = p[n]; return { ...still, tall, wide, raw, hold, turn: n * 1.3 }; }
export function pushed(n) { if (n < 0) return undefined; if (n >= PUSHED.length) return null; const [tall, wide] = PUSHED[n]; return { ...still, tall, wide }; }
// What comes up out of the slab is of the clay of the slab at first, and hardly higher than it. n: how many poses it has been coming.
export const outOf = (form, n) => (form && n < 4 ? { ...form, tall: form.tall * [0.4, 0.8, 1, 1][n], into: [1, 0.7, 0.4, 0.15][n] } : form);
// Pressed down flat until nothing is left of it.
export function flattened(p) { p = unit(p); const k = soft(p * 1.15); return { ...still, raw: k, tall: max(0.03, 1 - 0.97 * k), hold: sin(PI * min(1, p * 1.1)) * 0.8, twist: 0.4 * k, into: unit(p * 1.7 - 0.35) }; }
// Magic: it comes loose from the floor and runs into something else. `out` is the first half, with the old body, and not `out` the second, with the new one.
export function poured(p, out) { p = unit(p); const k = out ? soft(p) : 1 - soft(p); return !out && p >= 1 ? { ...still } : { ...still, raw: k, tall: 1 + 0.12 * k * (out ? 1 : -1), twist: (out ? 1.6 : -1.6) * k, run: k, up: 0.16 * k, lit: k }; }

// ---- The lump a body is made of, and where the fingers go. box: [x0, y0, z0, x1, y1, z1]. It is about as much clay as there is in the body.
const FINGER = 0.17;      // how far apart two fingers are, in squares: they are as big next to a newt as next to a dragon
export function lumpOf([x0, y0, z0, x1, y1, z1], TIP = FINGER) {
  const h = max(0.05, y1 - y0), a = max(0.05, (x1 - x0) / 2), c = max(0.05, (z1 - z0) / 2), wide = sqrt(a * c), r = min(max(a, c), max(0.55 * wide, min(wide, h * 0.42))), high = min(h, r * 2.1, h * 0.82), many = max(1, min(4, Math.round((high * 0.8) / TIP)));
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y0, h, r, high, tips: Array.from({ length: many }, (_, i) => (high - (many - 1) * TIP) / 2 + i * TIP), wide: min(TIP * 0.62, high * 0.45), thumb: min(TIP * 0.95, high * 0.5) };
}
// Where a point of the body is in the lump. What was on the outside stays on the outside, or a cloak and what is under it would come through each other.
export function inLump(L, x, y, z, out = [0, 0, 0]) {
  const cy = L.high / 2, u = (x - L.x) / L.r, v = (y - L.y0 - (L.h * cy) / L.high) / (cy * (L.h / L.high)), w = (z - L.z) / L.r, d = hypot(u, v, w) || 1e-6, k = (0.86 + 0.14 * min(1, d)) / d; out[0] = L.x + u * k * L.r; out[1] = L.y0 + cy + v * k * cy; out[2] = L.z + w * k * L.r; return out;
}
// How much nearer to the middle a point goes, as a part of the way there, with the fingers in as deep as `hold`. gx, gz: the side they come from. h: how high it is.
export function pressed(L, hold, gx, gz, x, z, h) {
  const r = hypot(x - L.x, z - L.z); if (r < 1e-5) return 0; const side = ((x - L.x) * gx + (z - L.z) * gz) / r; let d = 0;
  if (side > 0.1) { for (const t of L.tips) d = max(d, bump((h - t) / L.wide)); d = d * min(1, (side - 0.1) * 1.7) - 0.12; } else if (side < -0.35) d = 1.15 * bump((h - L.high * 0.55) / L.thumb) * min(1, (-side - 0.35) * 2.2) - 0.05;
  return hold * 0.3 * d;
}

// ---- A body in that state.
let busy = 0, making = 0; const MENU = 'menu', LAND = { small: 12, big: 10, heap: 30 };      // LAND: how many pieces of what stands on the land are formed at once, besides: a building comes before what lies by the way
const V = new THREE.Vector3(), HELD = /^(weapon|shield|off)$/;
export class Grip {
  // root: the body. frame: how it stands in the space it is formed in, if that is not its own, for one that lies there. seed: from which side it is held first. colour: what the lump is coloured, if not as the body
  // is, and other: what is marbled through it. magic: it glows. size: how big the body is shown. ground: the colour of the clay it becomes a part of, or comes out of. land: 'big', 'small' or 'heap', for a piece of a building or of what lies by the way (crew.js), or 'menu', for what is on the bench and not in the dungeon (work.js): that takes nobody's place. Null if there are too many already.
  static on(root, o) { const land = o?.land; if (land === MENU) { const g = new Grip(root, o); g.land = MENU; return g.parts.length ? g : null; } if (land ? making >= LAND[land] : busy >= MOST) return null; const g = new Grip(root, o); if (!g.parts.length) return null; g.land = land; if (land) making++; else busy++; return g; }
  constructor(root, { frame = null, seed = 0, colour = null, other = null, magic = false, size = 1, ground = null } = {}) {
    this.root = root; this.seed = seed; this.size = size; this.held = []; const own = new THREE.Color(colorOf(root)), a = colour === null ? own : new THREE.Color(colour), b = other === null ? a.clone().offsetHSL(0, 0, 0.05) : new THREE.Color(other); this.box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const list = clayOf(root), clays = new Map(); this.eyes = list.eyes.map(({ o }) => ({ o, was: o.visible })); root.traverse((o) => { if (o !== root && HELD.test(o.name)) this.held.push({ o, was: o.visible }); });
    this.parts = list.map(({ o, to }) => {
      const from = whole(o.geometry), at = from.attributes, n = at.position.count, m = frame ? frame.clone().multiply(to) : to.clone(), P = new Float32Array(n * 3), C = at.color && o.material.vertexColors ? new Float32Array(n * 3) : null;
      for (let i = 0; i < n; i++) { V.fromBufferAttribute(at.position, i).applyMatrix4(m); P[i * 3] = V.x; P[i * 3 + 1] = V.y; P[i * 3 + 2] = V.z; for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < this.box[k]) this.box[k] = v; if (v > this.box[k + 3]) this.box[k + 3] = v; } if (C) { C[i * 3] = at.color.getX(i); C[i * 3 + 1] = at.color.getY(i); C[i * 3 + 2] = at.color.getZ(i); } }
      const g = new THREE.BufferGeometry(), dye = o.material.color; g.index = from.index; for (const [k, v] of Object.entries(at)) g.setAttribute(k, k === 'position' || k === 'normal' || (k === 'color' && C) ? new THREE.BufferAttribute(new Float32Array(n * 3), 3) : v); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);      // never worked out again: it is small, and there for a moment
      const was = o.material; if (magic && was.emissive) { let c = clays.get(was); if (!c) { c = was.clone(); c.onBeforeCompile = was.onBeforeCompile; c.customProgramCacheKey = was.customProgramCacheKey; clays.set(was, c); } o.material = c; } o.geometry = g; const over_ = (c) => (C && dye ? [c.r / max(0.02, dye.r), c.g / max(0.02, dye.g), c.b / max(0.02, dye.b)] : null); return { o, from, g, was, P, C, n, A: over_(a), B: over_(b), K: ground === null ? null : over_(new THREE.Color(ground)), back: m.clone().invert() };
    });
    this.clays = [...clays].map(([was, own_]) => ({ own: own_, glow: was.emissive.clone(), much: was.emissiveIntensity })); this.b = b; const L = this.lump = lumpOf(this.box, FINGER / size); if (this.parts.length) { this.goals = this.parts.map(({ P, n }) => { const Q = new Float32Array(n * 3), q = [0, 0, 0]; for (let i = 0; i < n; i++) { inLump(L, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], q); Q.set(q, i * 3); } return Q; }); }
  }
  // Puts it in one state, as above. t: how long it has been running. dull: how much of its colours has gone into the lump, if not as much as of its shape.
  pose({ raw, tall, wide = 1 / sqrt(max(0.3, tall)), hold, turn, twist, run, up, lit, into = 0, wilt = 0, side = 0, dull = unit(raw * 1.6) }, t = 0) {
    const L = this.lump, gx = cos(this.seed + turn), gz = sin(this.seed + turn), clear = raw < 0.45;
    this.parts.forEach(({ g, P, C, A, B, K, n, back }, j) => {
      const Q = this.goals[j], to = g.attributes.position.array, tint = C && g.attributes.color.array, e = back.elements;
      for (let i = 0; i < n * 3; i += 3) {
        let x = P[i] + (Q[i] - P[i]) * raw, y = P[i + 1] + (Q[i + 1] - P[i + 1]) * raw - L.y0, z = P[i + 2] + (Q[i + 2] - P[i + 2]) * raw; let k = hold ? 1 - pressed(L, hold, gx, gz, x, z, y) : 1; const h = y / L.h; x -= L.x; z -= L.z;
        if (run) k += run * (0.1 * sin(y * 11 - t * 14 + 2 * sin(x * 7 + z * 5)) + 0.05 * sin(y * 23 + t * 9));
        if (twist) { const w = twist * (h - 0.4), c = cos(w), s = sin(w), u = x * c - z * s; z = x * s + z * c; x = u; } x *= k * wide; z *= k * wide; y *= tall; if (wilt) { const R = (L.h * tall) / wilt, w = max(0, y) / R, cs = cos(side), sn = sin(side), f = z * cs + x * sn, l = x * cs - z * sn, r = R - f, g = R - r * cos(w); y = max(0.02 * L.h * tall, r * sin(w)) + min(0, y); x = g * sn + l * cs; z = g * cs - l * sn; } x += L.x; z += L.z; y += L.y0 + up;
        to[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; to[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; to[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        // Two clays that have not been kneaded together yet lie in streaks.
        if (tint) { const q = dull ? 0.5 + 0.5 * sin(9 * h + 5 * (Q[i] - L.x) + 3 * sin(6 * (Q[i + 2] - L.z) + 5 * h) + (run ? t * 6 : 0)) : 0, m = q * q * (3 - 2 * q), v = 1 + 0.25 * lit; tint[i] = (C[i] + (A[0] + (B[0] - A[0]) * m - C[i]) * dull) * v; tint[i + 1] = (C[i + 1] + (A[1] + (B[1] - A[1]) * m - C[i + 1]) * dull) * v; tint[i + 2] = (C[i + 2] + (A[2] + (B[2] - A[2]) * m - C[i + 2]) * dull) * v; if (K && into) for (let k = 0; k < 3; k++) tint[i + k] += (K[k] - tint[i + k]) * into; }
      }
      g.attributes.position.needsUpdate = true; if (tint) g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    });
    for (const { own, glow, much } of this.clays) { own.emissive.copy(glow).lerp(this.b, 0.85 * lit); own.emissiveIntensity = much + (0.75 - much) * lit; } for (const o of [...this.eyes, ...this.held]) o.o.visible = o.was && clear;
  }
  // The lump of this body turns into that of another, so both of them are made as big as what lies between the two.
  meets(other) { const heft = (g) => Math.cbrt(g.lump.r * g.lump.r * g.lump.high) * g.size, a = heft(this), b = heft(other), mid = sqrt(a * b); this.swell(mid / a); other.swell(mid / b); }
  swell(k) { const { x, y0, z } = this.lump; for (const Q of this.goals) for (let i = 0; i < Q.length; i += 3) { Q[i] = x + (Q[i] - x) * k; Q[i + 1] = y0 + (Q[i + 1] - y0) * k; Q[i + 2] = z + (Q[i + 2] - z) * k; } }
  // It is over: the body has its own clay again, and nobody can tell.
  end() { if (this.over) return; this.over = true; if (this.land === MENU); else if (this.land) making--; else busy--; for (const { o, from, g, was } of this.parts) { if (o.geometry === g) o.geometry = from; o.material = was; g.index = null; g.dispose(); } for (const { own } of this.clays) own.dispose(); for (const { o, was } of [...this.eyes, ...this.held]) o.visible = was; }
}
