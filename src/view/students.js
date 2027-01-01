// Two students who work on the slab, while somebody looks at the map. In the dungeon the world comes up by itself (crew.js), for that is imagination. The map is the real slab, on a real table, and there it is still being planned: so
// nothing new comes up while it is open. The two of them sit across from each other, and work on small things, show each other something, or think about it.
//   - They are never seen themselves, nor are their hands. They sit just past the left and the right edge of the picture, so what there is of them is the shadow of whoever leans in over the slab, as on the title (shadows.js), and the tools on the table are not always where they were (table.js).
//   - They were there before, and still are when one looks away: they are busy from the first moment there is anything to be seen of the map to the last, and never come or go.
//   - So where they sit must never be in the picture, or it would be the shadow of nobody. Whichever way the map is turned they are at its sides, and further off than all of it, there is no table any more (cross.js).
//   - Their shadows are from the side, so that one sees what they are doing. They are soft, let some of the light through, and leave the middle of the slab alone.
//   - One of them works at a time as a rule, while the other one watches or thinks, and between those not a thing moves. With less motion none does at all. Whoever opens the map again finds them busy with something else.
//   - Before there is a class, one person works there, and nobody sits across from them.
//   - How they think is how real people did it (scripts/shadow-motion.mjs). How they work is made up here.
import * as THREE from 'three';
import MOTION from '../data/shadow-motion.json';
import { CLASS as ROOM, venueHere } from '../game/venue.js';
import { CLASS, body } from './arrivals.js';
import { Shadow } from './shadows.js';
import { REAL } from './size.js';
import { SIZE } from './tablet.js';

// They are people, and it is a miniature (size.js): a hand of theirs is a third as wide as the slab. HIGH: how far over the slab the bodies are that throw the shadows. TALL: how high somebody of the usual height is, who is USUAL in the sizes of the workshop. ASIDE: how far past the edge of the picture they sit, and FLOOR how far in front of the middle of the slab their feet are. SOFT: how much softer a shadow gets for each step from what throws it
const FPS = 12, USUAL = 9.75, TALL = USUAL * REAL, HIGH = 0.25 * TALL, ASIDE = 8.5, FLOOR = 0.606 * TALL, SOFT = 0.017, THIN = 0.1, SUN = new THREE.Vector3(), { max, min, sin, round, floor, PI } = Math, cl = (v) => max(0, min(1, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k;
// The two: [who of the class, on which side of the slab, what they work with]. The other one has only their fingers.
export const PAIR = [[2, -1, 'tool'], [3, 1, null]];

// How somebody holds themselves is one row of numbers, in heights of a body, from where they sit and from the floor, with x towards the slab: [hip x, y, lean, bend, nod, left ankle x, y, toes, right ankle x, y, toes, left hand x, y, right hand x, y, how the tool is turned].
const HIP = [0, 0.26], FEET = [[0.26, 0.04, 0], [0.25, 0.04, 0]], EDGE = [0.36, 0.495], DOWN = -2.45, UPWARDS = -0.35;      // EDGE: where a hand rests that does nothing. DOWN, UPWARDS: how the tool is turned to carve, and by the chin
const rowOf = (f, tool) => [...f.hip, f.lean, f.bend, f.nod, ...f.feet.flat(), ...f.to.flat(), tool];
const sat = ([lean, bend, nod], left, right, tool = DOWN) => [...HIP, lean, bend, nod, ...FEET.flat(), ...left, ...right, tool];
// What was recorded is measured from somebody with their chin in their right hand (CHIN: lean, bend, nod, and the hands from the head). LOW: how much of how far the head was bent is taken over, as a head that hangs too low looks sad. They look down at the slab besides.
const CHIN = [-0.32, 1.08, 0.3, 0.08, -0.06, 0.09, -0.21], LOW = 0.55;
const recorded = (r) => rowOf(body({ hip: HIP, lean: CHIN[0] + r[0], bend: CHIN[1] + r[1], nod: CHIN[2] + LOW * r[2], feet: FEET }, ({ head: [x, y] }) => [[x + CHIN[5] + r[5], y + CHIN[6] + r[6]], [x + CHIN[3] + r[3], y + CHIN[4] + r[4]]]), UPWARDS);
const played = (name) => { const rows = MOTION.think[name].map(recorded); return (u) => rows[max(0, min(rows.length - 1, round(u * FPS)))]; };
const bump = (u, from, long, go = 0.4) => ease(cl(min((u - from) / go, (from + long - u) / go)));      // there, and back again

// What they do, u seconds after they began with it. In all of it they keep still for most of the time.
const STROKES = [[0.9, 4], [6.6, 2]];      // carving: when they begin to, and how often they pull the tool towards them
export const DOES = {
  chin: () => recorded(Array(7).fill(0)), both: played('both'), muse: played('muse'), fold: (u) => (u < FOLD ? folds(u) : gazes(u - FOLD)),
  // Up from the work to look at it, with a nod or two for what the other one shows them.
  look: (u) => { const n = bump(u, 2.6, 0.9, 0.35) + 0.8 * bump(u, 3.6, 0.8, 0.35); return sat([-0.12, 0.62, 0.42 + 0.2 * n], EDGE, [0.35, 0.485]); },
  carve: (u) => {
    let k = 0, up = 0; for (const [from, many] of STROKES) { const at = u - from; if (at > 0 && at < many) { const c = at % 1; k = c < 0.62 ? ease(c / 0.62) : 1 - ease((c - 0.62) / 0.38); up = c < 0.62 ? 0 : sin((PI * (c - 0.62)) / 0.38); } }
    return sat([0.1 - 0.035 * k, 0.66, 0.72], EDGE, [0.475 - 0.1 * k, 0.56 - 0.035 * k + 0.022 * up], DOWN + 0.25 * k);
  },
  // Fingers that go to and fro over a seam.
  smooth: (u) => { const on = max(bump(u, 0.9, 3.6), bump(u, 6.2, 2)), k = on * sin(2 * PI * 0.9 * (u - 0.9)); return sat([0.1 + 0.012 * k, 0.68, 0.74], EDGE, [0.44 + 0.032 * k, 0.55 + 0.01 * k]); },
  // A hand held out over the slab, and moved along to where something could go.
  point: (u) => { const k = bump(u, 1, 5.4, 0.5), on = bump(u, 2.6, 2.2, 0.5); return sat([0.08 + 0.07 * k, 0.6, 0.6 - 0.1 * k], EDGE, [mix(0.4, 0.485 + 0.035 * on, k), mix(0.5, 0.6 - 0.035 * on, k)], mix(DOWN, -1.75, k)); },
};
const folds = played('fold'), gazes = played('gaze'), FOLD = (MOTION.think.fold.length - 1) / FPS;
// What the two of them do at the same time: [seconds, the first one, the second one]. It goes round.
export const SCENES = [[12.5, 'carve', 'look'], [11, 'look', 'point'], [12.5, 'chin', 'smooth'], [11, 'point', 'both'], [12.5, 'carve', 'fold'], [11, 'both', 'look'], [12.5, 'muse', 'smooth']];
export const ROUND = SCENES.reduce((n, [long]) => n + long, 0);
const JOIN = 0.7, INTO = 2;      // JOIN: how long it takes until nothing is left of what they did before. INTO: how far they are into it already, when somebody opens the map
// How the i-th of them holds themselves t seconds after somebody opened the map. visit: how many times that was before. What a row is off by, where one thing ends and another begins, is gone little by little. It is only ever another row twelve times a second.
export function student(i, t, visit = 0) {
  let u = (floor(max(0, t) * FPS + 1e-6) / FPS + INTO) % ROUND, n = 0; const at = (k) => SCENES[(k + 2 * visit + SCENES.length) % SCENES.length]; while (u >= at(n)[0]) u -= at(n++)[0];
  const now = DOES[at(n)[i + 1]](u); if (u >= JOIN) return now; const a = DOES[at(n - 1)[i + 1]](at(n - 1)[0]), b = DOES[at(n)[i + 1]](0), left = 1 - ease(u / JOIN); return now.map((v, c) => v + (a[c] - b[c]) * left);
}
// The body for such a row (arrivals.js), and what it holds.
export function held(r) { const f = body({ hip: r.slice(0, 2), lean: r[2], bend: r[3], nod: r[4], feet: [r.slice(5, 8), r.slice(8, 11)] }, () => [r.slice(11, 13), r.slice(13, 15)]); return { ...f, held: f.arms[1].hand, turn: r[15] }; }
// How far the two sit from the middle of the slab: past the edges of the picture with all of the slab in it, and of the one there is now, if that shows more on their side. [left, right] of either.
export const seats = (all, now) => [0, 1].map((k) => max(all[k], now[k]) + ASIDE);

// What throws the shadow is not in the picture, but the lamp knows of it. There are holes in it, one beside the other, so that some of the light goes through.
const HOLES = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); HOLES.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (mod(gl_FragCoord.x, 2.0) < 1.0 && mod(gl_FragCoord.y, 2.0) < 1.0) discard;'); };

let visits = 0;
export class Students {
  // view: the tower (tower.js), whose slab on the table it is.
  constructor(view) { this.view = view; this.two = null; this.reset(); }
  reset() { this.two?.forEach((s) => s.clear()); this.g?.removeFromParent(); this.two = this.g = null; this.t = 0; this.last = ''; }
  // They are there as long as there is anything to be seen of the table.
  get there() { return !!this.two && this.on; } get on() { const v = this.view; return !v.past && (v.over || v.way > 0); }
  // How soft the shadows are, for as long as the map is drawn. All clay has that in common (title.js).
  get soft() { return this.there ? SOFT : 0; }
  // They lie flat over the slab, seen from the side: x is along the picture, and y is away from us. Their legs are below the table, where they throw no shadow on it.
  make() {
    this.g = new THREE.Group(); this.view.scene.add(this.g); const flat = new THREE.Group(); flat.rotation.x = -PI / 2; this.g.add(flat);
    this.two = PAIR.slice(0, venueHere() < ROOM ? 1 : 2).map(([who, side, has]) => { const s = new Shadow(who, has, HOLES), size = (TALL * CLASS[who].tall) / USUAL; s.g.visible = true; s.g.scale.set(size, size, size * THIN); s.g.position.y = -FLOOR; s.g.rotation.y = side < 0 ? 0 : PI; for (const m of [...s.limbs.thigh, ...s.limbs.shin, ...s.limbs.foot, s.body.children[1]]) m.visible = false; flat.add(s.g); return s; });
  }
  // dt: how long since the last time. calm: with less motion. Says whether there is something else to see.
  tick(dt, calm) {
    if (!this.on) return false; if (!this.two) { this.make(); this.visit = visits++; this.t = 0; } else if (!calm) this.t += dt;
    const rows = this.two.map((_, i) => student(i, this.t, this.visit)), key = `${rows}`; if (key === this.last) return false; this.last = key; this.two.forEach((s, i) => s.pose(held(rows[i]), 0)); return true;
  }
  // Where they are, for the picture there is now. The light has been put where it belongs before.
  place() {
    if (!this.g) return; this.g.visible = this.on; if (!this.on) return; const v = this.view, { x, y, z } = v.work, { key } = v.set, sun = SUN.copy(key.position).sub(key.target.position), k = HIGH / sun.y; this.g.position.set(x + sun.x * k, y + SIZE.y1 + HIGH, z + sun.z * k); this.g.rotation.y = v.seen().yaw;
    seats(...v.sides()).forEach((far, i) => { if (this.two[i]) this.two[i].g.position.x = PAIR[i][1] * far; });
  }
}
