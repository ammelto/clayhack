// The arms of the sculptors keep off the hero and the floors round them.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OFF } from '../src/view/rigs.js';
import { tiltAt } from '../src/view/zoom.js';
import { LEANS, NEVER, armOf, covers, inPicture, leanFor, wayOut } from '../src/view/arms.js';

const camera = new THREE.PerspectiveCamera(30, 1.4, 0.1, 100); const stand = (c, zoom) => { const a = tiltAt(zoom), d = OFF * zoom; c.position.set(18, 0.2 + Math.sin(a) * d, 7 + Math.cos(a) * d); c.lookAt(18, 0.2, 7); }; stand(camera, 1); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
const hero = { x: 18, y: 0.6, z: 7, r: 1.25, cost: NEVER }, room = []; for (let x = 14; x <= 21; x++) for (let z = 5; z <= 8; z++) room.push({ x, y: 0.2, z, r: 0.4, cost: 3 }); const picture = inPicture([hero, ...room], camera);
describe('an arm', () => {
  it('covers the hero when it goes straight up in front of them, and is seen to', () => { expect(covers(armOf('hand-pinch', 18, 1.25, 9.6), LEANS[0], picture, camera)).toBeGreaterThanOrEqual(NEVER); });
  it('leans so that it covers neither them nor the room, from any side there is clay on', () => { for (const [x, z] of [[18, 10.4], [15, 10.4], [23.6, 7], [12.2, 7], [24, 10], [12, 4], [24, 3]]) for (const side of [1, -1]) { const { q, cost } = leanFor([armOf('hand-pinch', x, 1.25, z, side)], picture, camera); expect(cost, `${x} ${z} ${side}`).toBe(0); expect(covers(armOf('hand-pinch', x, 1.25, z, side), q, picture, camera)).toBe(0); expect(wayOut(side, q).normalize().y).toBeGreaterThan(0.1); } });
  it('stays as it is for as long as that will do', () => { const { q } = leanFor([armOf('hand-pinch', 23.6, 1.25, 7)], picture, camera); expect(leanFor([armOf('hand-pinch', 23.7, 1.25, 7.1)], picture, camera, q).q).toBe(q); });
  it('is not the only one: when two hands hold something, neither of them is in the way, from near by or from far off', () => {
    for (const zoom of [0.6, 1, 1.6, 2.2]) {
      const c = new THREE.PerspectiveCamera(30, 1.4, 0.1, 200); stand(c, zoom); c.updateMatrixWorld(); const seen = inPicture([hero, ...room], c);
      for (const [x, z] of [[18, 11.6], [21, 11.3], [15, 11.3], [25, 8], [11, 8]]) { const arms = [-1, 1].map((s) => armOf('hand-set', x + s * 0.8, 1.25, z, s)), { q, cost } = leanFor(arms, seen, c); expect(cost, `${zoom}: ${x} ${z}`).toBe(0); for (const a of arms) expect(covers(a, q, seen, c)).toBe(0); }
    }
  });
});
