// What the sculptor's hands do to clay at the end of a game (hall.js). Two palms start at the hero and rub outwards. Before them the dungeon swells up a
// little and is pressed down, under them it is spread into a floor, and what lies further back is gathered into a ridge, to pull a wall out of.
// Everything here goes by how far the palms have come, so it looks the same however it is reached, and nothing moves until a hand is there.
import * as THREE from 'three';

const PRESS = 0.9, SWELL = 1.2, UNDER = -0.42, bell = (x) => Math.exp(-x * x), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
export const START = -2.6;      // how far the palms have come before anything has been touched

// The palms are `far` out from the hero, and at `at` from front to back: there the clay is ahead of the rest. Returns how far out it is spread at z.
export const spread = (far, at, z) => far + 0.42 * bell((z - at) / 0.9) - 0.16 + 0.07 * Math.sin(z * 4.1) + 0.04 * Math.sin(z * 9.7 + 1);

// How high clay may stand at x, z where a palm or its sleeve (hand-rub, props/hands.js) lies over it: it gives way under them, or they would go through it.
// palms: where the left one and the right one are, from the hero. slab.js has the same in its shader.
export const SLEEVE = { from: 0.72, out: 0.425, up: 0.2, palm: 0.75, arm: 0.5, tip: 1.2, side: 3 };
export function under(palms, x, z) {
  const { from, out, up, palm, arm, tip, side } = SLEEVE; let high = Infinity;
  palms.forEach((p, i) => { const dz = z - p.z, along = Math.max(0, dz - from), off = Math.max(0, Math.abs((i ? 1 : -1) * (x - p.x) - out * along) - mix(palm, arm, clamp(along))) + Math.max(0, -tip - dz); high = Math.min(high, p.y + 0.02 + up * along + side * off); }); return high;
}
const WALL = 1.45;      // no wall is higher

// What becomes of a thing at x, z (from the hero) once the clay is spread out to `edge` there. back, front: where the new floor is. lift: 0 to 1, how much
// of the ridge has gone up into the wall. Returns null for what has not been touched, or { x, y, z: how far it is moved, tall, wide: how it is stretched }.
export function worked(x, z, edge, { back, front, lift = 0 }) {
  const ahead = Math.abs(x) - edge - PRESS; if (ahead >= SWELL) return null; const side = Math.sign(x) || 1;
  if (ahead > 0) { const q = (1 - ahead / SWELL) ** 2; return { x: side * 0.28 * q, y: 0, z: 0, tall: 1 + 0.3 * q, wide: 1 }; }
  const p = ease(clamp(-ahead / PRESS)), out = side * 0.28 * (1 - p), flat = { x: out, y: UNDER * p, z: 0, tall: mix(1.3, 0.1, p), wide: 1 + 0.2 * p };
  if (z > back && z < front) return p < 1 ? flat : { ...flat, tall: 0, wide: 0 };
  // Outside the new floor. In front it is tucked in under its edge; at the back it makes the ridge.
  const go = ease(clamp(-ahead / 2.4)); if (z >= front) return go < 1 ? { ...flat, z: (front - 0.4 - z) * go } : { ...flat, tall: 0, wide: 0 };
  const heap = 0.75 * (1 - lift) * (0.75 + 0.25 * Math.sin(x * 5.3 + z)); return { x: out, y: mix(0, 0.06, go) - 0.5 * lift, z: (back - 0.18 - 0.1 * Math.abs(Math.sin(z * 7 + x)) - z) * go, tall: heap <= 0 ? 0 : mix(1.3, heap, go), wide: lift < 1 ? mix(1, 1.15, go) : 0 };
}

// The dungeon around the hero, while hands are on it: tiles that are drawn in crowds, things that stand by themselves, and the slab it is all dug into, which
// is pressed flat in its own way (`rub`, see slab.js).
export class Clay {
  constructor({ tiles = [], things = [], beds = [] }, at) {
    this.at = at; this.beds = beds; this.crowds = tiles.filter((m) => m.count).map((m) => ({ m, n: m.count, was: m.instanceMatrix.array.slice(0, m.count * 16) }));
    this.things = things.map((o) => ({ o, at: o.position.clone(), size: o.scale.clone() }));
  }
  // far, at: as for spread(). room: as for worked(). sink: how far the slab has gone down into the dark, and what stands on it (`rides`) with it. palms: as for under().
  work(far, at, room, sink = 0, palms = []) {
    const { x: X, y: Z } = this.at, to = (x, z) => worked(x, z, spread(far, at, clamp(z, room.back, room.front)), room);
    for (const { m, n, was } of this.crowds) {
      const a = m.instanceMatrix.array, down = m.userData?.rides ? sink : 0; for (let i = 0; i < Math.min(n, m.count) * 16; i += 16) {
        for (let j = 0; j < 16; j++) a[i + j] = was[i + j]; const x = was[i + 12] - X, z = was[i + 14] - Z, w = to(x, z), low = palms.length ? clamp(under(palms, x, z) / WALL, 0.05) : 1; if (low < 1) { a[i + 1] *= low; a[i + 5] *= low; a[i + 9] *= low; a[i + 13] *= low; } a[i + 13] -= down; if (!w) continue;
        for (const c of [0, 4, 8]) { a[i + c] *= w.wide; a[i + c + 1] *= w.tall; a[i + c + 2] *= w.wide; } a[i + 12] += w.x; a[i + 13] = a[i + 13] * w.tall + w.y; a[i + 14] += w.z;
      }
      m.instanceMatrix.needsUpdate = true;
    }
    for (const { o, at: p, size } of this.things) { const w = to(p.x - X, p.z - Z); if (!w) continue; const wide = w.wide && Math.max(w.wide, Math.min(1.5, 1 / Math.sqrt(Math.max(0.1, w.tall)))); o.position.set(p.x + w.x, p.y * w.tall + w.y, p.z + w.z); o.scale.set(size.x * wide || 1e-3, size.y * w.tall || 1e-3, size.z * wide || 1e-3); }
    for (const b of this.beds) { b.position.y = -sink; b.userData.rub?.(far, at, room, this.at, palms); }
  }
  // As it was. The next game is played on the same clay.
  restore() { for (const { o, at, size } of this.things) { o.position.copy(at); o.scale.copy(size); } for (const b of this.beds) { b.position.y = 0; b.userData.rub?.(null); } }
}

// A piece of the hall while it is still soft. Its shape is its own until it is done, and then it is the finished piece's again.
export class Dough {
  constructor(model) { this.parts = []; model.updateMatrixWorld(true); const home = model.parent ? model.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); model.traverse((o) => { if (o.isMesh) this.parts.push({ o, whole: o.geometry, soft: null, to: home.clone().multiply(o.matrixWorld) }); }); }
  // move(v): where a point of the finished piece is just now. The points are as the piece's parent sees them.
  shape(move) {
    const v = new THREE.Vector3(); for (const p of this.parts) {
      if (!p.soft) { p.soft = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.whole.attributes)) p.soft.setAttribute(k, k === 'position' ? a.clone() : a); p.soft.setIndex(p.whole.index); p.soft.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40); p.back = p.to.clone().invert(); }
      const from = p.whole.attributes.position, into = p.soft.attributes.position; for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i).applyMatrix4(p.to); move(v); v.applyMatrix4(p.back); into.setXYZ(i, v.x, v.y, v.z); } into.needsUpdate = true; p.o.geometry = p.soft;
    }
  }
  show(on) { for (const p of this.parts) p.o.visible = on; }
  done() { for (const p of this.parts) { p.o.geometry = p.whole; p.soft?.dispose(); p.soft = null; } }
}
