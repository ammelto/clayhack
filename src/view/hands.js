// Puts what is really wielded and carried into a body's hands, if it has hands to put it in.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { tint } from './tint.js';

// `thing(slot)` is what that hand holds. When `sure` is false and it is empty, whatever the sculptor put there stays.
export function arm(body, thing, sure, changed) {
  for (const [slot, flip, size] of [['weapon', -Math.PI / 2, 0.8], ['shield', Math.PI / 2, 0.62]]) {
    const hand = body.getObjectByName(slot), t = thing(slot); if (!hand || (!t && !sure)) continue;
    hand.clear(); if (!t) { changed?.(); continue; }
    const hold = (m) => {
      if (hand.userData.holding !== t) return; hand.clear();
      const o = tint(m.clone(), t.tint), g = new THREE.Group(); o.rotation.y = -(m.userData.yaw || 0); g.add(o); if (m.userData.flat) g.rotation.x = flip;
      g.scale.setScalar(size); if (slot === 'weapon') g.position.y = m.userData.flat ? 0.16 : -0.05; hand.add(g); changed?.();
    };
    hand.userData.holding = t; const m = shelf.get(t, hold); if (m) hold(m);
  }
}

// See-through clay, for the invisible and for what is only sensed.
export function thin(o, opacity) {
  o.traverse((m) => {
    if (!m.isMesh) return; const from = m.material, c = from.clone(); c.onBeforeCompile = from.onBeforeCompile; c.customProgramCacheKey = from.customProgramCacheKey;
    c.transparent = true; c.opacity = opacity; m.material = c; m.castShadow = false;
  });
}
