// The building in the middle of the finished dungeon where the treasure stands: the clay of it, which is cut in a worker (cut.js), and everything that stands in it (furnish.js). Each treasure can be found by where one
// points, and lifted a little. `treasures` has the words that belong to each (game/earned.js); nothing that was said at the end is without one. It only makes the clay, in `root`.
import * as THREE from 'three';
import { gather } from '../../../game/earned.js';
import * as shelf from '../../../models/shelf.js';
import { fired, geometry, glazed } from '../cave.js';
import { Cutters } from '../cutters.js';
import { PARTS } from './cut.js';
import { furnishing, modelsOf } from './furnish.js';
import { shapeOf } from './plan.js';
import { turn } from '../../warm.js';
import { Bench } from './tools.js';
import { looksOf } from './types.js';

const FINER = [0, 50, 190], LIFT = 0.1, ray = new THREE.Ray(), M = new THREE.Matrix4(), P = new THREE.Vector3(), C = new THREE.Vector3(), box = new THREE.Box3(), caster = new THREE.Raycaster();
export class Room {
  // plan: what planOf gives. land: the layout's, for the colour of the ground it stands on; without it, it stands by itself. changed: called when there is something new to see.
  constructor({ won, plan, land = null, cutters = null, changed = () => {} }) {
    Object.assign(this, { won, plan, changed, root: new THREE.Group(), cutters: cutters || new Cutters(), mine: !cutters, shape: shapeOf(plan), lifted: null, looks: looksOf(plan) });
    this.skins = { clay: fired({ scale: 5, prints: 0.5, detail: 0.6 }), glaze: glazed({ scale: 5 }) }; this.parts = PARTS.filter((part) => part !== 'hoard' || plan.deeds).map((part) => ({ part, job: { what: 'room', part, plan, land: land && { regions: land.regions, country: land.country } }, cuts: [], shown: -1 })); this.box = new THREE.Box3(new THREE.Vector3(-plan.wide, 0, plan.back), new THREE.Vector3(plan.wide, plan.tall, plan.front));
    for (const [x, y, z] of this.shape.building.lamps) { const l = new THREE.PointLight(this.looks.glow, 1.3 + plan.rich, 5.5, 1.5); l.position.set(x, y, z); this.root.add(l); }
  }
  // All of it, cut coarse, and everything in it. It is there when this is kept.
  async start() { const specs = modelsOf(this.won, this.plan), models = {}; await Promise.all([...this.parts.map((p) => new Promise((ok) => this.want(p, 0, -1, ok))), ...[...specs].map(async ([k, s]) => { models[k] = await shelf.want(s); })]); if (!this.gone) await this.fill(models, specs); return this; }
  // A little at a time, as something else may be moving in the picture meanwhile.
  async fill(models, specs) {
    const b = (this.bench = new Bench(this.root, models)); b.specs = specs; let t = performance.now(); const slowly = async (steps) => { for (const _ of steps) if (performance.now() - t > 5) { await turn(); t = performance.now(); if (this.gone) return false; } return true; };
    const things = new Map(), measure = function* () { for (const [k, g] of b.groups) if (k) { things.set(k, g); g.updateMatrixWorld(true); g.userData.box = new THREE.Box3().setFromObject(g).applyMatrix4(new THREE.Matrix4().copy(b.root.matrixWorld).invert()); yield; } }; if (!(await slowly(furnishing(b, this))) || !(await slowly(b.baking())) || !(await slowly(measure()))) { b.done(); return; } this.things = things;
    this.treasures = gather(this.won.treasures, [...this.things.keys()]); this.changed();
  }
  want(p, q, rank, then) {
    const name = `room ${p.part}/${q}`; if (p.cuts[q] || this.cutters.asked(name)) return; this.cutters.ask(name, p.job, q, rank, (out) => { if (this.gone) return; p.cuts[q] = Object.entries(out || {}).map(([skin, g]) => { const m = new THREE.Mesh(geometry(g), this.skins[skin]); m.castShadow = p.part !== 'floor'; m.receiveShadow = true; m.visible = false; this.root.add(m); return m; }); this.show(p); then?.(); this.changed(); });
  }
  show(p) { let q = -1; for (let k = 0; k <= (p.goal ?? 0); k++) if (p.cuts[k]) q = k; if (q === p.shown || q < 0) return false; p.cuts.forEach((c, k) => c?.forEach((m) => { m.visible = k === q; })); p.shown = q; return true; }
  // How fine it should be for this camera, as in cave.js.
  look(camera, high) {
    this.root.updateMatrixWorld(); box.copy(this.box).applyMatrix4(this.root.matrixWorld); const away = Math.max(0.05, box.distanceToPoint(P.setFromMatrixPosition(camera.matrixWorld))), dots = (high * this.root.matrixWorld.getMaxScaleOnAxis()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / away, q = dots > FINER[2] ? 2 : dots > FINER[1] ? 1 : 0; let moved = false;
    for (const p of this.parts) { p.goal = q; for (let k = 1; k <= q; k++) this.want(p, k, k * 1000 - 1); moved = this.show(p) || moved; } return moved;
  }
  get fine() { return !!this.things && this.parts.every((p) => p.shown >= (p.goal ?? 0)); }

  // How far off a line of sight (caster, and ray in the room) meets this thing, or Infinity. One that is lifted is met where it is and where it stood, or it would slip away from under whoever points at
  // it, and so go up and down for as long as they do.
  meet(g) {
    const { y } = g.position; box.copy(g.userData.box); box.max.y += Math.max(0, y); if (!box.containsPoint(ray.origin) && !ray.intersectBox(box, P)) return Infinity; const hit = () => caster.intersectObject(g, true)[0]?.distance ?? Infinity; let far = hit();
    if (y) { g.position.y = 0; g.updateMatrixWorld(true); far = Math.min(far, hit()); g.position.y = y; g.updateMatrixWorld(true); } return far;
  }
  // Whether a line of sight meets the building, or anything in it, before it is so far on.
  before(line, far) {
    ray.copy(line).applyMatrix4(M.copy(this.root.matrixWorld).invert()); const meets = (o) => caster.intersectObject(o, true)[0]?.distance < far; caster.ray.copy(line);
    return this.parts.some((p) => p.cuts[0]?.some(meets)) || [...(this.things?.values() || [])].some((g) => this.meet(g) < far);
  }
  // Which treasure a line of sight meets first, or null. The gold and the gems are wherever they lie on the court.
  at(line) {
    if (!this.things) return null; ray.copy(line).applyMatrix4(M.copy(this.root.matrixWorld).invert()); if (!ray.intersectBox(this.box, P)) return null; caster.ray.copy(line); let best = null, far = this.parts.filter((p) => /^shell/.test(p.part)).reduce((d, p) => Math.min(d, caster.intersectObjects(p.cuts[0] || [], false)[0]?.distance ?? Infinity), Infinity);
    for (const [key, g] of this.things) { if (key === 'gold' || key === 'gems' || !this.treasures.has(key)) continue; const d = this.meet(g); if (d < far + (best ? 0 : 0.12)) { far = d; best = key; } }
    const { F } = this.plan, t = (F + 0.1 - ray.origin.y) / ray.direction.y; ray.at(t, P); if (!(t > 0 && t < far && this.shape.inside(P.x, P.z) > 0)) return best; if (this.shape.deeds) { if (this.shape.lies(P.x, P.z)) { const { h, kind } = this.shape.field(P.x, P.z), key = kind === 'gem' ? 'gems' : 'gold'; if (h > 0.03 && this.things.has(key)) return key; } } else for (const key of ['gold', 'gems']) if (this.things.has(key) && ray.intersectBox(this.things.get(key).userData.box, P)) return key; return best;
  }
  // Which treasure somebody means who has met none: many are small, or have a hole in them, like a ring. It is the one whose box they point into, or past by no more than `loose` for every square that it
  // is away, and of several the one whose middle is nearest for its size. far: what is further off than that is hidden.
  near(line, loose, far = Infinity) {
    if (!this.things) return null; ray.copy(line).applyMatrix4(M.copy(this.root.matrixWorld).invert()); caster.ray.copy(line); const k = this.root.matrixWorld.getMaxScaleOnAxis(); let best = null, least = Infinity; for (const p of this.parts) if (/^shell/.test(p.part)) far = Math.min(far, caster.intersectObjects(p.cuts[0] || [], false)[0]?.distance ?? Infinity);
    for (const [key, g] of this.things) { if (/^(gold|gems)$/.test(key) || !this.treasures.has(key)) continue; g.userData.box.getCenter(C); const off = ray.origin.distanceTo(C), more = loose * off; if (!ray.intersectBox(box.copy(g.userData.box).expandByScalar(more), P) || P.distanceTo(ray.origin) * k > far + 0.12) continue; const d = ray.distanceToPoint(C) / (g.userData.box.getSize(P).length() / 2 + more); if (d < least) { least = d; best = key; } } return best;
  }
  // The middle of a treasure, in the room.
  spot(key) { const g = this.things?.get(key); return g ? g.userData.box.getCenter(new THREE.Vector3()) : new THREE.Vector3(this.plan.hx, this.plan.F + 0.6, this.plan.hz); }
  // Lifts one treasure and puts down the last. Neither the gold nor what is part of the building can be lifted.
  lift(key) { this.lifted = key && !/^(gold|gems|plate|gone)/.test(key) ? key : null; }
  // It says whether anything still moves. quick: at once.
  move(dt, quick = false) { let on = false; if (this.things) for (const [key, g] of this.things) { const to = key === this.lifted ? LIFT : 0; if (g.position.y === to) continue; const y = quick ? to : THREE.MathUtils.damp(g.position.y, to, 14, dt); g.position.y = Math.abs(y - to) < 0.001 ? to : y; on = true; } return on; }
  done() { this.gone = true; if (this.mine) this.cutters.stop(); for (const p of this.parts) for (const c of p.cuts) for (const m of c || []) m.geometry.dispose(); this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); this.bench?.done(); for (const s of Object.values(this.skins)) s.dispose(); this.root.removeFromParent(); }
}
