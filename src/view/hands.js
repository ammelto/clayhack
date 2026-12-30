// Puts what is really wielded and carried into a body's hands, if it has hands to put it in.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { tint } from './tint.js';

// `thing(slot)` is what that hand holds. When `sure` is false and it is empty, whatever the sculptor put there stays.
export function arm(body, thing, sure, changed) {
  for (const [slot, flip, size] of [['weapon', -Math.PI / 2, 0.8], ['shield', Math.PI / 2, 0.62]]) {
    const hand = body.getObjectByName(slot), t = thing(slot), off = slot === 'shield' && body.getObjectByName('off'); if (off) off.visible = !t;      // a hand with a shield on it lets go of what the sculptor gave it
    if (!hand || (!t && !sure)) continue;
    hand.clear(); if (!t) { changed?.(); continue; }
    const hold = (m) => {
      if (hand.userData.holding !== t) return; hand.clear();
      const o = tint(m.clone(), t.tint), g = new THREE.Group(); o.rotation.y = -(m.userData.yaw || 0); g.add(o); if (m.userData.flat) g.rotation.x = flip;
      g.scale.setScalar(size); if (slot === 'weapon') { g.position.y = m.userData.flat ? 0.16 : -0.05; clear(g); } hand.add(g); changed?.();
    };
    hand.userData.holding = t; const m = shelf.get(t, hold); if (m) hold(m);
  }
}

// Long things are held low on the shaft, and wide ones by the end that is nearest, or they would go through a cloak or the hero.
const BUTT = 0.12, SIDE = 0.03, LEAN = 0.08;
export function clear(g) {
  g.updateMatrixWorld(true); const p = new THREE.Vector3(), low = new THREE.Vector3(0, 0, 0); let head = 0;
  const each = (f) => g.traverse((m) => { const a = m.isMesh && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) f(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); });
  each((q) => { low.y = Math.min(low.y, q.y); }); each((q) => { if (q.y < low.y + 0.2) low.x = Math.min(low.x, q.x); else head = Math.min(head, q.x); });
  const up = Math.max(0, -low.y - BUTT), out = Math.max(0, -low.x - SIDE), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), head < -0.11 ? -LEAN : LEAN * Math.min(1, up / 0.05));      // a wide head leans away from the brim of a hat
  g.position.y += up; g.position.x += out; g.position.applyQuaternion(turn); g.quaternion.premultiply(turn);
}

// See-through clay, for the invisible and for what is only sensed.
export function thin(o, opacity) {
  o.traverse((m) => {
    if (!m.isMesh) return; const from = m.material, c = from.clone(); c.onBeforeCompile = from.onBeforeCompile; c.customProgramCacheKey = from.customProgramCacheKey;
    c.transparent = true; c.opacity = opacity; m.material = c; m.castShadow = false;
  });
}
