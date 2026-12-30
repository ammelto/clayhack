// The treasure room at the foot of the finished dungeon: the clay of it, which is cut in a worker (cut.js), and everything that stands in it (furnish.js). Each treasure can be found by where one
// points, and lifted a little. `treasures` has the words that belong to each (game/earned.js); nothing that was said at the end is without one. It only makes the clay, in `root`.
import * as THREE from 'three';
import { gather } from '../../../game/earned.js';
import * as shelf from '../../../models/shelf.js';
import { fired, geometry, glazed } from '../cave.js';
import { Cutters } from '../cutters.js';
import { PARTS } from './cut.js';
import { furnish, modelsOf } from './furnish.js';
import { shapeOf } from './plan.js';
import { Bench } from './tools.js';
import { looksOf } from './types.js';

const FINER = [0, 50, 190], LIFT = 0.1, ray = new THREE.Ray(), M = new THREE.Matrix4(), P = new THREE.Vector3(), box = new THREE.Box3(), caster = new THREE.Raycaster();
export class Room {
  // plan: what planOf gives. land: the layout's, for the rock it is dug into; without it, it stands by itself. changed: called when there is something new to see.
  constructor({ won, plan, land = null, cutters = null, changed = () => {} }) {
    Object.assign(this, { won, plan, changed, root: new THREE.Group(), cutters: cutters || new Cutters(), mine: !cutters, shape: shapeOf(plan), lifted: null }); this.looks = looksOf(plan, this.shape.seg); const { grade, rainbow } = plan, clay = fired({ scale: 5, prints: 0.6, detail: 0.7, shine: 0.3 + grade * 0.2 }), floor = fired({ scale: 5, prints: 0.6, detail: 0.7, shine: 0.7 }); if (rainbow) { Object.assign(clay, { roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.15 }); Object.assign(floor, { roughness: 0.62, clearcoat: 0.15 }); }
    this.skins = { clay, floor, glaze: glazed({ scale: 5 }) }; this.parts = PARTS.filter((part) => part !== 'hoard' || this.shape.seg).map((part) => ({ part, job: { what: 'room', part, plan, land: land && { regions: land.regions, country: land.country } }, cuts: [], shown: -1 })); this.box = new THREE.Box3(new THREE.Vector3(-plan.wide, 0, plan.back), new THREE.Vector3(plan.wide, plan.tall, plan.front));
    // The lamps in the vault, each the colour of what it hangs before.
    const { a, F, Hc, hs, up, zA, rich, high } = plan; for (const x of [-2.5, 0, 2.5]) { const l = new THREE.PointLight((this.shape.seg && this.looks.list[this.shape.segU(0.5 - x * 0.17)].L.glow) || 0xffd9ac, (1.6 + rich * 2) * (rainbow ? 0.45 : 1), 5 + high, 1.5); l.position.set(x, F + Math.min(Hc - 0.25, hs + 0.75 * up * Math.sqrt(1 - (x / a) ** 2)), zA + 0.1); this.root.add(l); }
  }
  // All of it, cut coarse, and everything in it. It is there when this is kept.
  async start() { const specs = modelsOf(this.won, this.plan), models = {}; await Promise.all([...this.parts.map((p) => new Promise((ok) => this.want(p, 0, -1, ok))), ...[...specs].map(async ([k, s]) => { models[k] = await shelf.want(s); })]); if (this.gone) return this; this.fill(models, specs); return this; }
  fill(models, specs) {
    const b = (this.bench = new Bench(this.root, models)); b.specs = specs; furnish(b, this); b.bake(); this.things = new Map([...b.groups].filter(([k]) => k)); for (const g of this.things.values()) { g.updateMatrixWorld(true); g.userData.box = new THREE.Box3().setFromObject(g).applyMatrix4(M.copy(this.root.matrixWorld).invert()); }
    this.treasures = gather(this.won.treasures, [...this.things.keys(), 'seats']); this.changed();
  }
  want(p, q, rank, then) {
    const name = `room ${p.part}/${q}`; if (p.cuts[q] || this.cutters.asked(name)) return; this.cutters.ask(name, p.job, q, rank, (out) => { if (this.gone) return; p.cuts[q] = Object.entries(out || {}).map(([skin, g]) => { const m = new THREE.Mesh(geometry(g), this.skins[skin]); m.castShadow = p.part !== 'vault' && p.part !== 'floor'; m.receiveShadow = true; m.visible = false; this.root.add(m); return m; }); this.show(p); then?.(); this.changed(); });
  }
  show(p) { let q = -1; for (let k = 0; k <= (p.goal ?? 0); k++) if (p.cuts[k]) q = k; if (q === p.shown || q < 0) return false; p.cuts.forEach((c, k) => c?.forEach((m) => { m.visible = k === q; })); p.shown = q; return true; }
  // How fine it should be for this camera, as in cave.js.
  look(camera, high) {
    this.root.updateMatrixWorld(); box.copy(this.box).applyMatrix4(this.root.matrixWorld); const away = Math.max(0.05, box.distanceToPoint(P.setFromMatrixPosition(camera.matrixWorld))), dots = (high * this.root.matrixWorld.getMaxScaleOnAxis()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / away, q = dots > FINER[2] ? 2 : dots > FINER[1] ? 1 : 0; let moved = false;
    for (const p of this.parts) { p.goal = q; for (let k = 1; k <= q; k++) this.want(p, k, k * 1000 - 1); moved = this.show(p) || moved; } return moved;
  }
  get fine() { return !!this.things && this.parts.every((p) => p.shown >= (p.goal ?? 0)); }

  // Whether a line of sight meets the room, or anything in it, before it is so far on.
  before(line, far) {
    ray.copy(line).applyMatrix4(M.copy(this.root.matrixWorld).invert()); const reach = (b) => b.containsPoint(ray.origin) || (ray.intersectBox(b, P)?.distanceTo(ray.origin) ?? Infinity) < far, meets = (o) => caster.intersectObject(o, true)[0]?.distance < far; caster.ray.copy(line);
    return this.parts.some((p) => p.cuts[0]?.some(meets)) || [...(this.things?.values() || [])].some((g) => reach(g.userData.box) && meets(g));
  }
  // Which treasure a line of sight meets first, or null. The gold and the gems are wherever they lie on the floor, and the seats belong to all who are not shown.
  at(line) {
    if (!this.things) return null; ray.copy(line).applyMatrix4(M.copy(this.root.matrixWorld).invert()); if (!ray.intersectBox(this.box, P)) return null; caster.ray.copy(line); let best = null, far = Infinity;
    for (const [key, g] of this.things) { if (key === 'gold' || key === 'gems' || !this.treasures.has(key) || !ray.intersectBox(g.userData.box, P)) continue; const hit = caster.intersectObject(g, true)[0]; if (hit && hit.distance < far) { far = hit.distance; best = key; } }
    const { F, Zf, W } = this.plan, t = (F + 0.1 - ray.origin.y) / ray.direction.y; ray.at(t, P); const flat = t > 0 && Math.abs(P.x) < W && P.z < Zf, near = Infinity; if (flat && t < far) { if (this.shape.seg) { if (this.shape.lies(P.x, P.z)) { const { h, kind } = this.shape.field(P.x, P.z), key = kind === 'gem' ? 'gems' : 'gold'; if (h > 0.03 && this.things.has(key)) return key; } } else for (const key of ['gold', 'gems']) if (this.things.has(key) && ray.intersectBox(this.things.get(key).userData.box, P)) return key; }
    if (best || near < far) return best; const { rows, zc, xe } = this.plan; for (const { rad, y } of rows.slice(0, -this.plan.cupRows)) { const s = (F + y - ray.origin.y) / ray.direction.y; ray.at(s, P); if (s > 0 && Math.abs(P.x) < xe && P.z < zc - Math.sqrt(Math.max(0, rad * rad - P.x * P.x)) && P.z > zc - Math.sqrt(Math.max(0, (rad + 0.3) ** 2 - P.x * P.x))) return this.treasures.has('seats') ? 'seats' : null; } return null;
  }
  // The middle of a treasure, in the room.
  spot(key) { const g = this.things?.get(key); return g ? g.userData.box.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, this.plan.F + this.plan.crown * 0.6, this.plan.zA - 1); }
  // Lifts one treasure and puts down the last. Neither the gold nor what is part of the building can be lifted.
  lift(key) { this.lifted = key && !/^(gold|gems|plate|shield|rosette|gone)/.test(key) ? key : null; }
  // It says whether anything still moves. quick: at once.
  move(dt, quick = false) { let on = false; if (this.things) for (const [key, g] of this.things) { const to = key === this.lifted ? LIFT : 0; if (g.position.y === to) continue; const y = quick ? to : THREE.MathUtils.damp(g.position.y, to, 14, dt); g.position.y = Math.abs(y - to) < 0.001 ? to : y; on = true; } return on; }
  done() { this.gone = true; if (this.mine) this.cutters.stop(); for (const p of this.parts) for (const c of p.cuts) for (const m of c || []) m.geometry.dispose(); this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); this.bench?.done(); for (const s of Object.values(this.skins)) s.dispose(); this.root.removeFromParent(); }
}
