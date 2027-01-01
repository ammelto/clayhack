// The lamps on the finished sculpture, once it is dark in the clay class: three of them, as for a photograph (SHOW in daylight.js). The key is warm and comes from the front, on the left. The fill, from the
// other side, is weaker and cooler, so that nothing is lost in the shadows. The one behind draws a bright edge round everything, so that it stands out from the dark room. They shine on the
// sculpture and the table round it, and the room is left to the moon. They go round with whoever looks, as if the table were a turntable, so it is well lit from every side.
import * as THREE from 'three';
import { SHOW } from './daylight.js';

const OFF = 3.4, WIDE = 1.02, UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), { asin, max, min, tan } = Math;      // OFF: how far away they are, and WIDE how much more than the sculpture they shine on, in halves of its size

export class Lamps {
  // sun: what else there is, with a shadow of its own. whole: the box of the sculpture. much: how bright they are, from 0 to 1.
  constructor(scene, sun, whole, much) {
    this.sun = sun; this.much = much; this.stale = true; this.mid = whole.getCenter(new THREE.Vector3()); this.r = whole.getSize(P).length() / 2; this.far = OFF * this.r; this.g = new THREE.Group(); scene.add(this.g); this.all = {};
    for (const [name, { from, color, much: own }] of Object.entries(SHOW)) { const l = (this.all[name] = new THREE.SpotLight(color, own * much, 0, asin(min(1, WIDE / OFF)), 0.75, 0)); l.userData = { from: new THREE.Vector3(...from).normalize(), full: own * much }; l.target.position.copy(this.mid); this.g.add(l, l.target); }
    const { key } = this.all, s = key.shadow; key.castShadow = true; s.mapSize.set(2048, 2048); s.bias = -0.0004; s.normalBias = 0.035; s.camera.near = max(0.5, this.far - 1.5 * this.r); s.camera.far = this.far + 2.5 * this.r; this.look({ x: 0, y: 0, z: 0, turn: 0 }, 1e3);
  }
  // at: what is looked at, and from where (view.js). r: how much round it is in the picture: all of the shadow is for that. away: nothing of the sculpture is in the picture, so they are off.
  // Only the shadow that is needed is drawn anew each time. That of the sun, which does not move, waits until there is something else for it to fall from.
  look(at, r, away = false) {
    const { key } = this.all, s = key.shadow, c = s.camera, spread = tan(key.angle); for (const l of Object.values(this.all)) { l.intensity = away ? 0 : l.userData.full; l.position.copy(l.userData.from).applyAxisAngle(UP, at.turn).multiplyScalar(this.far).add(this.mid); l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
    c.clearViewOffset(); c.fov = THREE.MathUtils.radToDeg(2 * key.angle); c.aspect = 1; c.updateProjectionMatrix(); c.position.copy(key.position); c.lookAt(this.mid); c.updateMatrixWorld();
    P.set(at.x, at.y, at.z); const part = min(1, r / (c.position.distanceTo(P) * spread)); P.project(c); if (part < 1) c.setViewOffset(1, 1, (P.x + 1 - part) / 2, (1 - P.y - part) / 2, part, part);
    s.autoUpdate = !away; const sun = this.sun.shadow; sun.autoUpdate = away; if (this.stale || this.was !== away) { sun.needsUpdate = true; s.needsUpdate ||= !away; this.stale = false; this.was = away; }
  }
  done() { this.g.removeFromParent(); for (const l of Object.values(this.all)) l.dispose(); }
}
