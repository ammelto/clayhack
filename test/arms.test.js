// The arms of the sculptors keep off the hero and the floors round them.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LEANS, NEVER, covers, inPicture, leanFor, wayOut } from '../src/view/arms.js';

const camera = new THREE.PerspectiveCamera(30, 1.4, 0.1, 100); camera.position.set(18, 10.2, 15.6); camera.lookAt(18, 0, 7); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
const hero = { x: 18, y: 0.6, z: 7, r: 1.25, cost: NEVER }, room = []; for (let x = 14; x <= 21; x++) for (let z = 5; z <= 8; z++) room.push({ x, y: 0.2, z, r: 0.4, cost: 3 }); const picture = inPicture([hero, ...room], camera);
describe('an arm', () => {
  it('covers the hero when it goes straight up in front of them, and is seen to', () => { expect(covers(18, 1.25, 9.6, 1, LEANS[0], picture, camera)).toBeGreaterThanOrEqual(NEVER); });
  it('leans so that it covers neither them nor the room, from any side there is clay on', () => { for (const [x, z] of [[18, 10.4], [15, 10.4], [23.6, 7], [12.2, 7], [24, 10], [12, 4], [24, 3]]) for (const side of [1, -1]) { const { q, cost } = leanFor(x, 1.25, z, [side], picture, camera); expect(cost, `${x} ${z} ${side}`).toBe(0); expect(covers(x, 1.25, z, side, q, picture, camera)).toBe(0); expect(wayOut(side, q).normalize().y).toBeGreaterThan(0.1); } });
  it('stays as it is for as long as that will do', () => { const { q } = leanFor(23.6, 1.25, 7, [1], picture, camera); expect(leanFor(23.7, 1.25, 7.1, [1], picture, camera, q).q).toBe(q); });
});
