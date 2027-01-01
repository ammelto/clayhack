// Looking at the finished sculpture (trophy.js). It has a scene of its own, and the stage lends it the picture. One can turn it, come closer and go along it, and there are stops: the whole of it in
// the middle, on one side the building of the hero's class and every treasure in it, on the other every level from the top down. What there is to tell about a level is on a sign that stands beside it (signs.js), which one can go up to. A treasure that is looked at is lifted a little, and what it has to tell is
// cut into a tablet, which is held up beside it. It is evening or night in the class by then (game/clock.js, daylight.js), and three lamps are on it, like on anything in a gallery (lamps.js). The end of a game (ending.js) shows it in here, and sets the hero in it.
import * as THREE from 'three';
import { clay, claySet } from 'claymation/kit';
import { closing } from '../../game/clock.js';
import { isShed, venueOf } from '../../game/venue.js';
import { about } from '../../game/closing.js';
import { nameOf } from '../../game/tower.js';
import { RAWS, setClock } from '../../models/props/classroom.js';
import * as shelf from '../../models/shelf.js';
import { daylight, paned, shedlight } from '../daylight.js';
import { Lamps } from '../lamps.js';
import { plinthOf } from '../plinth.js';
import { fold, plaque, wipe } from '../plaque.js';
import { BENCH, Room } from '../room.js';
import { PLY } from '../specs.js';
import { tint } from '../tint.js';
import { FORGET, HOLD } from '../zoom.js';
import { hallOf } from './halls/index.js';
import { Path } from './path.js';
import { portrait, slabOf } from './portrait.js';
import { Signs } from './signs.js';
import { ground } from './land.js';
import { Trophy } from './trophy.js';

const FOV = 24, ROUND = 1.02, TALL = 0.9, BRIGHT = 1.08, TILT = [0.04, 1.45], NEAR = 2.2, RUNS = 700, BESIDE = 10, V = new THREE.Vector3();      // RUNS: how long a wheel that runs on by itself, in milliseconds, is stopped at each stop. BESIDE: how many dots beside a treasure still are a click on it
const PAPER = 0xf3e2c4, ROWS = 13, LETTERS = 34, FAR = 1, SEEN = { turn: 0.2, tilt: 0.44, off: 0.9, up: 0.01, part: 0.3 };      // SEEN: from where the picture for others is taken, and how much of it is the hero's. the tablet: how many lines go on it, how long they are, how far from the camera it is held at the least
const MACRO = { band: 0.27, blur: 1.5 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); export const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// What is still to be painted is the colour of its clay.
const dry = (o, t) => { if (t.raw) tint(o, RAWS[Math.abs(Math.round(t.x * 7 + t.z)) % RAWS.length]); };
// An angle as near to another as it can be.
export const near = (a, b) => { const d = (b - a) % (2 * Math.PI); return a + (d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d); };

// How near the camera sees anything, from so far off, and how far from it a tablet is held: always where it is seen.
const nearest = (far) => (far > 90 ? far * 0.2 : clamp(far * 0.02, 0.1, 6)); export const heldAt = (far) => Math.max(FAR, nearest(far) * 1.3);
// The pages of a tablet, each of so many rows. What belongs together stays on one page if it can: all of one line that was too long, and a head with what comes first under it.
export function leavesOf(lines) {
  const parts = []; let head = null; for (const l of lines) { const rows = fold(l.text, LETTERS).map((r, i) => ({ ...r, head: l.head, in: l.head ? 0 : i ? 1.6 : 0.4 })); if (head) head.push(...rows); else parts.push(rows); head = l.head ? head || parts.at(-1) : null; }
  const leaves = [[]]; for (const part of parts) { if (leaves.at(-1).length && leaves.at(-1).length + part.length > ROWS && part.length <= ROWS) leaves.push([]); for (const r of part) { if (leaves.at(-1).length === ROWS) leaves.push([]); leaves.at(-1).push(r); } } return leaves;
}

export class View {
  constructor(stage) { this.stage = stage; this.on = false; this.clock = (game) => closing(game.atlas); this.onMove = this.onOpen = () => {}; }

  // ---- open and shut ----
  // m, atlas, who, scores: a finished game, as Trophy wants it. It resolves once all of it is there, if only coarsely. unseen: it is only made ready, while the stage shows something else, until appear() is called.
  open(game, unseen = false) {
    this.close(); const st = this.stage, step = venueOf(game.place), hour = daylight(this.clock(game)), day = (this.day = isShed(step) ? shedlight(hour) : hour), scene = (this.scene = new THREE.Scene()), camera = (this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400)); scene.background = new THREE.Color(day.dark); scene.add(camera);
    const set = (this.set = claySet(scene, { light: [day.sun, day.bright, day.from, day.sky, day.ground, day.soft, day.edge, day.rim, BRIGHT], size: 9, shadowSize: 10 })); set.backdrop.visible = false; set.key.shadow.normalBias = 0.035; this.beam = set.key.position.clone().normalize(); this.away = false; this.power = { key: set.key.intensity };
    Object.assign(this, { on: true, over: false, index: 0, stops: [], key: null, tablet: null, leaf: 0, aside: 0, asideGoal: 0, shift: [0, 0], held: false, path: null, turned: false, strayed: false, landed: -Infinity, wheeled: -Infinity, lens: { focus: 0.5, band: 0.6, blur: 0, vignette: day.shade }, exposure: BRIGHT, light: 1 });
    // What is on the shelf already changes it while it is still being made, before there are any lamps.
    this.trophy = new Trophy({ ...game, changed: () => { st.dirty = true; if (this.trio) this.trio.stale = true; } }); scene.add(this.trophy.root); const { box, plan } = this.trophy; this.whole = box; this.at = { x: 0, y: 0, z: 0, tilt: 0.5, turn: 0.2, far: 60 }; this.room = new THREE.Box3(new THREE.Vector3(-plan.wide, 0, plan.back), new THREE.Vector3(plan.wide, plan.tall, plan.front));
    // It stands where it was made, in the clay class or the shed before that, on all the tables there are, and the room is made to fit it (plinth.js).
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), { k, room } = plinthOf(size.x, size.z, step, plan.big); this.reach = Math.hypot(size.x, size.z) / 2; this.k = k; const place = (this.class = new Room(() => { st.dirty = true; })); place.stand(c.x, box.min.y + 0.1 - (BENCH + PLY) * k, c.z, k); place.raise(paned(room, day.pane), (o, t) => this.placed(o, t)); scene.add(place.g); this.trio = new Lamps(scene, set.key, this.whole, day.show); scene.fog = new THREE.Fog(day.dark, 100, 200);
    if (!unseen) this.appear(); this.pace = 3;
    return this.trophy.start().then((t) => { if (this.trophy !== t || !this.on) return null; t.lamps(day.lamps); this.stopsOf(); return t; });
  }
  // The picture is its own from now on.
  appear() { this.stage.lend(this); this.at = { ...this.at, ...this.far() }; this.goal = { ...this.at }; }
  // Things in the room as they are at this hour: what is not painted yet, and the clock.
  placed(o, t) { dry(o, t); if (t.name === 'class-clock') setClock(o, this.day.hour); }
  // Also when it broke off half way.
  close() { if (!this.on) return; this.on = false; this.putDown(true); this.signs?.done(); this.signs = null; this.class?.clear(); this.trophy?.done(); this.trio?.done(); this.class = this.trophy = this.trio = null; this.scene.traverse((o) => { if (o.isLight) o.dispose?.(); }); this.stage.lend(null); }
  // Everything can be walked round now.
  begin(index = this.home) { this.over = true; this.visit(index, true); }
  stopsOf() {
    const { layout, room, plan } = this.trophy, levels = (layout?.storeys || []).filter((s) => !s.raw && !s.twin).map((s) => ({ kind: 'level', s, name: s.floors.map(nameOf).join(', ') || `${s.level}`, lines: s.floors.flatMap((f) => about(f, [s, s.other].flatMap((half) => (half?.marks?.firsts || []).map((o) => o.name)))).map((text) => ({ text })), depth: s.floors[0]?.depth ?? 0 })), keys = [...room.treasures.keys()].sort((a, b) => (b === 'hero') - (a === 'hero'));
    this.stops = [...levels.reverse(), { kind: 'whole', name: 'The whole dungeon' }, { kind: 'room', name: hallOf(plan.who)[plan.deeds ? 'title' : 'ruin'] }, ...keys.map((key) => { const { title, lines } = room.treasures.get(key), one = lines.length === 1 && lines[0].text; return { kind: 'treasure', key, name: one && one.length < 64 && !one.includes(title) && !/^(urn|gold|score|hourglass)/.test(key) ? `${title}: ${one}` : title }; })]; this.home = levels.length; this.index = this.home; this.plan = plan; this.putUp();
  }

  putUp() {
    const { cave, layout } = this.trophy; if (!cave || !this.home) return; const seen = new Map(), soil = (x, z) => { const g = ground(layout.land, x, z, seen); return g.wet > 0.05 || g.hot ? 'wet' : g.road && g.road.off < g.road.wide ? 'road' : null; };
    const signs = (this.signs = new Signs({ ground: (ray) => cave.at(ray), soil, table: this.whole.min.y + 0.1, taken: [this.room], glow: 0.12 + this.day.page * 0.5 })); this.scene.add(signs.root);
    signs.plan(this.stops.slice(0, this.home).map((stop, index) => ({ index, title: stop.name, leaves: leavesOf(stop.lines), box: this.boxOf(stop), turn: this.viewOf(stop, null, 0).turn, tilt: this.viewOf(stop, null, 0).tilt })));
  }

  // ---- where the camera goes ----
  // From where a box just fills the picture, seen from there. side: how much of the picture beside it is wanted for something else; there is always some left at the bottom for the buttons.
  fit(box, turn, tilt, margin = 1.06, aside = this.asideGoal) {
    const c = box.getCenter(new THREE.Vector3()), a = this.camera.aspect, k = aside > 0 && this.wide ? [0.56, 0.86] : [0.94, aside ? 0.42 : 0.84], ct = Math.cos(turn), st = Math.sin(turn), ci = Math.cos(tilt), si = Math.sin(tilt); let far = 0;
    for (let i = 0; i < 8; i++) { V.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); const x = V.x * ct - V.z * st, w = V.x * st + V.z * ct, y = V.y * ci - w * si, z = w * ci + V.y * si; far = Math.max(far, z + (Math.abs(x) * margin) / (tan * a * k[0]), z + (Math.abs(y) * margin) / (tan * k[1])); }
    return { x: c.x, y: c.y, z: c.z, turn, tilt, far };
  }
  // The land never fills the corners of its box, so all of it could be looked at from nearer than that. It is seen from further off all the same, with the table round it and what lies there, or nobody would know how small it is. close: as near as it goes.
  far(turn = 0.2, tilt = 0.42, close = false) { const f = this.fit(this.whole, turn, tilt); return { ...f, far: f.far * (close ? 0.84 : this.wide ? ROUND : TALL) }; }
  fly(to, pace = 3.2) { this.goal = { ...this.goal, ...to, turn: near(this.at.turn, to.turn ?? this.goal.turn) }; this.pace = pace; if (this.stage.calm) this.at = { ...this.goal }; this.stage.dirty = true; }
  get wide() { return this.camera.aspect > 1.05; }
  boxOf(stop) { if (stop.kind === 'whole') return this.whole; if (stop.kind === 'room') return this.room; if (stop.kind === 'level') { const b = new THREE.Box3(); for (const p of this.trophy.cave.pieces) if (p.storey && (p.storey === stop.s || p.storey.twin === stop.s)) b.union(p.box); const sign = this.signs?.all.get(this.stops.indexOf(stop)); if (sign?.g) b.union(sign.seen); return b; } const g = this.trophy.room.things.get(stop.key), b = g ? g.userData.box.clone() : this.room.clone(), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = Math.max(0.42, Math.min(1.5, Math.max(s.x, s.y, s.z) * 0.8)); return new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(r * 2, r * 2, r * 0.6)); }
  // From where one looks at a stop. from: { turn, tilt }, if it is to be seen from there. aside: whether there is a tablet beside it.
  viewOf(stop, from = null, aside = this.asideGoal) {
    const [turn, tilt] = from ? [from.turn, clamp(from.tilt, 0.16, 1.2)] : stop.kind === 'whole' ? [0.2, 0.42] : stop.kind === 'level' ? [stop.s.half ? stop.s.part.turn : stop.s.at.turn, stop.s.open ? 0.75 : 0.32] : stop.kind === 'room' ? [0.06, 0.16] : [clamp((V.copy(this.trophy.room.spot(stop.key)).x || 0) * -0.05, -0.25, 0.25), 0.24]; return stop.kind === 'whole' ? this.far(turn, tilt) : this.fit(this.boxOf(stop), turn, tilt, undefined, aside);
  }
  // Go to a stop.
  visit(index, quick = false) {
    const was = this.stops[this.index], stop = this.stops[(this.index = clamp(index, 0, this.stops.length - 1))]; if (!stop) return; const { room } = this.trophy, goes = this.held && was?.kind === stop.kind; this.path = null; this.turned = this.strayed = false; this.key = stop.kind === 'treasure' ? stop.key : null; room.lift(this.key); this.tablets(stop, goes);
    this.fly((this.held && stop.kind === 'level' && this.signs?.view(this.index, this.camera.aspect, tan)) || this.viewOf(stop)); if (quick) this.at = { ...this.goal }; this.tell();
  }
  // What there is to read about a stop: the tablet of a treasure, or the sign of a level. Only when it is asked for (by), and from one to the next.
  tablets(stop, by) { const want = by && /level|treasure/.test(stop.kind); if (!want) { if (this.held) this.putDown(); } else if (!this.held || this.shows !== this.index) this.holdUp(); }
  taleOf(stop) { return stop.kind === 'treasure' ? this.trophy.room.treasures.get(stop.key) : { title: stop.name, lines: stop.lines || [] }; }
  // One is at another stop now, because of where the camera went, which goes on as it does. What was held up to read belongs to the last one.
  be(index) { if (index === this.index || !this.stops[index]) return; this.index = index; const stop = this.stops[index]; this.key = stop.kind === 'treasure' ? stop.key : null; this.tablets(stop, false); this.trophy.room.lift(this.key); this.tell(); this.stage.dirty = true; }
  // The first and the last of those that are beside a stop: every level, or every treasure. All of it, and the trophy room, are by themselves.
  row(index = this.index) { const { kind } = this.stops[index]; return kind === 'level' ? [0, this.home - 1] : kind === 'treasure' ? [this.home + 2, this.stops.length - 1] : [index, index]; }
  tell() { const stop = this.stops[this.index]; if (!stop) return; this.onMove({ ...stop, open: this.held, lines: this.held || stop.kind === 'level' ? this.taleOf(stop).lines : [] }); }
  // To the one beside it. From all of it, and from the trophy room, that is the first of what is there on that side.
  go(by) { if (!this.over) return; const [a, b] = this.row(); this.visit(a === b && !/level|treasure/.test(this.stops[a].kind) ? this.index + by : clamp(this.index + by, a, b)); }
  // Nearer: into the room, and then the words. Back: the other way.
  closer() { const { kind } = this.stops[this.index]; if (kind === 'whole') this.visit(this.home + 1); else if (kind === 'room') this.visit(this.index + 1); else this.read(); }
  back() { const { kind } = this.stops[this.index]; if (kind === 'level' && this.held) { this.putDown(); this.visit(this.index); return; } this.visit(kind === 'treasure' ? this.home + 1 : this.home); }

  // ---- by hand ----
  turn(dx, dy) { const g = this.goal; g.turn -= dx * 0.006; g.tilt = clamp(g.tilt + dy * 0.005, ...TILT); this.path = null; this.turned = true; this.pace = 14; if (this.stage.calm) this.at = { ...g }; this.stage.dirty = true; }
  // Along it, and then one may be somewhere else.
  slide(dx, dy) { this.path = null; this.strayed = true; this.shove(dx, dy); }
  shove(dx, dy) { const g = this.goal, k = (2 * tan * g.far) / this.stage.renderer.domElement.clientHeight, b = this.whole, c = Math.cos(g.turn), s = Math.sin(g.turn), fwd = (dy * k) / Math.max(0.35, Math.sin(g.tilt)), up = Math.sin(g.tilt) < 0.35 ? dy * k : 0, z = up ? 0 : fwd; g.x = clamp(g.x - dx * k * c - z * s, b.min.x, b.max.x); g.z = clamp(g.z + dx * k * s - z * c, b.min.z, b.max.z); g.y = clamp(g.y + up, 0, b.max.y); this.pace = 14; this.stage.dirty = true; }
  // Whether two fingers are on the way from one stop to the next, and so do not move it about as well.
  get onWay() { const now = performance.now(); return !!this.path?.goes(this.path.way, now) || now - this.landed < RUNS; }
  // Closer (under 1) or further off. Closer is towards what is under the pointer: a level or the trophy room, and from there a figure in it, and then only nearer to that. Further off is the way back.
  zoom(by, x = null, y = null, now = performance.now()) {
    if (by === 1 || !this.stops.length) return; const way = by > 1 ? 1 : -1, runs = now - this.wheeled < HOLD && now - this.landed < RUNS; this.wheeled = now; if (runs) return;
    const old = this.path; if (old && !old.goes(way, now)) { if (!old.open) this.goal = { ...old.from }; this.path = null; } this.path ||= this.route(way, x, y, now); this.pace = 9; this.stage.dirty = true;
    if (this.path) { const p = this.path; this.goal = p.by(by, now); this.be(p.stop); if (p.done) this.land(now); } else this.nearer(by, x, y);
    if (this.stage.calm) this.at = { ...this.goal };
  }
  // Only nearer to where one is, or further off from all of it.
  nearer(by, x, y) {
    const g = this.goal, was = g.far, most = Math.max(was, this.far().far * 1.4); g.far = clamp(was * by, NEAR, most); if (x === null || by > 1) return; this.strayed = true;
    const r = this.stage.renderer.domElement.getBoundingClientRect(), k = (1 - g.far / was) * 2 * tan * was, u = ((x - r.left) / r.width - 0.5) * this.camera.aspect * k, w = ((y - r.top) / r.height - 0.5) * k, px = r.height / (2 * tan * g.far); this.shove(-u * px, -w * px);
  }
  // The way from here to the next stop, or null if there is none. Whoever is close to something first comes back to where all of it is seen.
  route(way, x, y, now) {
    const { goal: g, stops, index, home } = this, { kind } = stops[index], to = (i, stiff) => { const v = this.viewOf(stops[i], way > 0 && this.turned ? g : null, stops[i].key && i === index ? this.asideGoal : 0); v.turn = near(g.turn, v.turn); return new Path(g, v, { index: i, was: index, stiff, brief: way > 0 && kind === 'treasure', now }); };
    if (way > 0) { if (kind === 'whole') return g.far < this.far().far * 0.95 ? to(home, false) : null; if (g.far < this.viewOf(stops[index]).far * 0.98) return to(index, false); const p = to(kind === 'treasure' ? home + 1 : home, true); return p.to.far > g.far * 1.05 ? p : kind === 'treasure' ? to(home, true) : null; }
    const it = x === null ? this.under(...this.middle) : this.under(x, y); let i = it && stops[it.index] ? it.index : kind === 'whole' ? home + 1 : index; if (stops[i].kind === 'treasure' && !/room|treasure/.test(kind)) i = home + 1; if (kind === 'treasure' && it?.bare) i = index; const p = to(i, false); return p.to.far < g.far * (i === index ? 0.95 : 0.8) ? p : null;
  }
  land(now) { const { index, way } = this.path; this.path = null; this.landed = now; if (way < 0) this.turned = false; else if (this.held && index === this.index && this.stops[index].kind === 'level') { this.putDown(); this.tell(); } this.be(index); }
  // Nobody turns it any more. still: the camera has got to where it was going.
  settle(still, now = performance.now()) {
    const p = this.path, how = p?.rest(now); if (how) { const to = how === 'on' ? p.to : p.from; if (this.goal.far !== to.far) { this.goal = { ...to }; this.pace = 5; if (this.stage.calm) this.at = { ...this.goal }; this.stage.dirty = true; } if (how === 'on') this.land(now); }
    if (p && !p.open && now - p.last > FORGET) this.path = null; if (this.strayed && still && !this.path) { this.strayed = false; this.be(this.here()); }
  }
  // The stop that is in the middle of the picture, and near enough: half way to it and closer, as when one zooms. One stays where one is as long as that is not far from it.
  here() {
    const { goal: g, stops, index, home } = this, { kind } = stops[index], all = this.far().far, by = kind !== 'whole' && this.boxOf(stops[index]).distanceToPoint(V.set(g.x, g.y, g.z)) < g.far * 0.1; if (by && kind !== 'room') return index;
    const it = this.under(...this.middle), far = (i) => this.viewOf(stops[i], null, 0).far, half = (i, out) => g.far < Math.sqrt(far(i) * out); let i = it && stops[it.index] ? it.index : index; if (stops[i].kind === 'treasure' && !half(i, far(home + 1))) i = home + 1; if (stops[i].kind === 'treasure') return i; return by ? index : i !== home && half(i, all) ? i : home;
  }
  // How far the picture is shifted, in dots, so that the tablet covers nothing, and up a little, for the buttons.
  get offset() { if (this.dots) return [0, this.dots[1] * SEEN.up]; const { clientWidth: W, clientHeight: H } = this.stage.renderer.domElement, a = this.aside, down = 0.035 * H; return this.wide ? [0.215 * W * a, down] : [0, down - 0.24 * H * a]; }
  // Where in the window is what the camera looks at.
  get middle() { const r = this.stage.renderer.domElement.getBoundingClientRect(), [x, y] = this.offset; return [r.left + r.width / 2 - x, r.top + r.height / 2 - y]; }
  // Which stop a point of the window belongs to. Whatever is seen there counts, and not what is hidden behind it: a treasure, the treasure room, or a level. The land between them, and all that stands
  // on it, belongs to whichever of those is nearest, so there is no clay that does nothing. In the treasure room it need not be quite on a treasure. Null: there is no clay there.
  under(x, y) {
    if (!this.over || this.onTablet(x, y)) return null; const caster = this.stage.rayAt(x, y), { ray } = caster, { room, cave } = this.trophy, on = cave?.at(ray), sign = this.signs?.hit(caster), stop = (f) => ({ index: this.stops.findIndex(f) });
    const far = on?.far ?? Infinity; if (sign && sign.far < far) return { index: sign.index, sign: sign.half }; const inside = room.before(ray, far), by = /room|treasure/.test(this.stops[this.index].kind), key = (inside && room.at(ray)) || (by && room.near(ray, (2 * tan * BESIDE) / this.stage.renderer.domElement.clientHeight, far)); if (key) return stop((s) => s.key === key); if (inside) return { index: this.home + 1, bare: true }; if (!on) return null;
    let { storey } = on; if (!storey || storey.raw) { storey = null; let far = this.room.distanceToPoint(on.at); for (const p of cave.pieces) if (p.storey && !p.storey.raw) { const d = p.box.distanceToPoint(on.at); if (d < far) { far = d; storey = p.storey; } } } return storey ? stop((s) => s.s === (storey.twin || storey)) : { index: this.home + 1 };
  }
  point(x, y) { if (!this.over) return null; const it = this.under(x, y), stop = it && this.stops[it.index]; this.trophy.room.lift(stop?.key || this.key); this.stage.dirty = true; return stop || null; }
  // A click goes to what is under it, wherever one is now, and also when one is there already but has looked away since. Beside the clay it goes one step back, and so it does by the bare clay of the room while a tablet is held up.
  pick(x, y) {
    if (this.onTablet(x, y)) { const n = this.leafAt(x, y); if (n !== null) { this.holdUp(n); this.tell(); } return; } const it = this.under(x, y), stop = it && this.stops[it.index];
    if (it?.sign) { if (this.held && this.shows === it.index) { const n = this.leaf + it.sign; if (n >= 0 && n < this.leaves.length) { this.holdUp(n); this.tell(); } return; } this.index = it.index; this.key = null; this.holdUp(); this.visit(it.index); return; } if (this.held && stop?.kind === 'level') this.putDown(true);
    if (!stop || (this.held && it.bare && this.stops[this.index].kind === 'treasure')) { if (this.held || this.index !== this.home) this.back(); return; }
    if (stop.kind === 'treasure') { this.index = it.index; this.key = stop.key; if (!this.held || this.shows !== this.index) this.holdUp(); } this.visit(it.index);
  }

  // The lens. From where all of it is seen, what is before and behind it goes soft, as it does when one looks at something small. Closer by it is the whole world, and sharp.
  get small() { return this.away ? 0 : clamp((this.at.far / this.far().far - 0.5) / 0.45, 0, 1); }
  glass() { if (this.stage.guest !== this) return; const k = this.dots ? 0 : this.small; this.stage.lens.set({ ...this.lens, band: this.lens.band + (MACRO.band - this.lens.band) * k, blur: MACRO.blur * k }); }

  // ---- the tablet ----
  // The clay of it.
  page() { this.paper ||= clay(PAPER, { scale: 3, prints: 0.7, detail: 0.7, shine: 0.25, boil: 0 }); this.paper.emissive.set(PAPER); this.paper.emissiveIntensity = this.day.page; return this.paper; }
  // With the keys: the next page of what this treasure says, and after the last back to the room.
  read() { if (this.held && this.leaf < this.leaves.length - 1) { this.leaf++; this.holdUp(this.leaf); this.tell(); } else if (this.held) this.back(); else { this.holdUp(); this.visit(this.index); } }
  holdUp(leaf = 0) {
    const t = this.taleOf(this.stops[this.index]); this.putDown(true); this.held = true; this.shows = this.index; this.leaf = leaf; this.leaves = leavesOf(t.lines); this.stage.dirty = true; if (this.stops[this.index].kind === 'level') { this.signs?.read(this.index, leaf); return; } this.asideGoal = 1;
    const g = (this.tablet = new THREE.Group()), rows = this.leaves[leaf], many = this.leaves.length, w = 3.2, h = 0.62 + Math.max(4, many > 1 ? ROWS : rows.length) * 0.19 + (many > 1 ? 0.3 : 0);
    g.add(slabOf(w, h, this.page())); g.userData = { w: w + 0.1, h: h + 0.1 };
    const put = (list, y, high, how) => { const p = plaque(list, w - 0.24, high, { size: 0.15, ...how }); p.receiveShadow = false; p.position.set(0, y, 0.004); p.renderOrder = 2; g.add(p); }; put(fold(t.title, 24), h / 2 - 0.26, 0.36, { size: 0.25, align: 'center', middle: true, bold: true }); if (rows.length) put(rows, h / 2 - 0.5 - (rows.length * 0.19) / 2, rows.length * 0.19 + 0.03, { size: 0.142, middle: true }); if (many > 1) { put([{ text: `${leaf + 1} of ${many}` }], -h / 2 + 0.17, 0.2, { size: 0.15, align: 'center', middle: true, ink: '#8a6a50' }); if (leaf) put([{ text: '<' }], -h / 2 + 0.17, 0.3, { size: 0.26, bold: true, middle: true }); if (leaf < many - 1) put([{ text: '>' }], -h / 2 + 0.17, 0.3, { size: 0.26, align: 'right', bold: true, middle: true }); }
    this.camera.add(g); this.stage.dirty = true;
  }
  putDown(now = false) { if (this.held && this.stops[this.shows]?.kind === 'level') this.signs?.leave(this.shows); if (this.tablet) { wipe(this.tablet); this.tablet.children[0].geometry.dispose(); this.tablet.removeFromParent(); this.tablet = null; } this.leaves = null; this.held = false; this.asideGoal = 0; if (now) return; this.stage.dirty = true; }
  // The page that a click there turns to: its right half leads on, and the left one back. Null: none.
  leafAt(x, y) { if (!this.onTablet(x, y)) return null; const [l, , w] = this.frame, n = this.leaf + (x - this.stage.renderer.domElement.getBoundingClientRect().left - l < w / 2 ? -1 : 1); return n >= 0 && n < this.leaves.length ? n : null; }
  // Where it is in the window: [left, top, wide, high] in dots.
  get frame() { const c = this.stage.renderer.domElement, W = c.clientWidth, H = c.clientHeight, { w, h } = this.tablet.userData, most = this.wide ? [W * 0.42, H * 0.76] : [W * 0.94, H * 0.44], k = Math.min(most[0] / w, most[1] / h, 190); return this.wide ? [W * 0.965 - w * k, (H * 0.9 - h * k) / 2, w * k, h * k] : [(W - w * k) / 2, H * 0.03, w * k, h * k]; }
  onTablet(x, y) { if (!this.tablet) return false; const r = this.stage.renderer.domElement.getBoundingClientRect(), [l, t, w, h] = this.frame; x -= r.left + l; y -= r.top + t; return x > 0 && y > 0 && x < w && y < h; }

  // ---- the picture of it, for whoever gets the link ----
  // On the left the hero, and what became of them (portrait.js), and on the right all of the sculpture: a canvas so many dots wide and high. Whoever is looking round notices nothing, as everything is
  // put back before the window is drawn again. Null: there is nothing to see yet.
  async photo(facts, [w, h] = [1200, 630]) {
    const { trophy, stage: st } = this, ready = () => this.on && this.over && trophy && this.trophy === trophy; if (!ready()) return null; const spec = trophy.won.hero, hero = spec && (await shelf.want(spec).catch(() => null))?.clone(); if (!ready()) return null;
    const { tablet, at, aside } = this, own = Math.round(w * SEEN.part), out = document.createElement('canvas'), x = out.getContext('2d'), who = portrait(facts, hero || null, own / h); out.width = w; out.height = h; if (tablet) tablet.visible = false; Object.assign(this, { over: false, tablet: null, aside: 0, dots: [w - own, h] });
    const { cave } = trophy; if (cave) cave.hurry = true;      // there is only this one picture
    try {
      x.drawImage(st.photo(w - own, h, () => { this.at = { ...this.far(SEEN.turn, SEEN.tilt, true) }; this.at.far *= SEEN.off; this.place(); }), own, 0); x.drawImage(st.photo(own, h, null, who), 0, 0); return out;
    } finally { if (cave) cave.hurry = false; who.done(); if (tablet) tablet.visible = true; Object.assign(this, { at, aside, tablet, dots: null }); st.resize(); this.over = true; st.host(0); }
  }

  // ---- for the stage ----
  // It says whether there is anything new to see.
  step(dt) {
    if (!this.trophy) return false; let moved = this.act?.(dt) || false; if (this.over && this.signs?.more()) moved = true; const k = 1 - Math.exp(-dt * this.pace), { at, goal } = this; let off = 0; for (const n of ['x', 'y', 'z', 'far', 'turn', 'tilt']) { const d = goal[n] - at[n], small = n === 'turn' || n === 'tilt' ? 0.0004 : 0.0006 * at.far; off = Math.max(off, Math.abs(d) / small); at[n] = Math.abs(d) < small ? goal[n] : at[n] + d * k; } if (off > 0) moved = true; if (this.over && this.stops.length) this.settle(!off);
    const da = this.asideGoal - this.aside; if (da) { this.aside = this.stage.calm || Math.abs(da) < 0.004 ? this.asideGoal : this.aside + da * (1 - Math.exp(-dt * 7)); moved = true; } if (this.over && this.trophy.room.move(dt, this.stage.calm)) moved = true; return moved;
  }
  pose(t) { return this.posed?.(t) || false; }
  resized(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.over && this.stops.length) this.visit(this.index, true); }
  place() {
    const { camera: c, at: v, set, light } = this, el = this.stage.renderer.domElement, [W, H] = this.dots || [el.clientWidth, el.clientHeight], a = this.aside; c.position.set(v.x + Math.sin(v.turn) * Math.cos(v.tilt) * v.far, v.y + Math.sin(v.tilt) * v.far, v.z + Math.cos(v.turn) * Math.cos(v.tilt) * v.far); c.lookAt(v.x, v.y, v.z); const g = this.class.g.position; this.class.face({ x: (c.position.x - g.x) / this.k, z: (c.position.z - g.z) / this.k }, false, 4);
    const [ox, oy] = this.offset; this.scene.fog.near = v.far + this.k * 7.2; this.scene.fog.far = v.far + this.k * 25; c.near = nearest(v.far); c.far = v.far + Math.max(150, this.k * 32); c.setViewOffset(W, H, ox, oy, W, H);
    // What comes in at the windows falls on all of the sculpture. The sharp shadows are those of the lamps, around what is looked at. At the kiln (away) there are no lamps.
    const r = this.away ? clamp(v.far * 0.45, 0.45, 6) : clamp(v.far * 0.26 + 1.5, 3, 42), all = this.away ? r : this.reach + 1, to = set.key.target.position, s = set.key.shadow.camera; Object.assign(s, { left: -all, right: all, top: all, bottom: -all, near: 1, far: 260 }); s.updateProjectionMatrix(); set.key.shadow.normalBias = this.away ? 0.006 * r : 0.035; if (this.away) to.set(v.x, v.y, v.z); else this.whole.getCenter(to);
    set.key.position.copy(this.beam).multiplyScalar(110).add(to); set.key.target.updateMatrixWorld(); set.key.intensity = this.power.key * light; this.trio.look(v, r, this.away);
    this.glass();
    if (this.tablet) { const [l, t, w] = this.frame, F = heldAt(v.far), k = (2 * tan * F) / H, g = this.tablet, { w: tw, h: th } = g.userData, size = (w / tw) * k, rise = this.stage.calm ? 0 : (1 - a) * 0.5 * F; g.scale.setScalar(size); g.position.set((l + w / 2 + ox - W / 2) * k, -(t + (th * w) / tw / 2 + oy - H / 2) * k - rise * (this.wide ? 1 : -1), -F); g.rotation.set(-0.05, this.wide ? -0.1 : 0, 0); }
    this.trophy.look(this.ahead?.() || c, el.height);
  }
}
