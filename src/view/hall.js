// The end of a game. The hands are the sculptor's. A fist comes down on the hero, and on nobody and nothing else. Then the hands make the world around
// the hero into a hall (sculpt.js): the palms rub the dungeon out into a floor, pull up a wall from what is left of it at the back, squeeze up a plinth
// under the hero, write on it, and press the trophies on the wall, which are all that NetHack has to say of the hero (game/trophies.js). It takes the place of every page NetHack would have shown, and of its gravestone.
// The engine is done by now, so nothing waits for this. Any key puts an end to the acting, not to the hall.
import * as THREE from 'three';
import { squash } from 'claymation/kit';
import { tell } from '../game/trophies.js';
import { eyesOf, fidget, squashed } from '../models/bodies/squashed.js';
import { DEEP, HIGH, PANEL } from '../models/props/hall.js';
import * as shelf from '../models/shelf.js';
import { gather, setOut } from './finds.js';
import { fold, plaque, reveal, wipe } from './plaque.js';
import { Clay, Dough, START, spread } from './sculpt.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';
import { FRONT, STOREY, WING, placeOf } from './rack.js';
import { SIZE, seen } from './tablet.js';
import { copyOf, emptyWorld, finishing } from './diorama.js';
import { all } from './garnish.js';
import { TowerView } from './tower.js';

const MID = 10.6, BAY = 6.6, BACK = -2.75, HANG = 2.35, STAND = 1.5, [PW, PH] = PANEL, FOV = Math.tan(THREE.MathUtils.degToRad(15));
const HANDS = ['hand-fist', 'hand-rub', 'hand-push', 'hand-grab', 'hand-point'], PARTS = ['hall-pillar', 'hall-plinth', 'hall-tablet', 'hall-case', 'hall-shelf', 'hall-mount', 'hall-cup', 'hall-rosette', 'hall-column', 'find-flag'], SIX = [0xe2604c, 0x5fae5a, 0xf0893a, 0x5a8fd8, 0x9a6fd0, 0xeec043];
// When each thing happens, in seconds.
const COME = [0, 0.4], SLAM = [0.8, 0.92], LAND = 0.92, RISE = [1.45, 1.8];                                    // the fist
const REACH = [1.6, 1.95], RUB = [1.95, 3.35], OFF = [3.35, 3.7], GRIP = [3.4, 3.75], WALL = [3.75, 4.45], UP = 4.45, LET_GO = [4.55, 4.95], BAYS = 4.4;      // the floor and the wall
const CUP = [3.95, 4.3], RAISE = [4.3, 4.95], TOP = 4.95, WRITE = [5.15, 5.65], HANGS = 5.4, LEAVE = [5.65, 6], SIGN = 5.6, END = 6.7;                          // the plinth, and what goes on the wall
const FRONT_EDGE = BACK + DEEP, RIDGE = 0.08, OUT = 20;      // where the new floor ends, how high the wall is before it is pulled up, and how far out the palms go once they are out of the picture
const GROW = 1.3;      // how much bigger the hero is on the plinth, once squashed
const KEYS = 118;      // how much of the window's foot the buttons take
const DOWN = 0.42;      // how far the camera looks down on the dungeon, in radians, so that what is dug into the slabs is seen
const PEDESTAL = 0.6;   // how high the dungeon stands
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, over = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const prop = (name, cols) => ({ kind: 'prop', name, ...(cols && { cols }) }), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();

export class Hall {
  constructor(stage) { this.stage = stage; this.root = new THREE.Group(); this.root.visible = false; stage.scene.add(this.root); stage.onPose.push((t) => { if (this.on) this.pose(t); }); this.onMove = () => {}; }
  // Have the clay ready before it is needed.
  warm() { for (const n of [...HANDS, ...PARTS]) shelf.get(prop(n)); for (const n of ['hall-floor', 'hall-wall']) for (const w of [BAY, MID / 2, MID]) if (n === 'hall-wall' ? w !== MID / 2 : w !== MID) shelf.get(prop(n, w)); }

  // room: from game/trophies.js. at: the hero's square. hero: a model of them, and stood: where on it they were, and which way they were turned.
  // clay(): what there is of the dungeon for the hands to work on, as Clay wants it.
  // dent(x, z, much): the fist presses a hollow into the slab there.
  // clear() is called when the dungeon is out of sight, and done() when the acting is over.
  // atlas: what the hero remembers of every level (game/atlas.js). who: the hero, and the square they were on.
  open({ room, atlas = null, who = null, at, hero, stood = { x: 0, y: 0, z: 0, turn: 0 }, clay = () => ({}), dent = () => {}, quick = false, clear = () => {}, done = () => {}, sound = () => {} }) {
    this.close(); const s = this.stage, r = this.root; Object.assign(this, { on: true, room, atlas, who, worlds: [], clear, done, sound, stood, clay, dent, soft: null, doughs: [], smash: room.how === 'died' || room.how === 'quit', heard: new Set(), last: -1, swept: false, over: false, bits: [], pops: [] });
    r.position.set(at.x, 0, at.y); r.visible = true; this.t = this.smash ? 0 : LAND - 0.45; this.key = s.set.key.intensity; this.from = s.camera.position.clone().sub(r.position); this.look = s.at.clone().sub(r.position); this.near = null;
    this.plan(); this.build(hero); s.zoom = 1; s.aside(0); s.shot = this; s.lens.set({ focus: 0.5, band: 0.45, blur: 0.5, vignette: 0.36 }); this.cam = null; this.act(this.t); if (quick || s.calm) this.skip(); this.moved();
  }
  close() {
    if (!this.on) return; this.on = false; if (!this.swept) this.sweep(); this.over = true; const s = this.stage; wipe(this.root); for (const d of this.doughs) d.done(); for (const w of this.worlds) { w.view.raze(); w.view.clear(); } this.worlds = []; this.crumb?.dispose(); this.lump?.dispose(); this.lump = null; this.root.clear(); this.root.visible = false; s.shot = null; s.mood(s.flags || []); s.lens.set(s.rig.lens); for (const k of [...s.fires.keys()]) if (/^hall/.test(k)) s.fires.delete(k); s.dirty = true;
  }

  // What hangs where: the hero in the middle, two panels to a bay on either side of them.
  plan() {
    const { middle, left, right } = this.room, tale = middle.filter((p) => p.title !== 'High scores'), best = middle.filter((p) => p.title === 'High scores'), first = tale.shift(), rest = [...best.slice(1), ...right], second = best[0] || tale.shift() || rest.shift();
    // The dungeon has a bay to itself. When it is so deep that it comes in pieces, those with nothing beside them go two to a bay.
    const worlds = right.filter((p) => p.kind === 'world'), alone = (p) => p.kind === 'world' && (worlds.length < 2 || new Set(p.plan.floors.map((f) => f.col)).size > 1);
    const pairs = (list) => { const out = []; for (const p of list) if (!out.length || out.at(-1).length > 1 || alone(p) || alone(out.at(-1)[0]) || (p.kind === 'world' && out.at(-1)[0].kind !== 'world')) out.push([p]); else out.at(-1).push(p); return out; }, bay = (panels, x, w) => ({ x, w, panels: panels.map((p, i) => ({ p, w: alone(p) ? BAY - 0.7 : PW, x: x + (panels.length < 2 ? 0 : (i - 0.5) * (PW + 0.2)) })) });
    this.bays = [...pairs([...tale, ...left]).map((p, i) => bay(p, -(MID / 2 + BAY * (i + 0.5)), BAY)).reverse(), { x: 0, w: MID, middle: true, panels: [first && { p: first, x: -3.62 }, second && { p: second, x: 3.62 }].filter(Boolean) }, ...pairs(rest).map((p, i) => bay(p, MID / 2 + BAY * (i + 0.5), BAY))];
    this.home = this.bays.findIndex((b) => b.middle); this.panels = this.bays.flatMap((b, i) => b.panels.map((p) => Object.assign(p, { bay: i }))); this.now = this.home; this.close_ = this.deep = null;
  }
  // A window too narrow for a whole bay goes from panel to panel instead.
  get narrow() { return this.stage.camera.aspect < 1.05; }
  get stops() {
    const whole = { x: 0, y: 2.35, w: this.narrow ? 3.4 : MID, h: 5.6, name: this.room.title, bay: this.home, middle: true }, same = (p) => this.panels.filter((q) => q.p.title === p.p.title), called = (p) => { const l = same(p); return l.length > 1 ? `${p.p.title}, ${l.indexOf(p) + 1} of ${l.length}` : p.p.title; }, one = (p) => ({ x: p.x, y: HANG + (p.p.kind === 'world' ? -0.17 : 0.12), w: Math.max(PW, this.worlds.find((w) => w.panel === p)?.wide || 0) + 0.1, h: PH + (p.p.kind === 'world' ? 1.1 : 0.75), name: called(p), bay: p.bay, panel: p });
    if (this.deep) return this.deep.levels.map((i) => this.level(this.deep, i));
    if (this.near || this.narrow) { const l = this.panels.map(one), i = l.findIndex((s) => s.x > 0); l.splice(i < 0 ? l.length : i, 0, whole); return l; }
    return this.bays.map((b, i) => (b.middle ? whole : { x: b.x, y: 2.3, w: BAY, h: 5.1, name: [...new Set(b.panels.map((p) => p.p.title))].join(' and '), bay: i }));
  }
  // Close to one level of the dungeon.
  level(world, i) {
    const { view: v, own, panel } = world, f = v.plan.floors[i], k = own.scale.x, at = own.localToWorld(placeOf(f).add(new THREE.Vector3(0, 0.4, FRONT))).sub(this.root.position); return { x: at.x, y: at.y, z: at.z, w: WING * k * 1.08, h: STOREY * k * 1.25, name: tell(f), bay: panel.bay, panel, floor: i };
  }
  get index() { const l = this.stops; const i = this.deep ? l.findIndex((s) => s.floor === this.floor) : this.near || this.narrow ? l.findIndex((s) => (this.close_ ? s.panel === this.close_ : s.middle)) : this.now; return Math.max(0, i); }
  moved() { const l = this.stops, i = this.index, s = l[i]; for (const [k, b] of this.bays.entries()) if (Math.abs(k - s.bay) < 2) for (const p of b.panels) this.fill(p); this.onMove({ name: s.name, first: i === 0, last: i === l.length - 1, near: !!this.near }); this.stage.dirty = true; }
  // Along the hall: 1 to the right, -1 to the left.
  go(by) { if (!this.on) return; if (!this.over) this.skip(); const l = this.stops, s = l[Math.max(0, Math.min(l.length - 1, this.index + by))]; if (this.deep) { this.floor = s.floor; this.moved(); return; } this.now = s.bay; this.close_ = s.panel || null; this.moved(); }
  // Up to one panel, or back again.
  visit(panel) { this.deep = null; this.near = panel || null; this.close_ = panel || null; if (panel) this.now = panel.bay; this.moved(); }
  // Up to a panel of where we are now, the nearest to the middle of the picture.
  closer() { if (this.deep) return; const p = this.close_ || (this.narrow ? null : this.bays[this.now].panels[0]), w = this.worlds.find((o) => o.panel === p); if (w && (this.close_ || p.w > PW)) this.dive(w); else if (!this.near && !this.narrow && p) this.visit(p); }
  // Up to a level of the dungeon: the one asked for, or where the hero was.
  dive(world, i = world.view.plan.floors.findIndex((f) => f.here)) { this.deep = world; this.floor = world.levels.includes(i) ? i : world.levels[0]; this.now = world.panel.bay; this.close_ = world.panel; this.near = !this.narrow && world.panel.w <= PW ? world.panel : null; this.moved(); }
  back() { if (this.deep) { this.deep = null; if (!this.near && !this.narrow) this.close_ = null; } else if (this.near || this.close_) { this.near = this.close_ = null; if (this.narrow) this.now = this.home; } else this.now = this.home; this.moved(); }
  pick(clientX, clientY) {
    if (!this.on) return; if (!this.over) { this.skip(); return; } const hit = this.under(clientX, clientY); if (hit?.world && hit.level >= 0) this.dive(hit.world, hit.level); else if (this.deep) this.back(); else if (hit?.panel && hit.panel !== this.near) this.visit(hit.panel); else if (this.near) this.back(); else if (hit) { this.now = hit.bay; this.close_ = null; this.moved(); }
  }
  // Which level of the dungeon a line meets: -1 for the tower where there is no level, null for a miss.
  under(clientX, clientY) {
    const ray = this.stage.rayAt(clientX, clientY).ray; for (const w of this.worlds) { const level = w.view.floorAt(ray.clone().applyMatrix4(w.own.matrixWorld.clone().invert())); if (level !== null) return { bay: w.panel.bay, panel: w.panel, world: w, level: w.levels.includes(level) ? level : -1 }; }
    const p = new THREE.Vector3(), z = this.root.position.z + BACK + 0.2; if (!ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), p)) return null; const x = p.x - this.root.position.x, bay = this.bays.findIndex((b) => Math.abs(x - b.x) <= b.w / 2); if (bay < 0) return null;
    return { bay, panel: this.panels.find((q) => Math.abs(q.x - x) < (q.w || PW) / 2 && Math.abs(p.y - HANG) < PH / 2) };
  }

  // ---- building ----
  put(spec, into, place = () => {}) { const add = (m) => { if (!this.on) return; const o = m.clone(); into.add(o); place(o); this.stage.dirty = true; }, m = shelf.get(spec, add); if (m) add(m); }
  group(into, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); into.add(g); return g; }
  hand(name, flip) { const g = this.group(this.root), in_ = this.group(g); in_.scale.x = flip; g.visible = false; g.scale.setScalar(1.35); this.put(prop(name), in_); return g; }
  build(hero) {
    const r = this.root; this.on = true; for (const s of [-1, 1]) { const g = this.group(r, 0, 0, BACK); this.put(prop('hall-floor', MID / 2), g, (o) => { o.position.x = s * MID / 4; this.dough(o, 'floor', { from: 0, wide: MID / 2 }); }); } this.wall = this.group(r, 0, 0, BACK); this.put(prop('hall-wall', MID), this.wall, (o) => this.dough(o, 'wall'));
    this.wings = []; for (const [i, b] of this.bays.entries()) { b.g = b.middle ? this.wall : this.group(r, b.x, 0, BACK); if (b.middle) continue; this.put(prop('hall-wall', b.w), b.g); this.put(prop('hall-floor', b.w), this.group(r, 0, 0, BACK), (o) => { o.position.x = b.x; this.dough(o, 'floor', { from: Math.abs(b.x) - b.w / 2, wide: b.w }); }); this.wings.push({ g: b.g, far: Math.abs(i - this.home) }); }
    const edges = [...new Set(this.bays.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]).map((x) => +x.toFixed(2)))]; for (const x of edges) { const g = this.group(r, x, 0, BACK); this.put(prop('hall-pillar'), g); this.wings.push({ g, far: Math.max(1, 1 + (Math.abs(x) - MID / 2) / BAY) }); this.stage.fires.set(`hall${x}`, [{ x: r.position.x + x, y: 2.95, z: r.position.z + BACK + 0.75, power: 1.1 }]); }
    for (const p of this.panels) { p.g = this.group(r, p.x, HANG, BACK + 0.02); p.g.scale.setScalar(0.001); this.title(p.p.title, p.g, PH / 2 + 0.2, 0.24, PW - 0.2, 0.12); }
    this.plinth = this.group(r); this.put(prop('hall-plinth'), this.plinth, (o) => this.dough(o, 'plinth')); const words = this.room.epitaph.flatMap((t) => fold(t, 26)), e = plaque(words.map((l, i) => ({ ...l, head: !i })), 1.95, 0.88, { size: 0.2, align: 'center', middle: true }); e.position.set(0, 0.71, 0.685); this.plinth.add(e); this.words = e;
    this.sign = this.group(r, 0, HIGH - 0.75, BACK + 0.12); this.letters = []; this.title(this.room.title, this.sign, 0, 0.42, 3.9, 0, this.letters);
    // The hero: where they are, which way they are turned, and what the fist leaves of them (models/bodies/squashed.js).
    this.hero = this.group(r); this.spin = this.group(this.hero); this.press = this.group(this.spin); if (hero) { box.setFromObject(hero); this.tall = Math.max(0.3, box.max.y); this.press.add(hero); } else this.tall = 1; this.whole = hero; this.lump = hero && this.smash ? squashed(hero) : null; if (this.lump) { this.lump.model.visible = false; this.press.add(this.lump.model); }
    this.eyes = eyesOf(this.press).map((o) => ({ o, was: o.scale.y }));
    const pair = (name) => [this.hand(name, 1), this.hand(name, -1)]; this.hands = { fist: this.hand('hand-fist', 1), rub: pair('hand-rub'), grab: pair('hand-grab'), push: pair('hand-push'), point: this.hand('hand-point', 1) };
    this.crumb = new THREE.SphereGeometry(0.07, 8, 6); this.dough ||= new THREE.MeshStandardMaterial({ color: 0xd6b48c, roughness: 0.85 }); for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(this.crumb, this.dough), a = i * 2.4; m.castShadow = true; m.visible = false; m.scale.setScalar(0.6 + ((i * 7) % 5) / 5); r.add(m); this.bits.push({ m, vx: Math.cos(a) * (1.4 + (i % 4) * 0.5), vz: Math.sin(a) * (1.4 + (i % 4) * 0.5), vy: 2 + ((i * 5) % 7) * 0.4 }); }
  }
  // A piece that is made while we look on. Until it is done, form() says what shape it is in.
  dough(o, kind, how = {}) { if (this.over) return; const d = new Dough(o); Object.assign(d, { kind, ...how }); this.doughs.push(d); this.last = -1; }
  form(t) {
    const far = this.far, w = part(t, WALL), end = this.narrow ? 1.9 : MID / 2, up = over(part(t, RAISE)), nip = part(t, CUP) * (1 - part(t, [TOP - 0.1, TOP + 0.1])), fat = 1 + 0.5 * (1 - Math.min(1, up));
    for (const d of this.doughs) {
      if (d.kind === 'floor') { d.show(far > d.from - 0.4); if (far >= d.from + d.wide + 1) d.done(); else if (far > d.from - 0.4) d.shape((v) => { const e = Math.max(0.001, Math.min(d.wide, spread(far, this.at, v.z + BACK) - d.from)), x = (Math.abs(v.x) - d.from) / d.wide * e; if (e < d.wide && v.y > -0.1) v.y += 0.13 * Math.exp(-(((e - x) / 0.3) ** 2)); v.x = Math.sign(v.x) * (d.from + x); }); }      // smeared outwards, with a lip where the palm is
      else if (d.kind === 'wall') { if (w >= 1) d.done(); else if (far > 0) d.shape((v) => { const k = part(w, this.lag(v.x / end)); v.y *= Math.max(RIDGE * (1 + 0.14 * Math.sin(v.x * 1.3) + 0.1 * Math.sin(v.x * 2.9 + 1)), over(k)); v.z *= 1 + 1.8 * (1 - k); v.x *= Math.min(1, far / (MID / 2)); }); }      // a ridge that the palms leave at the back, drawn up by its ends, and the middle comes after
      else if (t >= TOP + 0.1) d.done(); else if (up > 0) d.shape((v) => { const high = v.y / 1.5, waist = 1 - 0.13 * nip * Math.sin(Math.PI * Math.min(1, Math.max(0, high))); v.x *= fat * waist; v.z *= Math.min(1.25, fat); v.y *= up; });
    }
  }
  // When each part of the wall comes up, of the time it all takes: x is 0 in the middle and 1 where the hands are.
  lag(x) { const late = 0.3 * (1 - Math.min(1, x * x)); return [late, 0.7 + late]; }
  // Words in letters of clay, side by side, no wider than `most`.
  async title(text, into, y, high, most, z, each = null) {
    const all = await Promise.all([...text.toUpperCase()].map((c) => (/[A-Z0-9]/.test(c) ? shelf.want({ kind: 'sign', letter: c, color: 11 }) : null))); if (!into.parent) return;
    const wide = all.map((m) => (m ? m.userData.width + 0.12 : 0.5)), full = wide.reduce((a, b) => a + b, 0), k = Math.min(high / 1.25, most / full), row = this.group(into, 0, y, z); row.scale.setScalar(k); let x = -full / 2;
    all.forEach((m, i) => { if (m) { const g = this.group(row, x + m.userData.width / 2, -0.6, 0), o = m.clone(); o.position.x = -(m.userData.left + m.userData.width / 2); g.add(o); g.rotation.z = Math.sin(i * 2.3) * 0.05; each?.push(g); } x += wide[i]; }); this.last = -1; this.stage.dirty = true;
  }

  // What is on a panel is made when somebody comes near it.
  fill(panel) { if (panel.full) return; panel.full = true; this[panel.p.kind](panel.p, this.group(panel.g), panel); }
  label(lines, g, x, y, w, h, z, how = {}) { const l = plaque(lines, w, h, { size: 0.092, align: 'center', paper: '#f7ead0', ...how }); l.position.set(x, y, z); g.add(l); return l; }
  // Stand a model on something, as big as the place allows. tip: how far it leans back to show its top.
  stand(spec, own, g, x, y, z, w, h, turn, tip = 0) {
    this.put(spec, g, (o) => { const p = new THREE.Group(), t = this.group(p), flat = spec.kind === 'object' && o.userData.flat; tint(o, own); t.add(o); o.rotation.y = flat ? Math.PI - (o.userData.yaw || 0) + 0.7 : o.rotation.y + turn; t.rotation.x = flat ? 1.32 : tip; if (!flat && spec.kind === 'object') { box.setFromObject(o, true).getSize(size); if (size.y < size.z * 0.45 && size.x < size.z * 2) t.rotation.x = 1.1; }      // what lies flat is tipped up to be seen
      box.setFromObject(t, true).getSize(size); g.add(p);      // measured by itself, before it is put where it goes
      box.getCenter(mid);
      const k = Math.min(w / size.x, h / size.y, 1.05); if (!Number.isFinite(k)) return; p.scale.setScalar(k); p.position.set(x - mid.x * k, y - box.min.y * k, z - mid.z * k); });
  }
  tablet({ lines }, g) { this.put(prop('hall-tablet'), g); const few = lines.length < 9, t = plaque(lines, PW - 0.42, PH - 0.4, { size: few ? 0.17 : 0.138, middle: few }); t.position.z = 0.13; g.add(t); }
  strengths({ items }, g) {
    this.put(prop('hall-case'), g); items.forEach((it, i) => { const x = (i - (items.length - 1) / 2) * 0.47, tall = 0.3 + 1.45 * it.high, y = -0.88; this.put(prop('hall-column'), g, (o) => { tint(o, SIX[i % 6]); o.position.set(x, y, 0.26); o.scale.y = tall; });
      this.label([{ text: it.value }], g, x, y + tall + 0.15, 0.42, 0.2, 0.3, { size: 0.15, bold: true }); this.label([{ text: it.name }], g, x, y - 0.14, 0.42, 0.18, 0.3, { size: 0.13, bold: true }); if (it.note) this.label(it.note.split(/, */).flatMap((t) => fold(t, 9)), g, x, y - 0.42, 0.42, 0.32, 0.3, { size: 0.085 }); });
  }
  things({ items }, g) {
    this.put(prop('hall-case'), g); for (let row = 0; row * 3 < items.length; row++) this.put(prop('hall-shelf'), g, (o) => o.position.set(0, 0.93 - row * 1.03, 0.05));
    items.forEach(({ thing, text }, i) => { const x = ((i % 3) - 1) * 0.96, y = 0.93 - Math.floor(i / 3) * 1.03; this.stand(thing ? { ...thing, color: thing.color ?? 7 } : { kind: 'object', name: 'sack', cls: 'tool', color: 3 }, thing?.tint, g, x, y, 0.3, 0.8, 0.52, 0.35); this.label(fold(text, Math.max(21, Math.ceil(text.length / 2.4))), g, x, y - 0.235, 0.92, 0.35, 0.56); });
  }
  heads({ items, foot }, g) {
    this.put(prop('hall-case'), g); items.forEach(({ who, text, stone }, i) => { const x = ((i % 4) - 1.5) * 0.72, y = 0.76 - Math.floor(i / 4) * 0.98; this.put(prop('hall-mount'), g, (o) => o.position.set(x, y, 0.1)); const { name, letter, color } = who; this.stand({ kind: stone ? 'statue' : 'creature', name, letter, color }, undefined, g, x, y, 0.3, 0.54, 0.52, 0.25 - (i % 4) * 0.17); this.label(fold(text, 15), g, x, y - 0.235, 0.68, 0.24, 0.36); });
    if (foot) this.label([{ text: foot }], g, 0, -PH / 2 - 0.06, 2.2, 0.2, 0.36, { size: 0.12, bold: true });
  }
  honours({ items }, g) {
    this.put(prop('hall-tablet'), g); items.forEach(({ text, cup }, i) => { const y = 1.24 - i * 0.355; this.put(prop(cup ? 'hall-cup' : 'hall-rosette'), g, (o) => { o.position.set(-1.17, y + (cup ? 0 : 0.03), cup ? 0.24 : 0.14); if (!cup) o.scale.multiplyScalar(0.86); }); const t = plaque(fold(text, 40), 2.25, 0.32, { size: 0.125, middle: true }); t.position.set(0.24, y + 0.01, 0.13); g.add(t); });
  }

  // The tower as the map has it, on a pedestal in front of the wall, with every slab in its place: nobody is working any more. What was found on each level
  // stands on its slab (finds.js). They are made a little at a time (carve).
  world({ plan, top }, g, panel) {
    if (!plan.floors.length) return; const finds = plan.floors.map(gather), v = new TowerView({ picture: false }), here = plan.floors.findIndex((f) => f.here), w = this.who, big = panel.w > PW;
    if (here >= 0 && w && this.atlas.get(plan.floors[here].level)) v.stand(w, w.x, w.y, w.kind); v.hero.visible = false; v.w = v.h = 1; v.cx = v.cy = 0.5;      // the hero is with the finds
    const foot = this.group(g, 0, -HANG, 1.05), stand = this.group(foot, 0, PEDESTAL, 0), own = this.group(stand); own.add(v.tower);
    const full = new Map(); v.grown = (l) => full.get(l.level) || all(this.atlas.built?.get(l.level)); v.build(plan, this.atlas, Math.max(0, here), { quick: true, top, out: false }); v.fresh = false; v.span = 40; v.spanGoal = 1e4; const b = v.rack, main = [...new Set(plan.floors.filter((f) => !f.col).map((f) => f.dungeon))].join(' and ');
    const wide = (b.x1 - b.x0) * Math.cos(0.12) + (b.z1 - b.z0) * Math.sin(0.12), k = Math.min((panel.w - 0.2) / wide, 3.28 / (b.y1 - b.y0 + (top ? 0.9 : 0.3))); own.scale.setScalar(k); own.position.set((-(b.x0 + b.x1) / 2) * k, -b.y0 * k, (-(b.z0 + b.z1) / 2) * k);
    const half = Math.max(1, Math.min(panel.w / 2, (wide * k) / 2 + 0.1)); this.put(prop('hall-plinth'), foot, (o) => { o.scale.set(half / 1.24, PEDESTAL / 1.5, 0.95); });
    const sign = plaque([{ text: main }], Math.min(half * 1.6, 2.6), 0.3, { size: 0.17, align: 'center', bold: true, middle: true }); sign.position.set(0, 0.285, 0.64); foot.add(sign);
    // Each of the other parts of the dungeon has its name over its own slabs, and every slab has its number hanging from it.
    for (const name of new Set(plan.floors.filter((f) => f.col).map((f) => f.dungeon))) { const l = plaque([{ text: name }], 0.2 + name.length * 0.17, 0.42, { size: 0.3, align: 'center', paper: '#f7ead0', bold: true }); l.position.copy(placeOf(plan.floors.filter((o) => o.dungeon === name).reduce((p, q) => (q.row < p.row ? q : p)))).add(new THREE.Vector3(0, 1.3, FRONT + 0.09)); own.add(l); }
    for (const f of plan.floors) { const short = f.title.replace('Level ', '').replace(/^Plane of |unknown plane | Plane$/g, ''), broad = short.length > 3 ? 1.7 : 0.72, l = plaque([{ text: short }], broad, 0.46, { size: 0.4, align: 'center', paper: f.here ? '#f3cd4b' : '#f7ead0', bold: true }); l.position.copy(placeOf(f)).add(new THREE.Vector3(SIZE.x0 + 0.1 + broad / 2, -0.12, FRONT + 0.07)); own.add(l); }
    const how = { hero: w && { kind: 'creature', name: w.name, letter: w.letter, color: w.color, ...(w.wears && { wears: w.wears }) }, into: own, stand: this.stand.bind(this), put: this.put.bind(this) }; finds.forEach((list, i) => { if (list.length) setOut(v, i, list, how); });
    stand.rotation.y = v.land.flow * (big ? 0.12 : 0.3); this.worlds.push({ view: v, own, panel, wide: half * 2 + 0.2, levels: plan.floors.map((f, i) => i).filter((i) => !plan.floors[i].blank), busy: true, full, rest: this.sculpt(v, full) });      // turned a little, to show a side, and it stays that way
  }
  // The worlds on the slabs are finished one after another, a piece at a time, so that no clay is bare in the end (diorama.js).
  *sculpt(v, full) {
    for (const f of v.plan.floors) { const l = v.mapOf(f); if (!l) continue; const world = copyOf(this.atlas.built?.get(l.level) || emptyWorld()); yield* finishing(world, seen(l.squares), v.themeAt(f), this.atlas.seed); full.set(l.level, all(world)); yield true; }
  }
  carve() {
    if (this.over) for (const w of this.worlds) if (!w.busy && w.rest) { const { done, value } = w.rest.next(); if (done) w.rest = null; else if (value) w.busy = true; }
    for (const w of this.worlds) { if (!w.busy) continue; const v = w.view; v.dirty = false; w.busy = v.stock(() => (v.plan.floors.length < 6 ? 3 : 2)) || shelf.busy() > 0; this.stage.dirty = true; }
  }

  // ---- acting ----
  hear(name, volume, t, at) { if (t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); if (t < at + 0.4) this.sound(name, volume); } }
  skip() { if (this.over || !this.on) return; this.t = END; this.act(END); this.finish(); this.cam = null; }
  finish() { if (this.over) return; this.over = true; this.since = Math.floor(this.stage.time * FPS) / FPS; for (const h of Object.values(this.hands).flat()) h.removeFromParent(); for (const d of this.doughs) { d.done(); d.show(true); } this.doughs = []; this.done(); this.stage.dirty = true; }
  // There is nothing left of the dungeon to see. Put it away, and give the clay back its shape for the next game.
  sweep() { this.swept = true; this.soft?.restore(); this.soft = null; this.clear(); this.key = this.stage.set.key.intensity; }

  // Every frame, for the camera. Returns whether there is anything new to see.
  step(dt) {
    if (!this.over) { this.t += Math.min(dt, 0.1); if (this.t >= END) { this.act(END); this.finish(); } } const s = this.stage, a = s.camera.aspect;
    const to = this.stops[this.index], deep = to.z !== undefined ? 0 : to.panel && to.panel.p.kind !== 'world' ? 0.4 : 0.9, foot = Math.min(0.3, KEYS / s.renderer.domElement.clientHeight), from = to.z ?? BACK, dist = Math.max(to.h / 2 / FOV / (1 - foot), to.w / 2 / FOV / a) * 1.03 + deep, down = foot * dist * FOV, seen = (to.panel ? [to.panel] : to.middle ? [] : this.bays[to.bay].panels), tilt = seen.length && seen.every((q) => q.p.kind === 'world') ? DOWN : 0, end = { x: to.x, y: to.y - down + (to.panel ? 0.05 : 0.75) + Math.sin(tilt) * dist, z: from + Math.cos(tilt) * dist, tx: to.x, ty: to.y - down - (to.panel ? 0.05 : 0.2), tz: from };
    let c; if (this.over) c = end; else {
      const back = Math.max(1, 0.95 / a) * (1 + 0.55 * ease(part(this.t, [1.35, 1.95]))), k = ease(part(this.t, [0, 0.6])), j = ease(part(this.t, [3.3, 4.7])), low = { x: 0, y: 5.4 * back, z: 8 * back, tx: 0, ty: 0.8, tz: 0 }, first = { x: this.from.x, y: this.from.y, z: this.from.z, tx: this.look.x, ty: 0.2, tz: this.look.z }; c = {}; for (const n of Object.keys(end)) c[n] = mix(mix(first[n], low[n], k), end[n], j);
      const since = this.t - LAND; if (this.smash && since > 0 && since < 0.4) c.y += 0.16 * (1 - since / 0.4) * Math.sin(since * 70); this.cam = { ...c };
    }
    if (!this.cam) this.cam = { ...c }; let moving = !this.over; for (const n of Object.keys(c)) { const d = c[n] - this.cam[n]; if (Math.abs(d) > 0.002) moving = true; this.cam[n] = this.over ? this.cam[n] + d * (1 - Math.exp(-dt * 5.5)) : c[n]; }
    const p = this.root.position; s.goal.set(p.x + this.cam.tx, 0, p.z); s.at.copy(s.goal); return moving;
  }
  place(camera) {
    if (!this.cam) return; const p = this.root.position, c = this.cam; camera.position.set(p.x + c.x, c.y, p.z + c.z); camera.lookAt(p.x + c.tx, c.ty, p.z + c.tz); const d = Math.hypot(c.y - c.ty, c.z - c.tz); this.stage.scene.fog.near = d + 7; this.stage.scene.fog.far = d + 26;
  }
  // Twelve times a second.
  pose(now) {
    const p = this.root.position; const low = this.over && this.panels.some((q) => q.p.kind === 'world' && (this.near ? q === this.near : q.bay === this.now)); this.stage.torch.position.set(p.x + (this.cam?.tx || 0), low ? 2.7 : 3.1, p.z + (low ? 3 : this.swept ? 1.9 : 2.8));      // low, to shine in between the slabs of the tower
    this.carve(); if (!this.over) this.act(Math.floor(this.t * FPS) / FPS); else { if (this.last !== END) this.act(END); this.stir(now - this.since); } for (const { g } of this.wings) { const f = g.getObjectByName('flame'); if (!f) continue; const w = f.userData.wick ||= (f.geometry.computeBoundingBox(), box.copy(f.geometry.boundingBox).getCenter(new THREE.Vector3()).setY(box.min.y)), a = 0.14 * Math.sin(now * 7 + g.position.x); f.rotation.z = a; f.position.set(w.x - w.x * Math.cos(a) + w.y * Math.sin(a), w.y - w.x * Math.sin(a) - w.y * Math.cos(a), 0); }
  }
  // The hero stands still, but for a blink and a twitch.
  stir(t) { const { lid, tall, lean } = fidget(t, FPS), calm = this.stage.calm; for (const { o, was } of this.eyes) o.scale.y = was * lid; squash(this.spin, calm ? 1 : tall); this.spin.rotation.set(0, 0, calm ? 0 : lean); }
  act(t) {
    if (t === this.last) return; this.last = t; const R = this.hands, flat = this.smash && t >= LAND, landed = t - LAND, beat = Math.round(landed * FPS), hand = (h, on, x, y, z, rx = 0, ry = 0, rz = 0) => { h.visible = on; h.position.set(x, y, z); h.rotation.set(rx, ry, rz); };
    // How far out the palms have come, and where they are from front to back: they rub to and fro as they go.
    const rub = part(t, RUB), far = this.far = rub < 1 ? mix(START, MID / 2, rub) : mix(MID / 2, OUT, part(t, OFF) ** 1.5), sway = this.at = 1.75 * Math.cos(rub * Math.PI * 5), down = ease(part(far, [START, -0.6])), ground = this.stood.y * (1 - down);      // down: how far what the hero stood on has gone
    // The fist, and what is left under it. Nothing else feels it.
    if (this.smash) {
      const { x, z } = this.stood, come = ease(part(t, COME)), slam = part(t, SLAM) ** 2, low = this.stood.y + (this.lump?.high ?? 0.07) * (flat ? [0.72, 0.9, 0.8][beat] ?? 0.82 : 1), up = ease(part(t, RISE)), wait = t > COME[1] && t < SLAM[0], y = mix(mix(9, 3.4, come) + (wait ? 0.5 * part(t, [COME[1], SLAM[0]]) : 0) * (1 - slam), low, slam) + up * 9; hand(R.fist, up < 1, x + up * 1.2, y, z, 0, landed > 0.15 && up === 0 ? 0.14 * Math.sin(t * 26) : 0, wait ? 0.05 * Math.sin(t * 30) : 0); const give = flat ? [0.8, 1.07, 0.97][beat] ?? 1 : 1 + 0.12 * slam; R.fist.scale.set(1.35 * (2 - give), 1.35 * give, 1.35 * (2 - give));
      if (!this.swept) this.dent(this.root.position.x + x, this.root.position.z + z, flat ? 1 : slam);
      for (const { m, vx, vy, vz } of this.bits) { m.visible = landed >= 0 && landed < 0.8; m.position.set(x + vx * landed, this.stood.y + Math.max(0.05, 0.1 + vy * landed - 6 * landed * landed), z + vz * landed); }
    }
    // The dungeon is rubbed out into a floor, from the hero outwards.
    const lift = part(t, WALL), off = part(t, OFF), reach = ease(part(t, REACH)); const palms = [-1, 1].map((s) => ({ x: s * (mix(3.4, Math.max(0.95, far + 0.55), reach) + off * 4), y: mix(5, 0.03, reach) + off * 3, z: mix(5, sway, reach) }));
    if (t >= REACH[0] && !this.swept) { this.soft ||= new Clay(this.clay(), { x: this.root.position.x, y: this.root.position.z }); this.soft.work(far, sway, { back: BACK, front: FRONT_EDGE, lift }, 9 * part(t, [RUB[0], OFF[1]]) ** 2, palms); }
    for (const [i, h] of R.rub.entries()) { const s = i ? 1 : -1, { x, y, z } = palms[i]; hand(h, reach > 0 && off < 1, x, y, z, 0, -s * 0.12 + 0.1 * Math.sin(rub * Math.PI * 5) * s); }
    // The wall, drawn up by both ends out of what was gathered at the back.
    const grip = ease(part(t, GRIP)), go = ease(part(t, LET_GO)), end = this.narrow ? 1.9 : MID / 2, high = HIGH * over(part(lift, this.lag(1))); this.wall.visible = far > 0;
    for (const [i, h] of R.grab.entries()) { const s = i ? 1 : -1; hand(h, grip > 0 && go < 1, s * (end + 8 * (1 - grip + go)), Math.max(0.5, high - 1.1) - go, BACK + 0.12); } if (t >= UP && !this.swept) this.sweep();
    this.stage.set.key.intensity = this.key * (1 + 0.45 * part(t, [RUB[0], UP]));
    for (const { g, far } of this.wings) { const k = part(t, [BAYS + far * 0.11, BAYS + far * 0.11 + 0.3]); g.visible = k > 0; g.scale.y = Math.max(0.01, over(k)); }
    // The plinth, squeezed up out of the floor with the hero on it, and a finger that writes on it.
    const raise = part(t, RAISE), up = over(raise), cup = ease(part(t, CUP)), free = ease(part(t, [TOP, TOP + 0.25])), write = part(t, WRITE), poke = ease(part(t, [WRITE[0] - 0.2, WRITE[0]])) * (1 - ease(part(t, [WRITE[1], WRITE[1] + 0.25]))); this.plinth.visible = raise > 0; this.form(t);
    reveal(this.words, 1.95, write); hand(R.point, poke > 0, mix(-0.9, 0.9, write) + 2.5 * (1 - poke), 0.72 + 0.09 * Math.sin(t * 40) * (write > 0 && write < 1), 0.72 + 3 * (1 - poke), 0, 0, 1);
    // The trophies either side are pressed on by the same two hands.
    const wide = 1.1 * (1 + 0.5 * (1 - Math.min(1, up))) - 0.1 * Math.sin(Math.PI * raise), carry = ease(part(t, [TOP + 0.1, HANGS])), leave = ease(part(t, LEAVE));
    for (const [i, h] of R.push.entries()) { const s = i ? 1 : -1; hand(h, cup > 0 && leave < 1, s * (mix(wide + 7 * (1 - cup), 3.62, carry) + 0.7 * Math.sin(Math.PI * carry) + leave * 6), mix(0.2 + 0.55 * Math.max(0, up), HANG - 0.2, carry), mix(0.1, BACK + 0.35, carry) + 2.4 * Math.sin(Math.PI * carry), 0, -s * 1.1 * carry, s * 0.35 * (1 - carry)); }
    const settle = t >= TOP ? [0.8, 1.12, 0.95, 1.02][Math.round((t - TOP) * FPS)] ?? 1 : 1, big = 1.25 / Math.max(0.75, this.tall), size = mix(1, big * (this.smash ? GROW : 1.15), ease(raise)), rest = 1 - ease(raise);
    this.hero.position.set(this.stood.x * (1 - down), ground + STAND * Math.max(0, up), mix(this.stood.z, 0.05, down)); this.spin.rotation.set(0, 0, 0); this.spin.position.set(0, 0, 0); this.press.rotation.y = this.stood.turn * rest; squash(this.spin, settle); this.press.scale.setScalar(size);
    if (!this.smash) { const h = part(t, [LAND - 0.45, LAND]); if (h < 1) this.hero.position.y += 1.1 * 4 * h * (1 - h); }
    else {
      // Pressed under the fist, which it clings to a little as that goes up, and then it stays as it is.
      if (this.lump) { this.whole.visible = !flat; this.lump.model.visible = flat; } const cling = [1.12, 1.05, 0.98][Math.round((t - RISE[0]) * FPS) - 1]; if (flat && !raise) { const s = t < RISE[0] ? [0.72, 0.9, 0.8][beat] ?? 0.82 : cling ?? 1; this.press.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
    }
    // And up go the trophies.
    this.panels.forEach((p) => { const at = HANGS + Math.abs(p.bay - this.home) * 0.18 + (p.x > 0 ? 0.09 : 0), k = part(t, [at, at + 0.3]); p.g.visible = k > 0; p.g.scale.setScalar(Math.max(0.001, over(k))); if (Math.abs(p.bay - this.home) < 2) this.hear('loud_pop', 40, t, +at.toFixed(2)); }); this.letters.forEach((g, i) => { g.scale.setScalar(Math.max(0.001, over(part(t, [SIGN + i * 0.045, SIGN + i * 0.045 + 0.25])))); });
    if (this.smash) { this.hear('swoosh', 60, t, SLAM[0]); this.hear('thud', 100, t, LAND); this.hear('squelch', 90, t, LAND); this.hear('squeak', 30, t, RISE[0]); } else this.hear('boing', 50, t, LAND);
    for (const n of [0, 0.4, 0.8]) this.hear('scratching', 45, t, mix(RUB[0], RUB[1], n)); this.hear('rumbling', 50, t, WALL[0]); this.hear('squelch', 45, t, RAISE[0]); this.hear('thud', 70, t, UP); this.hear('boing', 45, t, TOP); this.hear('scratching', 30, t, WRITE[0]); this.hear(this.room.how === 'ascended' ? 'clay_feat' : 'clay_end', 70, t, SIGN);
  }
}
