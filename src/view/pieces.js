// What came out of the kiln, as it stands on a shelf ever after (shed.js): whoever got away is glazed, whoever cracked stands there split, with a piece or two beside them, and of whoever burst there are the boots, the
// face and the shards, which somebody has swept together and kept. It is what the end of their game has shown (ending.js, sculpture/room/furnish.js), only small.
import * as THREE from 'three';
import { madeBy } from '../models/form/finish.js';
import { bisque, dip } from './sculpture/glaze.js';
import { remains } from './sculpture/room/remains.js';
import { finishOf } from './sculptor.js';

const WIDE = { burst: [0.42, 0.66], cracked: [0.5, 0.62] };      // how far from the middle the shards lie: [the nearest, the farthest]
const again = (from, how) => { const m = from.clone(); m.onBeforeCompile = from.onBeforeCompile; m.customProgramCacheKey = from.customProgramCacheKey; return how(m); };
// piece: { who, kin, xl, fate } (game/venue.js). model: their own (specOfPiece in shed.js), which is used up. high: how high somebody stands who is still whole. It stands at y = 0, and is the same each time for the same seed. userData.made: the shapes that were made only for it, to be thrown away with it.
export function pieceOf(model, { who, fate }, high, seed = 1) {
  madeBy(model, finishOf(who)); model.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(model), had = new Set(), made = new Set(); model.traverse((o) => { if (o.isMesh) had.add(o.geometry); }); const k = high / Math.max(0.2, box.max.y - box.min.y), g = new THREE.Group();
  if (fate === 'glazed') { const in_ = new THREE.Group(); in_.add(model); in_.scale.setScalar(k); in_.position.y = -box.min.y * k; model.traverse((o) => { if (o.isMesh && o.material?.color) o.material = again(o.material, (m) => dip(m, 'survivor')); }); g.add(in_); }
  else { g.add(remains(model, fate, k, { ring: WIDE[fate].map((r) => r * high / 1.3), seed })); g.traverse((o) => { if (o.isMesh && o.material?.color) o.material = again(o.material, bisque); }); }
  g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (!had.has(o.geometry)) made.add(o.geometry); }); g.userData.made = [...made]; return g;
}
