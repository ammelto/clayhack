// Where a doll touches the floor, and how it puts its feet there. A footprint is where a foot has come down, and never anywhere else: so the place is
// chosen first, the foot reaches for it, and the clay is pressed as it lands (actors.js).
import * as THREE from 'three';

export const STRIDE = 0.075;      // how far the foot that leads lands ahead of the body, and the other behind it, for someone of middling size
const REACH = 0.15;               // how far a foot can be from where it hangs before it has to come along
const LOW = 0.035, GRID = 0.028, MOST = 8, known = new WeakMap();

// What of a model rests on the floor, each patch by itself: [{ x, z, w, l, kind }], w and l half its width and length. It faces +z and stands on y = 0.
// What it holds does not count. Someone in a robe has two feet under it.
export function solesOf(model) {
  if (known.has(model)) return known.get(model); const cells = new Map(), p = new THREE.Vector3(), M = new THREE.Matrix4(), out = [], points = []; model.updateMatrixWorld(true); const home = model.matrixWorld.clone().invert();
  const look = (o) => {
    if (/^(weapon|shield|off)$/.test(o.name)) return; const a = o.isMesh && o.geometry.attributes.position; o.children.forEach(look); if (!a) return; M.multiplyMatrices(home, o.matrixWorld);
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(M); if (p.y < 0.15) points.push(p.x, p.y, p.z); }
  }; look(model); let under = 0.15; for (let i = 1; i < points.length; i += 3) under = Math.min(under, points[i]); under = Math.max(0, under) + LOW;      // some were made a little off the floor
  for (let i = 0; i < points.length; i += 3) {
    p.fromArray(points, i); if (p.y > under) continue; const x = Math.round(p.x / GRID), z = Math.round(p.z / GRID), key = `${x},${z}`, c = cells.get(key); if (!c) cells.set(key, { x, z, b: [p.x, p.x, p.z, p.z] }); else { c.b[0] = Math.min(c.b[0], p.x); c.b[1] = Math.max(c.b[1], p.x); c.b[2] = Math.min(c.b[2], p.z); c.b[3] = Math.max(c.b[3], p.z); }
  }
  for (const [key, first] of cells) {
    cells.delete(key); const b = [...first.b], todo = [first];
    while (todo.length) { const { x, z } = todo.pop(); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = `${x + i},${z + j}`, c = cells.get(k); if (!c) continue; cells.delete(k); todo.push(c); b[0] = Math.min(b[0], c.b[0]); b[1] = Math.max(b[1], c.b[1]); b[2] = Math.min(b[2], c.b[2]); b[3] = Math.max(b[3], c.b[3]); } }
    const w = (b[1] - b[0]) / 2, l = (b[3] - b[2]) / 2; if (w + l > 0.03) out.push({ x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2, w: Math.max(0.03, w), l: Math.max(0.03, l), kind: Math.max(w, l) < 0.13 ? 'paw' : 'pad' });
  }
  out.sort((a, b) => b.w * b.l - a.w * a.l); let soles = out.slice(0, MOST);
  if (model.getObjectByName('arm-right')) { const hip = Math.abs(model.getObjectByName('foot-right')?.position.x ?? 0.1); soles = [-1, 1].map((side) => ({ x: side * hip, z: 0.05, w: 0.066, l: 0.115, kind: 'boot', side })); }
  known.set(model, soles); return soles;
}

// Where someone's feet will be, once they stand at x, z and look the way of `turn`. `lead` is the foot that goes first, -1 or 1, or 0 for neither.
export function planted(soles, x, z, turn, lead = 0, size = 1) {
  const s = Math.sin(turn), c = Math.cos(turn); return soles.map((o) => { const along = o.z * size + (o.side && lead ? STRIDE * size * (o.side === lead ? 1 : -1) : 0), side = o.x * size; return { x: x + side * c + along * s, z: z - side * s + along * c, turn, w: o.w * size, l: o.l * size, kind: o.kind, side: o.side }; });
}

// The legs of a two-legged body. Each is a joint at the hip and another at the ankle. Clay has no knees: it leans, and stretches a little. Some have hardly any leg, and only their feet move (leg is null).
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(1, 0, 0);
export class Legs {
  static of(model) { const parts = [-1, 1].map((side) => { const name = side > 0 ? 'right' : 'left', leg = model.getObjectByName(`leg-${name}`), foot = model.getObjectByName(`foot-${name}`); return foot && { side, leg: leg || null, foot, hip: leg?.position.clone(), ankle: foot.position.clone() }; }); return parts.every(Boolean) ? new Legs(model, parts) : null; }
  constructor(model, parts) { this.model = model; this.parts = parts; }
  rest() { for (const { leg, foot, ankle } of this.parts) { leg?.quaternion.identity(); leg?.scale.set(1, 1, 1); foot.position.copy(ankle); foot.quaternion.identity(); } }
  // Somewhere in the middle of a step: where each foot is from where it hangs, [forward, up, tipped with its toes down] (gaits.js), the one that leads first.
  swing([first, second], lead) {
    for (const { side, leg, foot, hip, ankle } of this.parts) { const [far, up, tip] = side === lead ? first : second; foot.position.set(ankle.x, ankle.y + up, ankle.z + far); foot.quaternion.setFromAxisAngle(ACROSS, tip); if (leg) stretch(leg, A.copy(ankle).sub(hip), B.copy(foot.position).sub(hip)); }
  }
  // Puts each foot flat on the floor at `floor`, at its own one of `spots` (as from planted), or as near as it can get. The body must be in place.
  // Returns how far the one that is furthest out still has to go.
  reach(spots, floor, size) {
    const { model } = this; model.updateWorldMatrix(true, false); N.copy(model.matrixWorld).invert(); model.matrixWorld.decompose(A, Q, S); Q.invert(); let short = 0;
    for (const { side, leg, foot, hip, ankle } of this.parts) {
      const to = spots.find((s) => s.side === side); if (!to) continue; if (!leg) { foot.position.copy(ankle); foot.quaternion.identity(); continue; } const back = 0.03 * size;      // the ankle is behind the middle of the foot
      A.copy(ankle).applyMatrix4(model.matrixWorld); B.set(to.x - Math.sin(to.turn) * back, floor + ankle.y * size, to.z - Math.cos(to.turn) * back).sub(A); const far = B.length(), most = REACH * size; if (far > most) { B.multiplyScalar(most / far); short = Math.max(short, far - most); }
      foot.position.copy(A.add(B).applyMatrix4(N)); foot.quaternion.copy(Q).multiply(T.setFromAxisAngle(UP, to.turn));
      stretch(leg, A.copy(ankle).sub(hip), B.copy(foot.position).sub(hip));
    }
    return short;
  }
}
// Turns a leg about its hip, and makes it longer or shorter, so that what was at `from` comes to `to`. Both are from the hip.
export function stretch(leg, from, to) {
  const k = Math.sqrt(Math.max(0.05, (to.lengthSq() - from.x * from.x - from.z * from.z) / (from.y * from.y))); leg.scale.set(1, k, 1);
  leg.quaternion.setFromUnitVectors(from.setY(from.y * k).normalize(), to.normalize());
}
// With reduced motion the feet are only put down: which spots they go for, `p` of the way (0 to 1) through a step: the one that leads for its new place at once, the other from halfway.
export const stepping = (was, to, lead, p) => to.map((s) => (s.side === lead || p > 0.45 || !was ? s : was.find((o) => o.side === s.side) || s));
