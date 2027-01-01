// What came out of the kiln, as it stands on a shelf ever after (shed.js, classroom.js): a small diorama of a game that is over, with a piece of land, what the class builds there, and the hero. Whoever got away is glazed, whoever cracked
// stands there split, with a piece or two beside them, and of whoever burst there are the boots, the face and the shards, which somebody has swept together and kept. It is what the end of their game has shown (ending.js, sculpture/room/furnish.js),
// only small. What is on one, and where, is said in kept.js.
import * as THREE from 'three';
import { madeBy } from '../models/form/finish.js';
import { LAND, plotOf, seedOf } from './kept.js';
import { bisque, dip, kiln } from './sculpture/glaze.js';
import { remains } from './sculpture/room/remains.js';
import { finishOf } from './sculptor.js';

const WIDE = { burst: [0.42, 0.66], cracked: [0.5, 0.62] };      // how far from the middle the shards lie: [the nearest, the farthest]
const again = (from, how) => { const m = from.clone(); m.onBeforeCompile = from.onBeforeCompile; m.customProgramCacheKey = from.customProgramCacheKey; return how(m); };
// piece: { who, kin, xl, fate } (game/venue.js). model: their own (specOfPiece in kept.js), which is used up. high: how high somebody stands who is still whole. It stands at y = 0, and is the same each time for the same seed. userData.made: the shapes that were made only for it, to be thrown away with it.
export function pieceOf(model, { who, fate }, high, seed = 1) {
  madeBy(model, finishOf(who)); model.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(model), had = new Set(), made = new Set(); model.traverse((o) => { if (o.isMesh) had.add(o.geometry); }); const k = high / Math.max(0.2, box.max.y - box.min.y), g = new THREE.Group();
  if (fate === 'glazed') { const in_ = new THREE.Group(); in_.add(model); in_.scale.setScalar(k); in_.position.y = -box.min.y * k; model.traverse((o) => { if (o.isMesh && o.material?.color) o.material = again(o.material, (m) => dip(m, 'survivor')); }); g.add(in_); }
  else { g.add(remains(model, fate, k, { ring: WIDE[fate].map((r) => r * high / 1.3), seed })); g.traverse((o) => { if (o.isMesh && o.material?.color) o.material = again(o.material, bisque); }); }
  g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (!had.has(o.geometry)) made.add(o.geometry); }); g.userData.made = [...made]; return g;
}
// All of it: the hero on their land, among what they built. models: one of each of partsOf (kept.js), in that order, which are used up. It was all fired together, so it is as matt as the big one is.
export function dioramaOf([land, ...rest], piece) {
  const { w, d, back, built, hero } = plotOf(piece), g = new THREE.Group(), fired = (o) => { o.traverse((m) => { if (m.isMesh && m.material?.color) m.material = kiln(m.material); }); return o; }, me = rest.pop();
  const put = (o, x, y, z, turn, k = 1) => { const at = new THREE.Group(); at.add(o); at.position.set(x, y, z); at.rotation.y = turn; at.scale.setScalar(k); g.add(at); return at; }; put(fired(land), 0, 0, 0, back ? Math.PI : 0).scale.set(w / LAND.w, 1, d / LAND.d);
  built.forEach((b, i) => put(fired(rest[i]), b.x, LAND.high - 0.012, b.z, b.turn, b.size)); const who = pieceOf(me, piece, hero.high, seedOf(piece) % 40 + 1); put(who, hero.x, LAND.high, hero.z, hero.turn); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData.made = who.userData.made; return g;
}
