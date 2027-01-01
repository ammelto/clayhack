// "In what direction?" While that is asked, eight arrows of clay come up round the hero, each with the key for it cut into it. They hang a little over the floor, so that they are nobody's to pick up, and are gone once it is answered.
// The arrow that a mouse, a stick or a thumb points at is another colour and stands out. They keep to the eight ways of the map and to what can be seen of it, but the keys on them go by the picture, as the keys themselves do (controls/schemes.js).
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { DELTA, ahead } from '../ui/controls/schemes.js';
import { SHAPE } from '../models/props/aim.js';
import { arrange, clearing } from './clearing.js';
import { TOP } from './dig.js';
import { plaque, wipe } from './plaque.js';

const OUT = 0.92, HIGH = 0.2, THICK = 0.092, UNIT = 0.27, COMES = [0.35, 0.8, 1.12, 1], SLANT = 0.9, PICKED = 1.2, CUT = 0.27, HEAD = 1.9, OVER = 0.14, NEARER = 0.75, MOST = 3.2, PART = 0.7, LONG = 0.35, BODY = [0.3, 0.3, 1.25], HOLDS = [0.8, 1.1], MORE = 1.25, REST = 0.5;      // OUT: how far from the hero. HIGH: over the floor. THICK: how thick one is. UNIT: how big a unit of the model is here. COMES: how big it is in its first poses. SLANT: the slanting ones are smaller. CUT: how big the letter is. HEAD: how high a hero is with a hat on, and what hides an arrow behind them. OVER: how far over clay, or the head of whoever stands behind the hero. NEARER: how far towards the eye they all are. MOST, PART: how much further one may come, in squares and as a part of the way there. LONG: how far its ends are from its middle. BODY: how far the hero reaches to either side, and from where to where up. HOLDS: how far what they hold reaches, and how high. MORE: how much higher than their heads others reach. REST: how much light there is besides the torch, as a part of what that gives a square away
const CORNERS = SHAPE.flatMap(([x, z]) => [0, THICK].map((y) => new THREE.Vector3(x * UNIT, y, z * UNIT))), V = new THREE.Vector3(), Q = new THREE.Vector3();

export class Ways {
  // tall(x, y): how high whoever stands there is, or 0.
  // asked(): { ways, keys }, or null while nothing is asked. ways: which of the eight there are, on the map; keys: the letter for each step, from straight on, or null where there is no keyboard.
  // covers(body): what lies over the picture, as boxes in it in pixels. body: the box of the hero in it.
  constructor(stage, terrain) {
    Object.assign(this, { stage, terrain }); this.asked = () => null; this.tall = () => 0; this.covers = () => []; this.on = false; this.over = null; this.root = new THREE.Group(); this.root.visible = false; stage.scene.add(this.root); this.signs = '';
    this.arrows = DELTA.map(([x, y], way) => { const all = new THREE.Group(), body = new THREE.Group(), plain = new THREE.Group(), picked = new THREE.Group(), word = new THREE.Group(); all.add(body, word); body.add(plain, picked); body.rotation.y = -way * Math.PI / 4; body.scale.setScalar(UNIT); word.position.y = THICK; this.root.add(all); const far = Math.hypot(x, y); return { way, x: (x / far) * OUT * (far > 1 ? 1.22 : 1), y: (y / far) * OUT * (far > 1 ? 1.22 : 1), all, body, plain, picked, word, home: new THREE.Vector3(), made: false }; });
    for (const name of ['aim-arrow', 'aim-arrow-picked']) shelf.get({ kind: 'prop', name });      // so that they are there when they are first needed
  }
  make(a) { if (a.made) return; a.made = true; for (const [into, name] of [[a.plain, 'aim-arrow'], [a.picked, 'aim-arrow-picked']]) { const add = (m) => { into.add(this.own(m.clone())); this.stage.dirty = true; }, m = shelf.get({ kind: 'prop', name }, add); if (m) add(m); } }
  // Clay of its own, for each of them is lit in its own way.
  own(root) { root.traverse((m) => { if (!m.isMesh || !m.material.color) return; const from = m.material, c = from.clone(); c.onBeforeCompile = from.onBeforeCompile; c.customProgramCacheKey = from.customProgramCacheKey; m.material = c; }); return root; }
  // What comes nearer to the eye comes nearer to the hero's torch too, which would bleach it and its letter: it stays as bright as it is where it belongs.
  shade(a, to) { const { torch } = this.stage; if (!torch) return; const light = (v) => REST + Math.max(0.3, v.distanceTo(torch.position)) ** -1.6, k = Math.min(1, light(a.home) / light(to)); a.all.traverse((m) => { if (!m.isMesh || !m.material.color) return; const c = m.material, was = (c.userData.whole ||= { color: c.color.clone(), sheen: c.sheen, clearcoat: c.clearcoat, specular: c.specularIntensity }); c.color.copy(was.color).multiplyScalar(k); if (was.sheen) c.sheen = was.sheen * k; if (was.clearcoat) c.clearcoat = was.clearcoat * k; if (was.specular) c.specularIntensity = was.specular * k; }); }
  // The letters. The camera may have gone round since, and then they are on other arrows.
  sign(keys, facing) {
    const sign = keys ? `${keys.join(' ')} ${facing || 0}` : ''; if (sign === this.signs) return; this.signs = sign;
    for (const a of this.arrows) { wipe(a.word); a.word.clear(); } if (!keys) return;
    keys.forEach((k, step) => { const m = plaque([{ text: k, head: true }], 0.3, 0.3, { size: CUT, align: 'center', middle: true, fine: 260, ink: '#1d0f0a', rim: '#ffd9b0' }); m.rotation.x = -Math.PI / 2; this.arrows[ahead(step, facing)].word.add(m); });
  }
  // Twelve times a second. at: where the hero stands. pointed: the way on the map that a stick or a thumb points to, or null.
  pose(at, pointed) {
    const q = this.asked(); if (!q) { if (this.on) { this.on = this.root.visible = false; this.over = null; this.stage.dirty = true; } return; }
    if (!this.on) { this.on = this.root.visible = true; this.age = 0; } const { stage } = this, back = HEAD - OUT * Math.tan(stage.slope), big = stage.calm ? 1 : COMES[Math.min(this.age++, COMES.length - 1)], lit = pointed ?? this.over; this.sign(q.keys, stage.facing); this.root.position.set(at.x, 0, at.y); this.lit = lit;
    // First, where each belongs: out from the hero, and a little towards the eye. The one behind the hero would be in the hero's face there, so it goes up over their head. behind: how much it is that one, 0 to 1.
    const { slope, angle, camera } = stage, up = Math.sin(slope), sx = Math.sin(angle) * Math.cos(slope), sz = Math.cos(angle) * Math.cos(slope), here = this.arrows.filter((a) => { a.all.visible = q.ways.includes(a.way); if (a.all.visible) this.make(a); return a.all.visible; }); camera.updateMatrixWorld();
    for (const a of here) {
      const [dx, dy] = DELTA[a.way], t = NEARER, behind = Math.max(0, Math.min(1, -(a.x * Math.sin(angle) + a.y * Math.cos(angle)) / Math.hypot(a.x, a.y) / 0.15 - 5.4)); let y = HIGH + up * t;
      if (behind) { const who = this.tall(at.x + dx, at.y + dy), x = at.x + a.x + sx * t, z = at.y + a.y + sz * t, top = Math.max(...[-LONG, 0, LONG].map((l) => this.floor(x + Math.sin(angle) * l, z + Math.cos(angle) * l))); y = Math.max(y, top + OVER, (back + up * t) * behind, who && (who + OVER) * behind); }
      a.home.set(at.x + a.x + sx * t, y, at.y + a.y + sz * t);
    }
    // Then where there is room for them in the picture, clear of whatever lies over it, of the hero and of each other. As a rule they fit, and stay where they are; from right behind the hero there is little below them, and the ones towards the eye would be under the bench.
    const [w, h] = this.size, covers = this.covers(this.body(at)), there = (deep, x, y) => Q.set((x / w) * 2 - 1, 1 - (y / h) * 2, deep).unproject(camera), sign = [w, h, ...here.flatMap((a) => [a.way, ...a.home]), ...covers.flatMap((c) => [c.left, c.top, c.right, c.bottom]), ...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map((n) => n.toFixed(3)).join();
    if (sign !== this.laid?.sign) {
      const body = this.body(at), spots = here.map((a) => { const s = this.spot(a, a.home); s.reach = (x, y) => this.spot(a, there(s.deep, x, y)); return s; }); this.laid = { sign, spots, ...arrange(spots, clearing(w, h, covers, [(body.left + body.right) / 2, (body.top + body.bottom) / 2]), body) };
    }
    const { spots, size, at: found } = this.laid, crowd = this.crowd(at);
    // And last each is brought nearer along the line that one sees it by, until it is clear of whoever stands there and of the clay in front. What is nearer is made smaller by as much, so that it looks just the same.
    here.forEach((a, i) => {
      const eye = camera.position, picked = a.way === lit; there(spots[i].deep, ...found[i]); a.plain.visible = !picked; a.picked.visible = picked; const near = this.nearer(eye, Q, crowd, angle, LONG * size); V.copy(Q).sub(eye).multiplyScalar(near).add(eye); const scale = size * near * (a.way % 2 ? SLANT : 1); this.shade(a, V);
      a.all.position.set(V.x - at.x, V.y + (picked ? 0.05 * size * near : 0), V.z - at.y); a.all.scale.setScalar(big * scale * (picked ? PICKED : 1)); a.word.rotation.y = angle;
    });
    stage.dirty = true;
  }
  get size() { const c = this.stage.renderer.domElement; return [c.clientWidth, c.clientHeight]; }
  // Where a point of the world is in the picture, in pixels.
  seen(v) { const [w, h] = this.size; v.project(this.stage.camera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, v.z]; }
  // The same for an arrow that is there, and how far it reaches from there. It has room to be picked.
  spot(a, home) { const [x, y, deep] = this.seen(V.copy(home)), turn = -a.way * Math.PI / 4, big = PICKED * (a.way % 2 ? SLANT : 1), all = CORNERS.map((c) => this.seen(V.copy(c).applyAxisAngle(THREE.Object3D.DEFAULT_UP, turn).multiplyScalar(big).add(home))), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]); return { x, y, deep, left: x - Math.min(...xs), right: Math.max(...xs) - x, up: y - Math.min(...ys), down: Math.max(...ys) - y }; }
  // The hero, as a box in the picture.
  body(at) { const { angle } = this.stage, [out, low, high] = BODY, all = [-out, out].flatMap((o) => [low, high].map((y) => this.seen(V.set(at.x + Math.cos(angle) * o, y, at.y - Math.sin(angle) * o)))), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]); return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }; }
  // How far from the eye it can be, as a part of the way to where it is, with nothing in front of it. long: how far its ends are from its middle.
  nearer(eye, to, crowd, angle, long) {
    const way = eye.distanceTo(to), least = 1 - Math.min(MOST, way * PART) / way, step = 0.1 / way, sin = Math.sin(angle) * long, cos = Math.cos(angle) * long; let free = 1;
    for (let f = 1; f > least; f -= step) { const x = eye.x + (to.x - eye.x) * f, y = eye.y + (to.y - eye.y) * f, z = eye.z + (to.z - eye.z) * f; for (const [i, j] of [[0, 0], [sin, cos], [-sin, -cos], [cos, -sin], [-cos, sin]]) if (y < this.top(x + i, z + j, crowd) + OVER) { free = f - step; break; } }
    return Math.max(least, free);
  }
  // Whoever stands about, as { x, y, wide, high }: they hold things out to all sides too, and the big ones have horns and wings.
  crowd(at) { const all = [{ x: at.x, y: at.y, wide: HOLDS[0], high: HOLDS[1] }]; for (let y = at.y - 3; y <= at.y + 3; y++) for (let x = at.x - 3; x <= at.x + 3; x++) { const high = x === at.x && y === at.y ? 0 : this.tall(x, y); if (high) all.push({ x, y, wide: 0.5 + 0.45 * high, high: high * MORE }); } return all; }
  // How high it is there with them.
  top(x, y, crowd) { let high = this.floor(x, y); for (const c of crowd) if (c.high > high && Math.hypot(x - c.x, y - c.y) < c.wide) high = c.high; return high; }
  // How high it is there: the floor, the top of a wall, or the clay that has not been dug. On the near side of a room that is drawn up over the wall, which is cut low (dig.js).
  floor(x, y) { const { terrain: t } = this, X = Math.round(x), Y = Math.round(y), wall = t.raised(Y * COLS + X), high = t.height(X, Y); return wall ? (t.low(X, Y) ? TOP : 0.88 + t.course(X, Y)) : t.clay(X, Y) > 0 ? TOP : Math.max(0, high); }
  // The arrow under a point of the window, or null.
  hit(x, y) { if (!this.on) return null; const ray = this.stage.rayAt(x, y); let best = null, near = Infinity; for (const a of this.arrows) if (a.all.visible) for (const h of ray.intersectObject(a.body, true)) if (h.distance < near) { near = h.distance; best = a.way; } return best; }
  // The square that this arrow points to.
  square(x, y) { const way = this.hit(x, y); return way === null ? null : { x: this.root.position.x + DELTA[way][0], y: this.root.position.z + DELTA[way][1] }; }
  hover(x, y) { const way = this.hit(x, y); if (way !== this.over) { this.over = way; this.stage.dirty = true; } return way !== null; }
}
