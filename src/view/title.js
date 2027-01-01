// The title: a box with a cell for every hero there is to be, and the name of the game over them, on the bench of whoever makes the miniatures. They are as small there as they are in play, and everything round them is as big as it really is: so a brush that lies beside them is as
// thick as they are high, and the workshop behind is out of focus (yonder.js). When it is time to choose who to be, the camera comes nearer and goes along the cells from one to the next. Each was made by its own sculptor, and has their surface (models/form/finish.js).
// They are clay here, and stand still: they come alive when they are played. It is early in the morning (game/clock.js), and the class is coming in. The people themselves are never seen: only their shadows on the wall (shadows.js).
// Before the class there is a shed (shed.js), where only one person works: `home` says which of the two it is, and how far the shed has got. Nobody comes in there, so there are no shadows, and its light is that of one bulb.
// The box stands off to the side of the dungeon, on the stage of the game (stage.js), which lends its camera and its lamps (`shot`). The workshop has a scene of its own, and lamps like those.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { ROLES } from '../game/roles.js';
import { OPENING } from '../game/clock.js';
import { RAWS, setClock } from '../models/props/classroom.js';
import { madeBy } from '../models/form/finish.js';
import * as shelf from '../models/shelf.js';
import { KilnFace } from './kiln.js';
import { Room } from './room.js';
import { STILL, narrowOf } from './arrivals.js';
import { APART, RACK, classOf, lettersOf, petAt, seatOf } from './classroom.js';
import { BY, K, SPOT } from './desk.js';
import { daylight, paned } from './daylight.js';
import { plaque, wipe } from './plaque.js';
import { finishOf } from './sculptor.js';
import { wideOf } from './strokes.js';
import { Shadows } from './shadows.js';
import { Store } from './store.js';
import { latest, prideAt, there } from './whoops.js';
import { CLASS, placeAt } from './shed.js';
import { kindOf, piecesNow, venueNow } from '../game/venue.js';
import { tint } from './tint.js';
import { Yonder, benchTop, stand as standIn } from './yonder.js';

const X = -160, STUCK = 15;      // STUCK: for how long nothing more of the class may come, in seconds, before it is shown with what there is
// LABEL: how far over the lid of the box its paper labels are.
const LABEL = 0.02;
// The way to the sun, which is low and comes in at a window behind the camera, on the left. HIGHER: how much higher it is for the heroes, so that the edge of their box does not keep it from them. FAR: how far off its lamp is. SPREAD: how much softer a shadow gets for each step from what throws it. ROUND: how much of the workshop its shadows are for, to either side.
const SUN = [-1.1, 0.42, 1], FAR = 46, REACH = 120, HIGHER = 0.2, SPREAD = 0.0095, ROUND = 11;
const LENS = Math.tan(THREE.MathUtils.degToRad(15)), DAY = 0xd9cbbd, SOFT = { focus: 0.5, band: 0.42, blur: 1.1, vignette: 0.16 }, SHARP = { ...SOFT, band: 0.9, blur: 0.4 };      // SHARP: for the tall rack, which goes from the top of the picture to the bottom
const NEAR = 0.4, CLOSEST = 5, WIDE = 0.42;      // the lens for a hero close by where there is little room, how far off the camera stays, and the lens that has the workshop in the picture too
const ray = new THREE.Raycaster(), MID = new THREE.Vector3();
const degrees = (lens) => THREE.MathUtils.radToDeg(2 * Math.atan(lens));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), mix = (a, b, t) => a + (b - a) * t;

// What there is to go to in the workshop itself: 'kiln' has the settings, 'pride' is the stand with the newest piece (whoops.js), 'hall0' and on are the shelves of the storeroom (store.js), and 'piece:<id>' is one piece close by.
const about = (seat) => typeof seat === 'string' && seat !== 'cast', FINISHED = /^(pride|hall|piece)/, idOf = (seat) => (/^piece:(.*)/.exec(seat) || [])[1] ?? null, bayOf = (seat) => +(/^hall(\d+)/.exec(seat) || [])[1];
// All of a finished piece that stands for itself, with what is over it: the steeper the less of that there is.
const prideView = ({ x, y, z, d, w, up, size, over }) => ({ lo: [x - w / 2 - 0.3, y - (up > 2 ? 1.3 : 1.05), 0.4], hi: [x + w / 2 + 0.3, y + Math.max(size.h, 0.5 + up), z + d / 2 + 0.2], yaw: -0.12, tilt: over ? 0.64 : up > 1 ? 0.3 : 0.5 });      // over: what stands behind the workbench is seen over it, label and all
// From where a camera sees all of a box, from corner to corner, if it looks at it from that side: the middle of the picture, and how far from that it is.
function framed({ lo, hi, yaw, tilt }, lens, aspect) {
  const e = new THREE.Vector3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = e.clone().cross(r), c = new THREE.Vector3().addVectors(new THREE.Vector3(...lo), new THREE.Vector3(...hi)).multiplyScalar(0.5), p = new THREE.Vector3(), all = Array.from({ length: 8 }, (_, i) => [i & 1, i & 2, i & 4].map((up, n) => (up ? hi : lo)[n])); let far = 0;
  for (let i = 0; i < 6; i++) { const ps = all.map((q) => { p.set(...q).sub(c); return [p.dot(r), p.dot(u), p.dot(e)]; }); far = Math.max(...ps.map(([a, b, f]) => f + Math.max(Math.abs(a) / (lens * aspect), Math.abs(b) / lens))) * 1.04; for (const [n, way] of [[0, r], [1, u]]) { const at = ps.map((q) => q[n] / (far - q[2])); c.addScaledVector(way, ((Math.min(...at) + Math.max(...at)) / 2) * far); } }
  return { x: c.x, y: c.y, z: c.z, yaw, tilt, far };
}
export class TitleSet {
  constructor(stage) {
    Object.assign(this, { stage, on: false, seat: null, small: false, under: 0, beside: 0, left: 0, most: 0, idle: 0, dry: true, venue: venueNow, pieces: piecesNow, scores: () => [], home: CLASS, made: [], since: null, kept: new Map(), now: null, heroes: [], placed: null, lit: new THREE.Vector3(), mid: new THREE.Vector3() });
    this.up = new Promise((ok) => { this.rise = ok; });      // once all of it has been seen, or whoever is here has gone on
    this.root = new THREE.Group(); this.root.position.x = X; this.root.visible = false; stage.scene.add(this.root); this.yonder = new Yonder(stage); this.root.add(this.yonder.back); this.shadows = new Shadows(this.yonder.scene, SUN); this.sun = new THREE.Vector3(...SUN).normalize(); this.face = new KilnFace(this); this.store = new Store(this.yonder.scene, () => this.changed());
    stage.onPose.push((t) => { if (this.on) this.pose(t); });      // dry: see stage.js
  }
  // Something in the workshop is no longer as it was.
  changed() { this.yonder.stale = this.stage.dirty = true; }
  // What there is at this step in a picture of this shape (placeAt in shed.js).
  where(aspect = this.stage.camera.aspect) { return placeAt(this.home ?? CLASS, aspect, this.made); }
  // What tells one such place from another, whatever the shape of the picture.
  get like() { return `${this.home ?? CLASS} ${JSON.stringify(latest(this.made))}`; }
  // Put everything where it belongs, once for a wide picture and once for a tall one (rackFor), and show the one that suits this window. The rack comes first, since that is what is looked at first.
  // room, y: for whoever wants the class otherwise, and the board with the name on it somewhere else (scripts/title-art.js). Then it stays like that, whatever the window is.
  furnish(room = null, y = null) {
    if (this.fixed) return; this.fixed = !!room; const at = room ? placeAt(CLASS, 2) : this.where(), { rack, step, light } = at, like = room ? '' : this.like, key = `${like} ${!!rack.tall}`; if (this.now?.key === key) return; let k = this.kept.get(key); const fresh = !k;
    if (fresh) { k = { key, like, rack, step, light, top: at.top, g: new THREE.Group(), set: new Room(() => { this.stage.dirty = true; }), far: new Room(() => this.changed()), heroes: ROLES.map(() => ({ o: null })), letters: 0 }; this.kept.set(key, k); k.g.add(k.set.g); this.root.add(k.g); this.yonder.scene.add(k.far.g); k.set.u.uHome.value.makeTranslation(-X, 0, 0); }
    if (this.now) this.now.g.visible = this.now.far.g.visible = false; this.now = k; k.g.visible = k.far.g.visible = true; this.yonder.stale = true; this.set = k.set; this.heroes = k.heroes; this.stage.stale = true; this.shadows.g.visible = kindOf(step) === 'class'; this.face.stand(); if (this.on) this.stage.lens.set(rack.tall ? SHARP : SOFT); if (fresh) this.fill(k, room || at.room(), at.round(), y); if (this.kin) this.remake(...this.kin);
  }
  fill({ rack, top, g: into, set, far, heroes }, room, round, y) {
    const now = this.now; for (const { x, y: low, z, k, spec } of lettersOf(rack)) { now.letters++; this.put(spec, (o) => { now.letters--; o.position.x = -(o.userData.left + o.userData.width / 2); const g = this.stand(o, x, y ?? low, z, 0, rack.letter, into); g.rotation.z = Math.sin(k * 2.3) * 0.045; if (this.veiled) this.stage.warm(g); }); }
    set.raise({ ...room, things: [...room.things, BY].map((t) => ({ turn: 0, size: 1, walls: [], ...t })) }, (o, t) => {
      if (t.raw) tint(o, RAWS[Math.abs(Math.round(t.x * 7 + t.z)) % RAWS.length]);
      if (t.hero !== undefined) { madeBy(o, finishOf(t.creature)); const h = Object.assign(heroes[t.hero], { o, x: t.x, y: t.y, z: t.z, size: t.size }); if (h.kin && heroes === this.heroes) this.remake(t.hero, t.creature, h.kin); }
      if (this.veiled) this.stage.warm(o);
    });
    const bench = benchTop(top); into.add(bench); far.g.add(standIn(room.things.find((t) => t.make === 'case')));
    far.raise(paned(round, daylight(OPENING).pane), (o, t) => { if (t.name === 'class-clock') setClock(o, OPENING); if (this.veiled) this.yonder.warm(o); });
  }
  stand(o, x, y, z, turn, size, into = this.root) { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); into.add(g); return g; }
  async put(spec, place) { place((await shelf.want(spec)).clone()); this.stage.dirty = true; }

  // ---- what is looked at ----
  show() { const cold = !this.on; this.open(); if (cold || this.seat !== null) this.go(null, cold); this.stage.stale = true; }
  // All the heroes, to pick one from.
  cast() { const cold = !this.on; this.open(); if (this.seat !== 'cast') this.go('cast', cold); }
  // One hero, close by. Straight there when nothing was being looked at before.
  // who: their race, gender and alignment. The figure on the board is changed for one like that, as soon as there is one, and keeps the place.
  choose(name, who) { const n = ROLES.findIndex((r) => r.model === name); if (n < 0) return; const cold = !this.on; this.open(); if (this.seat !== n) this.go(n, cold); if (who) this.remake(n, name, who); }
  async remake(n, name, kin) {
    const { heroes, set } = this, h = heroes[n]; this.kin = [n, name, kin]; h.kin = kin; const m = (this.wanted = shelf.want({ kind: 'creature', name, letter: '@', color: 7, level: 1, kin })), now = (await m).clone(); if (this.wanted !== m || !h.o) return;
    madeBy(now, finishOf(name)); now.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); now.position.copy(h.o.position); now.rotation.copy(h.o.rotation); now.scale.multiplyScalar(h.size ?? 1); h.o.parent.add(now); h.o.removeFromParent(); const at = set.things.find((t) => t[0] === h.o); if (at) at[0] = now; h.o = now; this.stage.dirty = true;
  }
  // The side of the kiln, with all of its switches. From the rack the camera goes over to it. From anywhere else, as from a dungeon, it is simply there.
  kiln() { const cold = !this.on; this.open(); if (this.seat !== 'kiln') this.go('kiln', cold); return cold; }
  // ---- the finished pieces ----
  get among() { return FINISHED.test(this.seat); }
  has(what) { return FINISHED.test(what) && (what === 'pride' ? !!latest(this.made) : there(this.made).length > 0) && (!idOf(what) || there(this.made).some((p) => p.id === idOf(what))) && !(bayOf(what) >= (this.store.key ? this.store.bays : 1)); }
  // Where the newest one is: on the stand, or in the storeroom if it is too large for that.
  get newest() { const p = there(this.made).at(-1); return p === latest(this.made) ? 'pride' : 'hall0'; }
  visit(what) { if (!this.on || this.veiled || this.fixed || !this.has(what)) return false; if (this.seat !== what) this.go(what); return true; }
  // Where a piece is kept: on the stand, or on one of the shelves.
  homeOf(id) { const s = this.store.slot(id); return s ? `hall${s.bay}` : 'pride'; }
  // One to the left (-1) or to the right: from the rack to the stand, then along the shelves, and close by from one piece to the next. null: back at the rack. undefined: there is nothing further.
  beyond(by) {
    const id = idOf(this.seat); if (id) { const all = there(this.made), p = all[all.findIndex((q) => q.id === id) + by]; return p && `piece:${p.id}`; }
    const row = [null, ...(this.has('pride') ? ['pride'] : []), ...Array.from({ length: this.store.key ? this.store.bays : 0 }, (_, i) => `hall${i}`)]; return row[row.indexOf(this.seat) - by];
  }
  // Where a click goes: to what was pressed, or 'scores' for the list. From the newest piece close by one goes on to all the others, and from one of those back to its shelf. null: back to the rack. undefined: nothing is there.
  leads(x, y) {
    const to = this.goesTo(x, y), id = idOf(this.seat); if (!this.among) return to || undefined; if (id) return to && idOf(to) && to !== this.seat ? to : this.homeOf(id) === 'pride' ? 'hall0' : this.homeOf(id);
    if (this.seat === 'pride') return to === 'pride' ? undefined : to || (x < this.stage.renderer.domElement.clientWidth * 0.2 ? 'hall0' : null); return to === this.seat ? undefined : to;
  }
  // What of all this is at this place on the page, if nothing stands before it.
  goesTo(x, y) {
    if (!this.on || this.veiled || this.trip || this.fixed) return null; const e = this.stage.renderer.domElement, at = new THREE.Vector2((x / e.clientWidth) * 2 - 1, 1 - (y / e.clientHeight) * 2); if (this.seat === null) { ray.setFromCamera(at, this.stage.camera); if (this.now.set.things.some(([o, , t]) => (!t.make || t.make === 'case') && ray.ray.intersectsBox((o.userData.around ||= new THREE.Box3().setFromObject(o))))) return null; }
    ray.setFromCamera(at, this.yonder.camera); if (this.among && this.seat !== 'pride' && !(idOf(this.seat) && this.homeOf(idOf(this.seat)) === 'pride')) return this.store.hit(ray.ray, MID).what;
    let far = Infinity, what = null; for (const [o, , t] of this.now.far.things) { if (t.sign || (t.name && t.name !== 'mini-kiln') || t.make === 'bulb') continue;      // only what is large is in the way: a small thing before the stand is pressed with it
      const d = ray.ray.intersectBox((o.userData.around ||= new THREE.Box3().setFromObject(o)), MID)?.distanceTo(ray.ray.origin) ?? Infinity; if (d < far) { far = d; what = (t.kept && this.seat !== null ? `piece:${t.kept}` : t.goes) || null; } } return what;
  }
  // lacks: how much of it is still to come.
  // As long as not all of it is there, none of it is shown, and then everything at once: nobody sees the class being filled piece by piece. What is seen until then is a lump of clay that is made into one of those who stand about here (ui/kneading.js), which
  // covers the page (cover) as soon as there is something to wait for, gets on as more of it is there (part), and is gone when it is done (bare). Nothing is drawn meanwhile, but the graphics card is told of all there will be (warm), and the first pictures are drawn while it is still covered.
  // However slow a machine is, it is waited for as long as something more keeps coming. Only when nothing does is what there is shown.
  get lacks() { return this.now.letters + this.now.set.missing + this.now.far.missing; }
  get whole() { return !!this.now && !this.lacks && (!!this.hung || this.fixed || this.seat !== null) && (this.fixed || this.also()); }      // hung: the cards with what there is to choose
  also() { return true; } cover() {} part() {} bare() {}      // main.js has more to say. also: whether what the page itself has for the title is there
  veil(on) {
    this.veiled = on; this.idle = 0; this.left = Infinity; this.most = 0; this.stage.renderer.domElement.toggleAttribute('data-veiled', on); this.stage.dirty = true; if (on) return;
    this.since = null; const drawn = (n) => requestAnimationFrame(async () => { if (this.veiled) return; if (n) { drawn(n - 1); return; } await this.bare(); this.since = null; this.rise(); }); drawn(2);      // the first pictures take longest
  }
  wait(dt) {
    if (this.whole) { this.veil(false); return; } this.cover(); const left = this.lacks; this.most = Math.max(this.most, left); if (left !== this.left) { this.left = left; this.idle = 0; } else if ((this.idle += dt) > STUCK) { this.veil(false); return; }
    if (this.most) this.part(1 - left / this.most);
  }
  // venue: says where one is, 1 to 30 (shed.js, places.js), and pieces: what has been made so far. They are asked each time the title comes up, since they only change between two games, and have to be known by then. Places that are no longer so are cleared away.
  open() { if (this.on) return; this.on = true; this.home = this.venue() ?? this.home; this.made = this.pieces() || []; this.since = null; this.veiled = true; this.furnish(); if (!this.fixed) for (const [key, k] of this.kept) if (k.like !== this.like) { this.kept.delete(key); k.set.clear(); k.far.clear(); k.g.removeFromParent(); k.far.g.removeFromParent(); } this.veil(!this.whole); this.root.visible = true; const s = this.stage; s.shot = this; s.lens.set(this.now.rack.tall ? SHARP : SOFT); s.stale = true; }
  hide() {
    if (!this.on) return; this.on = false; if (this.veiled) this.veil(false); this.root.visible = false; this.store.clear(); this.yonder.away(); this.seat = null; const s = this.stage, { key } = s.set, cam = key.shadow.camera; this.soften(0);
    Object.assign(cam, { left: -10, right: 10, top: 10, bottom: -10, far: 84 }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.02; s.torch.distance = 9; s.shot = null; s.zoom = 1; s.nears(); s.fit(); s.aside(0); s.mood(s.flags || []); s.stale = true;
  }
  // Where the camera looks (x, y, z), from which side (yaw), how steeply (tilt) how far off, and through how wide a lens: for the rack, or for the hero of seat n.
  view(n) {
    const a = this.stage.camera.aspect, { rack } = this.where(a), { rows, front, back, lid } = rack, tall = !!rack.tall, first = rows.find((r) => r.seats);
    if (n === 'kiln') { const { x, y, z, w, h } = this.face.frame, small = Math.min(innerWidth, innerHeight) < 560; return { x, y: y + (small ? 0 : 0.25), z, yaw: -0.13, tilt: 0.045, lens: LENS, far: Math.max(h / (2 * LENS * (small ? 0.88 : 0.68)), w / (2 * LENS * a * (small ? 0.93 : 0.6))) }; }
    if (FINISHED.test(n)) { const at = this.sight(n); return { x: (at.x - SPOT.x) * K, y: (at.y - SPOT.y) * K, z: (at.z - SPOT.z) * K, yaw: at.yaw, tilt: at.tilt, lens: LENS, far: K * at.far }; }
    // The box, or its cells with the heroes: as big as fits in what the buttons leave free. Behind it there is the workshop, for which there is the more room the less steeply one looks down.
    if (n === 'cast') return this.over({ w: rack.w / 2 - 0.2, lo: [rack.floor, lid.z0], hi: [rack.floor + 1.9, first.z0 + 0.6], tilt: 0.72, least: CLOSEST });
    if (n === null) { const aside = this.small && !tall; return this.over(tall ? { w: rack.w / 2 + 0.25, lo: [0, front + 0.3], hi: [2.8, back - 1.2], tilt: 0.64, lens: 0.38, top: 0.8, under: 0 } : { w: rack.w / 2 + (aside ? 0.3 : 0.7), lo: [0, aside ? lid.z0 + 1.2 : front + 0.3], hi: [2.4, back], tilt: 0.38, lens: WIDE, under: 0, top: aside ? 1 : 0.52 }); }
    // On a small screen the hero gets all that the options leave free, through a wider lens. One looks over the edge of the cell.
    const s = seatOf(n, rack), yaw = -s.x * 0.028; if (this.small || tall) return { ...this.over({ w: 1.5, lo: [s.y - 0.1, s.z + 0.8], hi: [s.y + 2.15, s.z], lens: NEAR, least: CLOSEST, tilt: 0.55, rest: 0.5 }), x: s.x, yaw };
    return { x: s.x, y: s.y + 0.85, z: s.z, yaw, tilt: 0.52, far: Math.max(9.4, 7.6 / Math.max(0.55, a * 0.56)), lens: LENS };
  }
  // The same for the finished pieces, in the sizes of the workshop: all of the stand, all of a shelf, or one piece with its label, looked at as steeply as the board above it allows.
  sight(n) {
    const id = idOf(n), s = id && this.store.slot(id), p = prideAt(this.where().step, this.made), see = (o) => framed(o, LENS, this.stage.camera.aspect); if (!id) return see(n === 'pride' ? prideView(p) : this.store.bay(bayOf(n)));
    const { w, h, d } = (s || p).size, { x, z } = s || p.at, y = (s || p).y, front = s ? s.front : p.z + p.d / 2, half = Math.max(w / 2, 0.8) + 0.08; return see({ lo: [x - half, y - (s ? 0.6 : 1), z - d / 2], hi: [x + half, y + h + 0.05, Math.max(front + 0.15, z + d / 2)], yaw: s ? 0.1 : -0.12, tilt: s ? Math.max(0.16, Math.min(0.5, Math.atan((s.roof - 0.25) / (front - z + d / 2)))) : 0.5 });
  }
  // From where one looks down on everything from lo, in front, to hi, at the back, each [how high, how far to the front], and w to either side of the middle, so that it is just in what is left free: `under` of the height is covered from below, and `beside` of the width from the right (the stage puts the middle of the
  // picture in the middle of the rest). top: how far up it may go, where 1 is the edge of the picture. rest: how much of what is left over goes below it.
  over({ w, lo, hi, tilt, lens = LENS, least = 0, under = this.under, top = 1, rest = 0 }) {
    const c = Math.cos(tilt), s = Math.sin(tilt), a = this.stage.camera.aspect * (1 - this.beside), foot = 2 * under - 0.97, [dy, dz] = [hi[0] - lo[0], lo[1] - hi[1]], deep = dz * c - dy * s, up = dz * s + dy * c, head = (far) => (foot * far * lens + up) / ((far + deep) * lens);      // head: where hi is in the picture, if lo is at its foot, and that far off
    let near = Math.max(least, w / (lens * a), (w / (lens * a)) - deep), far = near; if (head(near) > top * 0.97) { let big = near * 2; while (head(big) > top * 0.97 && big < 500) big *= 2; for (let i = 0; i < 24; i++) { far = (near + big) / 2; if (head(far) > top * 0.97) near = far; else big = far; } }
    const y = foot + rest * Math.max(0, top * 0.97 - head(far)), off = -y * lens * far; return { x: 0, y: lo[0] + off * c, z: lo[1] - off * s, yaw: 0, tilt, far, lens };
  }
  // Where hero n is on the page: the middle, the board under their feet, how wide their place is and how high.
  // Or a pet: 'cat' or 'dog'.
  spot(n) {
    const pet = typeof n === 'string', s = pet ? petAt(n, this.now.rack) : seatOf(n, this.now.rack), wide = pet ? 1.04 : APART, tall = pet ? 1.1 : 2.25, { camera, renderer: { domElement: e } } = this.stage, on = (x, y) => { const p = new THREE.Vector3(X + x, y, s.z + 0.6).project(camera); return [((p.x + 1) / 2) * e.clientWidth, ((1 - p.y) / 2) * e.clientHeight]; }, [x, y] = on(s.x, s.y), [x1] = on(s.x + wide, s.y), [, y1] = on(s.x, s.y + tall); return { x, y, w: x1 - x, h: y - y1 };
  }
  // How far down the page the labels on the lid begin: 0 is the upper row of them, and 1 the lower one. That is while the camera looks at all of the box.
  edge(n) { const { rack, rack: { lid: { z0, z1 } } } = this.now, e = this.stage.renderer.domElement, p = new THREE.Vector3(X, rack.high, z0 + 0.3 + n * (z1 - z0) * (rack.tall ? 0.56 : 0.64)).project(this.rest); return ((1 - p.y) / 2) * e.clientHeight; }
  get rest() { const c = (this.eye ||= new THREE.PerspectiveCamera()); c.copy(this.stage.camera, false); this.aim(c, this.view(null)); return c; }
  // What there is to choose is on paper labels, stuck on the lid of the box, and they stay there wherever one looks. list: [{ x, y, w, h, tilt, paper, lines: [{ text, y, size, long, bold }] }],
  // in dots of the page, as it all is when the camera looks at the whole rack: the middle of each, and in each line how far down from there its middle is, and how high and long its letters are.
  cards(list) {
    const key = JSON.stringify([list, innerWidth, innerHeight, this.now.key]); if (key === this.cardKey) return; this.cardKey = key; const c = this.rest, e = this.stage.renderer.domElement, Y = this.now.rack.high - 0.03 + LABEL, at = (x, y) => { const p = new THREE.Vector3((x / e.clientWidth) * 2 - 1, 1 - (y / e.clientHeight) * 2, 0.5).unproject(c).sub(c.position); return p.multiplyScalar((Y - c.position.y) / p.y).add(c.position); };
    if (this.hung) { this.hung.removeFromParent(); wipe(this.hung); } const all = (this.hung = new THREE.Group()); this.root.add(all); this.labels();
    for (const o of list) {
      const mid = at(o.x, o.y), k = at(o.x + 50, o.y).sub(mid).length() / 50, g = new THREE.Group(), w = o.w * k, long = (at(o.x, o.y + 10).z - at(o.x, o.y - 10).z) / 20 / k; g.position.set(mid.x - X, Y, mid.z); g.rotation.set(-Math.PI / 2, 0, o.tilt); g.scale.y = long; const put = (lines, wide, high, more, y = 0, z = 0) => { const p = plaque(lines, wide, high, { align: 'center', middle: true, fine: 150, ...more }); p.position.set(0, y, z); p.castShadow = !z; p.renderOrder = z ? 1 : 0; g.add(p); };
      put([{ text: '' }], w, o.h * k, { paper: o.paper }); for (const l of o.lines) put([{ text: l.text, head: l.bold }], w - 0.1, l.size * k * 1.5, { size: (l.long * k) / (wideOf(l.text) * 0.7) }, -l.y * k, 0.012); all.add(g);
    } this.stage.dirty = true;
  }
  // While a hero is chosen the page has labels of its own in their place.
  labels() { if (this.hung) this.hung.visible = typeof this.seat !== 'number' && this.seat !== 'cast'; }
  // The one that is pointed at comes a little nearer.
  near(n) { this.hung?.children.forEach((g, i) => { const was = g.scale.x; g.scale.x = i === n ? 1.05 : 1; g.scale.y *= g.scale.x / was; }); this.stage.dirty = true; }
  // Who stands there on the page, if anybody.
  who(x, y) { const n = ROLES.findIndex((_, i) => { const p = this.spot(i); return Math.abs(x - p.x) < p.w / 2 && y < p.y + p.h * 0.12 && y > p.y - p.h; }); return n < 0 ? null : n; }
  go(n, now = false) {
    if (this.veiled && n !== null) this.veil(false);      // nobody waits for the rest of it who wants to go on
    if (FINISHED.test(n)) { this.store.raise(this.home ?? CLASS, this.now.far.room.x0, this.made, this.scores()); this.store.near(idOf(n) ? this.store.slot(idOf(n))?.bay ?? 0 : bayOf(n) || 0); }
    const from = this.at; this.was = this.seat; this.seat = n; this.labels(); const to = this.view(n); if (now || !from || this.stage.calm) { this.trip = null; this.at = to; } else this.trip = { start: { ...from }, n, t: 0, long: this.among || FINISHED.test(this.was) ? 2 : Math.min(1.5, 0.5 + 0.06 * Math.hypot(to.x - from.x, to.y - from.y, to.far - from.far)), back: Math.min(2, 0.2 * Math.abs(to.x - from.x)) };
    this.stage.dirty = true;
  }

  // ---- for the stage ----
  step(dt) {
    if (this.veiled) this.wait(dt);
    const p = this.trip; if (!p) return false; p.t = Math.min(1, p.t + dt / p.long); const k = ease(p.t), to = this.view(p.n), out = {}; for (const n of Object.keys(to)) out[n] = mix(p.start[n], to[n], k);
    out.far += p.back * Math.sin(Math.PI * k); this.at = out; if (p.t >= 1) this.trip = null; return true;
  }
  aim(c, { x, y, z, yaw, tilt, far, lens }) { c.fov = degrees(lens); c.position.set(X + x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far); c.lookAt(X + x, y, z); c.far = Math.max(180, far + 100); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  place(c) {
    if (!this.fixed && this.now.rack !== this.where(c.aspect).rack) { this.trip = null; this.furnish(); if (!this.whole) this.veil(true); }      // the phone was turned, or unfolded, and the other rack may still have to be made
    if (!this.trip) this.at = this.view(this.seat); const { x, y, z, far } = this.at, s = this.stage; this.aim(c, this.at); this.yonder.aim(c, X, far); this.now.far.face(this.yonder.camera.position); this.store.face(this.yonder.camera.position); if (this.store.key && (this.among || FINISHED.test(this.was))) this.now.far.walls.get('left').visible = false;      // as on a stage: what is left of that wall is the end of it (store.js)
    this.mid.set(X + Math.max(-8, x * 0.8), 0, Math.max(5, z)); this.lit.set(X + x, y, z); s.scene.fog.near = far + 40; s.scene.fog.far = far + 110; this.placed?.();
  }
  // Early in the morning: the sun is low and comes straight in, and there is not much light yet from anywhere else. What it is aimed at is the floor, so most of the shadows it has are for above that: whoever walks past is tall.
  // Close to the heroes there is less of it: what lights all of the rack from in front would make one of them glow.
  get close() { return this.seat === 'kiln' || !this.at ? 0 : Math.max(0, Math.min(1, (26 - this.at.far) / 12)); }
  light() {
    if (this.now.light) this.bulb(this.now); else this.day(); this.afar();
  }
  day() {
    const s = this.stage, { key, fill, rim } = s.set, cam = key.shadow.camera, close = this.close, span = typeof this.seat !== 'number' || this.trip ? 17 : 12; s.scene.background.set(DAY); s.scene.fog.color.set(DAY); key.color.set(0xffd296); key.intensity = mix(2.9, 2.1, close); fill.color.set(0xe8d3dc); fill.groundColor.set(0xb8907c); fill.intensity = 1.3; rim.color.set(0xffcf98); rim.intensity = 0.35;
    key.position.copy(this.sun).setY(this.sun.y + HIGHER).normalize().multiplyScalar(FAR); if (cam.right !== span) { Object.assign(cam, { left: -span, right: span, top: span * 1.55, bottom: -span * 0.45, far: REACH }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.035; } this.soften(SPREAD, span);
    const { x, y, z, yaw } = this.at || this.view(this.seat); s.torch.color.set(0xffe2bc); s.torch.distance = 16; s.torch.position.set(X + x + Math.sin(yaw) * 5, y + 5, z + Math.cos(yaw) * 5); s.torch.intensity = mix(14, 2.5, close);
  }
  // The workshop has the same lamps, as far from everything as they are here, and the bulb where it really is.
  afar() {
    const { yonder: o, stage: { scene, set: { key, fill, rim }, torch } } = this, cam = o.key.shadow.camera, { bulb } = this.now, one = (to, from) => { to.color.copy(from.color); to.intensity = from.intensity; }; for (const n of ['key', 'fill', 'rim']) one(o[n], { key, fill, rim }[n]); o.fill.groundColor.copy(fill.groundColor); o.scene.background.copy(scene.background); o.scene.fog.color.copy(scene.background);
    const gone = this.at && this.store.key ? SPOT.x + this.at.x / K : 0, x = Math.round(20 * Math.max(gone, Math.min(0, (gone + 7) * 1.8))) / 20; if (o.key.target.position.x !== x) { o.key.target.position.x = x; o.key.target.updateMatrixWorld(); o.stale = true; }      // its shadows are for what is looked at, and the storeroom has lamps of its own
    (this.now.light ? o.key.position.copy(key.position) : o.key.position.copy(this.sun).multiplyScalar(FAR)).add(o.key.target.position); o.rim.position.copy(rim.position); if (cam.right !== ROUND) { Object.assign(cam, { left: -ROUND, right: ROUND, top: ROUND * 1.55, bottom: -ROUND * 0.45, near: 1, far: REACH }); cam.updateProjectionMatrix(); } const much = SPREAD * (this.now.light ? 1.6 : 1); o.soft = [(much * REACH) / (2 * ROUND), (much * 28) / (2 * ROUND)]; o.lamp = this.sample.userData.clay.uClayLamp;
    o.torch.color.copy(torch.color); if (bulb) { const [, power, reach] = this.now.light.torch; const far = Math.min(1, -x / 6); o.torch.position.set(x < 0 ? x : bulb.x, mix(bulb.y - 0.9, 9, far), mix(bulb.z + 0.6, 9, far)); o.torch.intensity = power * mix(0.24, 0.6, far); o.torch.distance = reach; } else { o.torch.position.copy(o.camera.position); o.torch.intensity = 10; o.torch.distance = 16; }
  }
  // In the shed there is no sun: one bulb lights the shelves from above, and the day is only there between the planks.
  bulb({ light: { key: [hue, much], from, fill: [sky, ground, soft], rim: [edge, back], dark, torch: [warm, power, reach] } }) {
    const s = this.stage, { key, fill, rim } = s.set, cam = key.shadow.camera, close = this.close, span = typeof this.seat !== 'number' || this.trip ? 17 : 12; s.scene.background.set(dark); s.scene.fog.color.set(dark); key.color.set(hue); key.intensity = mix(much, much * 0.85, close); fill.color.set(sky); fill.groundColor.set(ground); fill.intensity = soft; rim.color.set(edge); rim.intensity = back;
    key.position.set(...from).normalize().multiplyScalar(FAR); if (cam.right !== span) { Object.assign(cam, { left: -span, right: span, top: span * 1.55, bottom: -span * 0.45, far: REACH }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.035; } this.soften(SPREAD * 1.6, span);
    this.now.bulb ||= this.now.far.room.things.find((t) => t.make === 'bulb'); s.torch.color.set(warm); s.torch.distance = reach; s.torch.position.set(X + 3.4, 11.9, 6); s.torch.intensity = mix(power, power * 0.55, close);      // the bulb is a long way off, for somebody that small: this is what one has close by to see them with
  }
  // The sun is not a point, so the shadow of somebody who walks by further off is softer than that of a figure on its board. All clay has this in common (claySet in claymation/kit).
  soften(much, span = 1) { (this.sample ||= clay(0)).userData.clay.uClayLamp.value.set((much * REACH) / (2 * span), (much * 28) / (2 * span)); }
  // Twelve times a second. This is the real world, where clay is clay: nothing on the shelves moves by itself, not even to blink. Only in play are they alive. All that moves here are the shadows of the class.
  pose(t) { this.since ??= t; if (!this.shadows.g.visible) return; const n = this.shadows.show(this.stage.calm ? STILL : t - this.since, 1, narrowOf(this.stage.camera.aspect)); if (n || this.there) this.changed(); this.there = n; }
}
