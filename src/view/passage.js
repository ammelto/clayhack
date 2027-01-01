// The way from one level to another, when the hero takes some stairs. journey.js says what happens: the camera draws back until the sculptor's table and the
// rack behind it are in the picture, the one slab is put away and the next one put down while the hero is held in the air, and it comes in again. All of it happens on the stage of the
// game (stage.js): the two slabs are the levels themselves, as they were and as they will be (Ground in terrain.js), under the same lamps, in the same dark.
// So nothing changes its looks between the last moment on the one level and the first on the other.
import * as THREE from 'three';
import { venueHere } from '../game/venue.js';
import * as shelf from '../models/shelf.js';
import { HERO } from '../protocol.js';
import { TOOLS, Tweezers, spec } from './carry.js';
import { REAL } from './size.js';
import { SIZE, SQUARE, flat } from './tablet.js';
import { hang } from './slab.js';
import { TowerView } from './tower.js';
import { turn, warm } from './warm.js';
import { FOV, OFF, fovAt, lensAt, viewOf } from './rigs.js';

const BIG = 1 / SQUARE, LENS = Math.tan(THREE.MathUtils.degToRad(15));      // the tower is made of small slabs: BIG makes one of them as big as a level.
const FIRE = 26 * (BIG * REAL) ** 1.4, GLOW = 17 * BIG * REAL, SOFT = { focus: 0.5, band: 0.5, blur: 0.5, vignette: 0.36 };      // the kiln, and the lens from far off
const LAMP = [3.2, 4.4, 2.2].map((v) => v * 3.5);      // where the lamp is once the camera has drawn back, whatever the hour: the shadows of what is carried are to fall where they can be seen
const mix = (a, b, t) => a + (b - a) * t, V = () => new THREE.Vector3(), AIM = V(), turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export class Passage {
  constructor(stage, terrain, actors) { Object.assign(this, { stage, terrain, actors, on: false, waiting: false, run: 0, lit: V(), mid: V(), look: V(), night: new THREE.Color() }); }
  // Have everything that does not depend on the way made, and known to the graphics card, before it is needed.
  warm() {
    if (this.view) { this.room(); return; } for (const name of TOOLS) shelf.get(spec(name)); const s = this.stage, v = this.view = new TowerView({ picture: false, shop: true, changed: () => { if (this.on) s.dirty = true; } });
    v.real = (f) => this.on && (f.level === this.trip.from || f.level === this.trip.to); this.room(); v.tower.visible = false; s.scene.add(v.tower);
    warm(s.renderer, s.scene, { root: v.tower });
  }
  // The workshop round it, which is another one once the sculptor has gone somewhere else (game/venue.js). It stays as it is otherwise, and while it is to be seen, as the map is made ready some seconds into a game, whatever goes on.
  room() { const step = venueHere(); if (this.on || step === this.venue) return; this.venue = step; this.view.shop.fit({ x0: -5, x1: 5, y0: 0, y1: 0, z0: SIZE.z0, z1: SIZE.z1, stands: [0, 0] }, V()); }
  // The hero is about to go: what is on the stage now is to stay there (Terrain.leave).
  leave() { this.end(); this.stage.follow(this.stage.following, true); this.terrain.keeping = true; }

  // Shows the way from one level to another. plan: from game/tower.js. trip: from game/stairs.js. done() is called when it is over, unless end() was.
  // Returns false when there is nothing to show.
  start(plan, atlas, trip, { sound, done }) {
    this.actors.finish(); const { stage: s, terrain: T } = this, kept = T.kept; if (!kept?.hero || !this.actors.all.get(HERO) || s.calm) { this.end(); return false; } this.warm(); T.hurry();
    this.waiting = true; const run = ++this.run; this.know(run); const since = performance.now(), begin = () => {
      if (this.run !== run) return; const held = TOOLS.every((name) => shelf.get(spec(name))), late = performance.now() - since; if ((shelf.busy() && late < 350) || (!held && late < 1500)) { setTimeout(begin, 16); return; }      // the next level may still be on the sculptors' bench
      this.waiting = false; if (!held || !this.begin(plan, atlas, trip, kept, sound, () => { this.end(true); done(); })) { this.end(); done(); }
    }; begin(); return true;
  }
  // What is on the next level is there some time before its slab is brought in, and comes to be known in that time.
  async know(run) { const { renderer: r, scene } = this.stage, over = () => this.run !== run || !(this.waiting || this.on); if (r.compile) while (!over()) { await warm(r, scene, { over }); if (!over()) await turn(); } }
  begin(plan, atlas, trip, kept, sound, done) {
    const { stage: s, terrain: T, actors: A, view: v } = this, c = s.renderer.domElement, w = c.clientWidth, h = c.clientHeight, a = kept.hero, b = A.all.get(HERO); if (!a || !b) return false;
    Object.assign(this, { on: true, trip, kept, posed: null, dark: s.scene.fog.color.clone(), fog: [s.scene.fog.near, s.scene.fog.far], sees: viewOf(s), wideness: fovAt(s.close), lens: lensAt(s.close), far: 0 }); Object.assign(v, { w, h, cx: w / 2, cy: h / 2 });
    // Where the hero was on the one, and will be on the other, as they stand in the game.
    const at = (x, y, z) => { const [fx, fz] = flat(x, z); return new THREE.Vector3(fx, y * SQUARE, fz); }, spot = b.spot(T.under(b.to.x, b.to.y)), left = at(a.group.position.x, a.group.position.y, a.group.position.z), came = at(spot.x, A.footing(b), spot.z);
    v.spotOn = () => left; v.spot = { x: b.to.x, y: b.to.y, at: came }; v.table = T.slab.table; v.hero.clear(); v.hero.visible = true; this.dress(a, b); this.floor = v.table.getObjectByName('below'); if (this.floor) this.floor.visible = false;
    if (!v.travel(plan, atlas, trip, { sound, back: s.back, done })) { this.on = false; return false; } const j = this.journey = v.journey, o = at(0, 0, 0);
    // One square of the slab they are going to is where it is in the game, and all the rest is round about it.
    v.tower.scale.setScalar(BIG); v.tower.position.copy(j.work).add(o).multiplyScalar(-BIG); v.tower.visible = true; v.tower.updateMatrixWorld(true); v.shop.u.uHome.value.copy(v.shop.g.matrixWorld).invert();
    this.from = this.world(j.work.clone().add(at(kept.at.x, 0.2, kept.at.z))); this.to = this.world(j.work.clone().add(at(s.goal.x, 0.2, s.goal.z))); this.wide = this.world(j.mid.clone()); this.tilt = s.slope; this.turn = s.angle - 2 * Math.PI * Math.round(s.angle / (2 * Math.PI)); this.close = OFF * s.back; this.off = (BIG * j.span) / (w / h) / 2 / LENS; this.dist = this.close;      // see rigs.js
    for (const g of [kept.ground, T.ground]) g.slab.bare = true; A.hidden = new Set([HERO, ...this.train.map((f) => f.key)]); s.heat.strength = 0; s.reach = 99; s.shot = this; this.more = this.train.slice(1).map(() => new Tweezers(v.tower, REAL)); j.pose = -1; j.frame(0); this.move(); s.stale = true; return true;
  }
  world(p) { return p.applyMatrix4(this.view.tower.matrixWorld); }
  // The figure that is carried is the hero as they are, with whoever goes along with them: each of those has a pair of tweezers of their own, or they would hang in the air.
  dress(a, b) {
    const add = (from, x0, z0, y0, x1, z1, y1, yaw) => { const g = new THREE.Group(), body = from.body.clone(); g.add(body); g.rotation.y = from.group.rotation.y; g.scale.copy(from.group.scale); this.view.hero.add(this.train[this.train.push({ key: from.who.key, g, from: [x0, y0, z0], to: [x1, y1, z1], yaw: [from.group.rotation.y, yaw] }) - 1].g); }, A = this.actors, p = a.group.position, q = b.spot(this.terrain.under(b.to.x, b.to.y));
    this.view.hero.clear(); this.train = []; add(a, 0, 0, 0, 0, 0, 0, b.yaw);
    for (const f of this.kept.actors) { const t = f !== a && A.all.get(f.who.key); if (!t || !f.who.key || !f.me) continue; const e = t.spot(this.terrain.under(t.to.x, t.to.y)), o = f.group.position; add(f, o.x - p.x, o.z - p.z, o.y - p.y, e.x - q.x, e.z - q.z, A.footing(t) - A.footing(b), t.yaw); }
    for (const f of this.kept.actors) if (this.train.some((o) => o.key === f.who.key)) f.group.visible = false;
  }

  // ---- for the stage, whose camera and lamps these are ----
  step(dt) { if (!this.on) return false; this.journey.tick(dt); if (this.on && this.journey.pose !== this.posed) this.move(); return true; }
  // The next pose of whatever is being carried.
  move() {
    const { journey: j, terrain: T, kept, view: v, stage: s } = this, place = (ground, slab) => { ground.group.position.copy(slab.g.position).sub(j.work).multiplyScalar(BIG); ground.group.visible = slab.g.visible; ground.bend(slab.much * BIG); };
    this.posed = j.pose; place(kept.ground, j.a); place(T.ground, j.b); for (const a of kept.actors) { a.rest ??= a.group.position.y; a.group.position.y = a.rest - kept.ground.sag * hang(a.group.position.x); }
    const k = j.carried; for (const { g, from, to, yaw } of this.train) { g.position.set(...from.map((p, i) => mix(p, to[i], k) * SQUARE)); g.rotation.y = turnTo(yaw[0], yaw[1], k); g.scale.setScalar(SQUARE); }
    this.more.forEach((t, i) => { const { g, legs } = j.tweezers, at = this.train[i + 1].g.position; t.g.visible = g.visible; t.g.position.copy(at).multiplyScalar(v.hero.scale.x).add(g.position); t.legs.forEach((leg, n) => { leg.rotation.y = legs[n].rotation.y; }); });
    this.world(this.lit.copy(v.hero.position)); s.renderer.shadowMap.needsUpdate = true;
  }
  // Every flame of both levels, where it is now.
  get fires() { const on = (map, g) => (g.visible ? [...map.values()].flat().map((f) => ({ ...f, x: f.x + g.position.x, y: f.y + g.position.y, z: f.z + g.position.z })) : []); return [...on(this.kept.fires, this.kept.ground.group), ...on(this.stage.fires, this.terrain.scene)]; }
  // Twelve times a second, once everybody is in their next pose. The torch goes with the hero, and lights as much around them as in the game.
  light(frame) {
    const { stage: s, far, view: v } = this, g = this.terrain.ground, t = s.torch, l = s.lamps.at(-1), key = s.set.key, cam = key.shadow.camera, span = Math.max(10, 10 * (this.dist / this.close));
    t.position.set(this.lit.x, this.lit.y + 2.1, this.lit.z + 0.9); t.distance = 9; if (g.sag) for (const a of this.actors.all.values()) a.group.position.y -= g.sag * hang(a.group.position.x);
    if (far > 0.4) { l.position.copy(this.world(v.shop.hearth.clone().add(v.shop.g.position))); l.distance = GLOW; l.intensity = FIRE * (far - 0.4) / 0.6 * (1 + 0.1 * Math.sin(frame * 1.9) + 0.07 * Math.sin(frame * 0.8 + 2)); } else { l.distance = 4.6; l.intensity *= 1 - far / 0.4; }
    if (Math.abs(cam.right - span) > 0.02 * span) { const k = span / 10; Object.assign(cam, { left: -span, right: span, top: span, bottom: -span, far: 84 * k }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.02 * k; }
    const way = Math.min(1, far * 2); key.position.set(...s.sun.from.map((v, i) => mix(v * 3.5, LAMP[i], way))).multiplyScalar(cam.right / 10);
    this.shade();
  }
  // The dark of the one part of the dungeon turns into that of the other.
  shade() { const j = this.journey, c = this.night.copy(this.kept.night).lerp(this.dark, Math.min(1, j.t / j.end)); this.stage.scene.fog.color.copy(c); this.stage.scene.background.copy(c); }
  place(c) {
    const { stage: s, journey: j, fog } = this, far = this.far = j.o * (1 - j.i), tilt = mix(this.tilt, j.wideTilt, far), d = this.dist = Math.exp(mix(Math.log(this.close), Math.log(this.off), far)), at = this.look.copy(j.i > 0 ? this.to : this.from).lerp(this.wide, (d - this.close) / (this.off - this.close)); this.mid.copy(at); at.addScaledVector(j.rise, BIG * far);      // it looks aside only as fast as it draws back, so that the hero stays in the picture
    // From behind the hero it looks at what is before them (rigs.js), and the more it has drawn back the less it does.
    const aim = AIM.copy(at), turn = this.turn * (1 - far), off = Math.cos(tilt) * d; c.position.set(at.x + Math.sin(turn) * off, at.y + Math.sin(tilt) * d, at.z + Math.cos(turn) * off); aim.x -= Math.sin(turn) * this.sees.ahead * (1 - far); aim.z -= Math.cos(turn) * this.sees.ahead * (1 - far); aim.y += (this.sees.up - 0.2) * (1 - far); c.lookAt(aim); c.fov = mix(this.wideness, FOV, far); c.near = Math.max(0.5, d * 0.08); c.far = Math.max(320, d + 2200); c.zoom = 1; c.updateProjectionMatrix(); c.updateMatrixWorld();
    s.reach = 99; s.scene.fog.near = mix(fog[0], d + 60 * REAL, far); s.scene.fog.far = mix(fog[1], d + 450 * REAL, far); this.view.shop.face(this.view.tower.worldToLocal(c.position.clone())); s.lens.set(Object.fromEntries(Object.entries(SOFT).map(([k, v]) => [k, mix(this.lens[k], v, far)])));
  }

  // It is over, or is cut short. What was last seen fades into the game, which has been waiting.
  end(fade = true) {
    this.run++; this.waiting = false; const { stage: s, terrain: T, actors: A, view: v } = this; T.keeping = false; if (!this.on) { T.drop(); return; }
    if (fade) this.fade(); this.on = false; v.close(); v.hero.clear(); v.hero.removeFromParent(); v.tower.visible = false; v.table = null; if (this.floor) this.floor.visible = true; T.slab.table.scale.setScalar(1); T.slab.table.position.set(0, 0, 0); T.slab.root.add(T.slab.table);
    for (const g of [this.kept.ground, T.ground]) g.slab.bare = false; T.ground.bend(0); T.scene.position.set(0, 0, 0); T.scene.visible = true; T.drop(); A.hidden = null; for (const t of this.more || []) t.clear(); this.train = []; this.more = []; this.kept = this.journey = null;
    const key = s.set.key, cam = key.shadow.camera; Object.assign(cam, { left: -10, right: 10, top: 10, bottom: -10, far: 84 }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.02; s.torch.distance = 9; s.lamps.at(-1).distance = 4.6;
    s.shot = null; s.heat.strength = 1; s.fit(); s.mood(s.flags || []); s.stale = true;
  }
  // The dungeon is imagined, and the class is not: the light of the one goes as the camera draws back, and that of the other comes with the next level (dream.js).
  get dream() { return this.on ? 1 - Math.min(1, this.far * 1.6) : 1; }
  fade() { const p = this.stage.still(); p.className = 'fading'; p.setAttribute('aria-hidden', 'true'); this.stage.renderer.domElement.after(p); setTimeout(() => p.remove(), 260); }
}
