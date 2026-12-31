// The hero dies. All the strength goes out of the clay: the knees give, and then the whole figure topples to one side until its head is on the floor, like clay that is too wet to stand. It is still all there, for the hand to
// pick up (ending.js), or to be pushed up again if the player goes on in practice mode (actors.js).
import * as THREE from 'three';
import { clayOf } from '../models/bodies/dented.js';
import { still, Grip } from './grip.js';

// SIDE: which way they go over (grip.js). It is not straight forwards: from above or behind that looks like a bow.
export const SIDE = 1.15, FALLS = 0.9, RISES = 0.6, LIES = 0.85;      // seconds: to sink down, to come up again, and how long the hero lies there before anything is asked
const { PI, max, min, sin } = Math, unit = (t) => max(0, min(1, t)), soft = (t) => { t = unit(t); return t * t * (3 - 2 * t); }, OVER = 2.3, SHUT = 0.08;      // OVER: how far over the head ends up, in radians. SHUT: how open the eyes are then

// How the clay is, p of the way down (0 to 1). First a start, as if struck, then the knees, and the head last: it lands, gives a little, and stays.
export function slumped(p) {
  p = unit(p); if (!p) return { ...still }; const start = sin(PI * unit(p / 0.2)), knees = soft((p - 0.1) / 0.55), head = soft((p - 0.22) / 0.6) ** 1.4, lands = sin(PI * unit((p - 0.82) / 0.18));
  return { ...still, tall: 1 + 0.07 * start - 0.36 * knees - 0.06 * lands, wide: 1 + 0.18 * knees + 0.06 * lands, raw: 0.18 * head, twist: 0.25 * head, wilt: OVER * head, side: SIDE };
}
// Pushed up again, p of the way: the same backwards, but held by fingers, which squeeze it straight.
export function raised(p) { p = unit(p); if (p >= 1) return { ...still }; const q = unit(1 - soft(p)), s = slumped(q * 0.82); return { ...s, tall: s.tall + 0.08 * sin(PI * p), hold: 0.55 * sin(PI * unit(p * 1.05)) * Math.abs(sin(PI * 2 * p)), turn: p < 0.5 ? 0 : 2.2 }; }

// Where a point goes when what it is on is bent over, `wilt` radians over its whole height, to the `side`. H: how high it is. Returns how far it is turned there. Nothing goes into the floor.
export function bent(v, wilt, H, side = 0) { if (!wilt) return 0; const R = H / wilt, a = max(0, v.y) / R, c = Math.cos(side), s = sin(side), f = v.z * c + v.x * s, l = v.x * c - v.z * s, r = R - f, g = R - r * Math.cos(a); v.x = g * s + l * c; v.z = g * c - l * s; v.y = max(0.02 * H, r * sin(a)) + min(0, v.y); return a; }

// Does that to a body. What is not clay of the body itself, the eyes and what is in the hands, goes along in one piece.
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), T = new THREE.Quaternion(), HELD = /^(weapon|shield|off)$/;
export class Slump {
  static on(me, o) { const grip = Grip.on(me, o); return grip ? new Slump(me, grip) : null; }
  constructor(me, grip) {
    this.me = me; this.grip = grip; this.loose = []; const eyes = new Set(clayOf(me).eyes.map((e) => e.o)); me.updateMatrix();
    const look = (o, up) => { for (const c of o.children) { c.updateMatrix(); if (eyes.has(c) || HELD.test(c.name)) this.loose.push({ o: c, up, back: up.clone().invert(), was: c.matrix.clone(), eye: eyes.has(c), at: c.position.clone(), turn: c.quaternion.clone(), size: c.scale.clone() }); else look(c, up.clone().multiply(c.matrix)); } }; look(me, new THREE.Matrix4());
  }
  pose(form, t = 0) {
    this.grip.pose(form, t); const { lump: L } = this.grip, over = form.wilt || 0, shut = over / OVER, wide = form.wide ?? 1 / Math.sqrt(max(0.3, form.tall));
    for (const l of this.loose) {
      M.copy(l.up).multiply(l.was).decompose(P, Q, S); P.x = L.x + (P.x - L.x) * wide; P.z = (P.z - L.z) * wide; P.y = (P.y - L.y0) * form.tall; const a = bent(P, over, L.h * form.tall, form.side); X.set(Math.cos(form.side || 0), 0, -sin(form.side || 0)); P.z += L.z; P.y += L.y0; Q.premultiply(T.setFromAxisAngle(X, a)); M.compose(P, Q, S).premultiply(l.back).decompose(l.o.position, l.o.quaternion, l.o.scale);
      if (l.eye) l.o.scale.y *= max(SHUT, 1 - 1.6 * shut);
    }
  }
  end() { this.grip.end(); for (const l of this.loose) { l.o.position.copy(l.at); l.o.quaternion.copy(l.turn); l.o.scale.copy(l.size); } }
}
