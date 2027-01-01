// A game begins: the tweezers lift the hero off their foot and out of their cell in the box (title.js), and set them down on the first level. See agents 42.04.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { HERO } from '../protocol.js';
import { Tweezers, spec } from './carry.js';
import { grasp, hang } from './ending.js';
import { K } from './desk.js';
import { MINI } from './size.js';

// Seconds. COME: until the tweezers are there. NIP: until they hold. UP: until the hero is out of the picture. DOWN: until they stand on the floor of the level. LET: until they are let go of. GO: until the tweezers are gone.
export const COME = 0.6, NIP = 0.12, UP = 1, DOWN = 1, LET = 0.14, GO = 0.6, WIDER = 0.6, DARK = 0.3;
const HIGH = 9, PATIENCE = 1500;      // HIGH: from how high up they come, in squares. PATIENCE: how long what is needed for it may take to be sculpted, in milliseconds
const cl = (v) => Math.max(0, Math.min(1, v)), part = (t, from, long) => cl((t - from) / long), ease = (k) => k * k * (3 - 2 * k), P = new THREE.Vector3();
// How far up the hero is, how far off the tweezers are, and how tight they hold, so long after they were sent for, and after the hero is over their square.
export const lifting = (t) => ({ up: part(t, COME + NIP, UP) ** 2, off: 1 - ease(part(t, 0, COME)), nip: part(t, COME, NIP), dark: part(t, COME + NIP + UP - DARK, DARK), over: t >= COME + NIP + UP });
export const lowering = (t) => ({ up: (1 - part(t, 0, DOWN)) ** 2, off: ease(part(t, DOWN + LET, GO)), nip: 1 - part(t, DOWN, LET), dark: 1 - part(t, 0, DARK), over: t >= DOWN + LET + GO });

export class Setting {
  constructor(stage, title, actors) { Object.assign(this, { stage, title, actors, on: false, job: null }); stage.onPose.push((t) => this.job && this.pose(t)); }
  warm() { shelf.get(spec('tool-tweezer')); }
  // Takes hero n out of the box. Returns false if there is nobody to take. up: called once they are out of the picture, and the title may go.
  lift(n, { sound = () => {}, up }) {
    this.stop(); const h = this.title.heroes[n], { stage: s } = this; if (!this.title.on || this.title.veiled || !h?.o || s.calm || document.hidden || !shelf.get(spec('tool-tweezer'))) return false;
    const { o } = h, was = { at: o.position.clone(), turn: o.rotation.clone(), size: o.scale.clone() }; this.on = true; this.hurry = false; this.sound = sound; this.up = up; if (this.title.seat !== n) this.title.go(n);
    this.hold(o, this.title.root, K, 0, () => { o.position.copy(was.at); o.rotation.copy(was.turn); o.scale.copy(was.size); }); Object.assign(this.job, { form: lifting, high: 5 * h.size, squelch: COME, swoosh: COME + NIP, waits: () => !!this.title.trip, done: () => { this.dim(0); const f = this.up; this.up = null; f?.(); } }); return true;
  }
  // Sets the hero down where they stand on the level. done: called once the tweezers are gone, or at once if there is nobody to set down.
  async put(done) {
    const { stage: s, actors: A } = this; if (!this.on) { done(); return; } const run = (this.run = {}); this.done = done; s.awake = true; A.finish(); A.hidden = new Set([HERO]); const since = performance.now(), a = A.all.get(HERO);
    while (this.run === run && !this.hurry && a && (!a.me || shelf.busy()) && performance.now() - since < PATIENCE) await new Promise((ok) => setTimeout(ok, 16));      // what is round them may still be on the sculptor's bench
    if (this.run !== run) return; if (this.hurry || !a?.me || a.who.steed) { this.end(); return; }
    A.finish(); a.formed(); a.settle();      // while they are still being kneaded, their clay is only on loan (grip.js), and a copy of it falls apart
    const g = new THREE.Group(), body = a.body.clone(); g.add(body); body.rotation.copy(a.group.rotation); body.scale.copy(a.group.scale); body.position.copy(a.group.position); body.traverse((o) => { o.visible = true; }); s.scene.add(g); this.hold(body, g, MINI, s.angle || 0, () => g.removeFromParent()); Object.assign(this.job, { form: lowering, high: HIGH, step: DOWN, done: () => this.end() });
  }
  hold(o, into, size, turn, back) {
    const grip = new Tweezers(into, size); grip.g.rotation.y += turn; const held = grasp(o, grip.g.rotation.y), by = o.worldToLocal(held.at.clone()), at = into.worldToLocal(held.at.clone());
    this.job = { o, grip, by, at, wide: held.wide, size: o.scale.clone(), turn: o.rotation.clone(), born: null, heard: new Set(), clear: () => { grip.clear(); back(); } };
  }
  pose(now) {
    const j = this.job, s = this.stage; if (this.hurry) { this.clear(); j.done(); return; } if (j.waits?.()) return; j.born ??= now; const t = now - j.born, { up, off, nip, dark, over } = j.form(t), y = j.at.y + up * j.high, { o } = j;
    // Soft clay gives where it is held, and hangs a little askew while it is carried.
    o.scale.copy(j.size).multiply(P.set(1 - 0.06 * nip, 1 + 0.06 * nip, 1 - 0.06 * nip)); o.rotation.copy(j.turn); o.rotation.z += 0.08 * Math.sin(t * 9) * Math.min(1, up * 8) * nip; hang(o, j.by, j.at.x, y, j.at.z);
    j.grip.hold(j.at.x, y, j.at.z, j.wide * (1 - 0.06 * nip) * (1 + WIDER * (1 - nip)), off); this.dim(1 - dark); this.hear(j, 'squelch', 60, t, j.squelch); this.hear(j, 'swoosh', 60, t, j.swoosh); this.hear(j, 'clay_step', 70, t, j.step); s.dirty = true;
    if (over) { this.clear(); j.done(); }
  }
  hear(j, name, loud, t, at) { if (at !== undefined && t >= at && !j.heard.has(name)) { j.heard.add(name); this.sound(name, loud); } }
  dim(k) { this.stage.renderer.toneMappingExposure = k; this.stage.dirty = true; }
  clear() { const j = this.job; this.job = null; j?.clear(); }
  // Straight to the end of it. What has not begun yet does not begin.
  skip() { if (this.on) { this.hurry = true; this.stage.stale = this.stage.dirty = true; } }
  end() { const f = this.done; this.stop(); f?.(); }
  stop() { const was = this.on; this.clear(); this.run = this.done = this.up = null; this.on = this.hurry = false; if (!was) return; this.actors.hidden = null; this.stage.awake = false; this.stage.stale = true; this.dim(1); }
}
