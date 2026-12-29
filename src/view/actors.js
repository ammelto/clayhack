// Creatures, and the acting out of cues from the director. The game never waits for this: calling play() again
// hurries whatever is still going on to its end, and everyone carries on from where they visibly are.
import * as THREE from 'three';
import { hop, squash } from 'claymation/kit';
import { HERO } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { arm, thin } from './hands.js';
import { DELTA } from '../ui/controls/schemes.js';

const LAST = { move: 0.25, attack: 0.42, die: 0.55, beat: 0.09, enter: 0.25 };      // seconds each kind of cue takes
const GAP = { move: 0.17, attack: 0.34, die: 0.3, beat: 0.09, enter: 0.08 };        // and how long until the next step
const SIZE = [0.72, 0.85, 1, 1.18, 1.35, 1.5, 1.5, 1.7];
const turnTo = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
let ball;

class Actor {
  constructor(who, scene) {
    this.who = who; this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); scene.add(this.group);
    this.from = new THREE.Vector2(who.x, who.y); this.to = this.from.clone(); this.seen = this.from.clone(); this.facing = this.yaw = who.hero ? 0.35 : 0.2; this.acts = []; this.phase = Math.random() * 9;
    this.dress(who);
  }
  dress(who, gear = this.gear) {
    this.gear = gear; this.who = who; const has = (f) => !!gear?.flags.includes(f), ghostly = who.detected || has('invisible'), spec = { kind: 'creature', name: who.name, letter: who.letter, color: who.color };
    this.aloft = has('floating') || has('flying'); const key = `${who.name}:${who.color}:${who.steed?.name || ''}:${who.pet}:${ghostly}`;
    if (key === this.wearing) { this.hold(); return; } this.wearing = key; this.me = this.mount = null;
    const wear = (m) => {
      if (this.wearing !== key) return; this.body.clear(); const o = this.me = m.clone(), size = SIZE[who.size] ?? 1; o.scale.multiplyScalar(size);
      if (ghostly) thin(o, 0.4); this.body.add(o); this.flat = !!m.userData.facesCamera; this.held = null; this.hold(); this.ride(); this.act('enter');
      if (who.pet) { const put = (h) => { if (this.me !== o) return; const t = h.clone(); t.position.y = new THREE.Box3().setFromObject(m).max.y * size + 0.17; this.body.add(t); }, h = shelf.get({ kind: 'effect', name: 'heart', color: 13 }, put); if (h) put(h); }
    };
    if (who.steed) { const get = (m) => { if (this.wearing !== key) return; this.mount = m; this.ride(); }, m = shelf.get({ kind: 'creature', name: who.steed.name, letter: who.steed.letter, color: who.steed.color }, get); if (m) this.mount = m; }
    const m = shelf.get(spec, wear); if (m) wear(m); else { ball ||= shelf.get({ kind: 'object', name: 'clay', cls: 'rock', color: 7 }); if (ball) this.body.add(ball.clone()); }
  }
  // Sit on the steed: a little below its highest point, which is its head.
  ride() { if (!this.mount || !this.me) return; const s = this.mount.clone(), size = SIZE[this.who.steed.size] ?? 1; s.scale.multiplyScalar(size); this.me.position.y = new THREE.Box3().setFromObject(this.mount).max.y * size * 0.52; this.me.position.z = -0.06; this.me.scale.multiplyScalar(0.85); this.body.add(s); this.mount = null; }
  // The hero carries what the hero really carries.
  hold() { if (!this.gear || !this.me) return; const { weapon, shield } = this.gear.worn, now = JSON.stringify([weapon, shield]); if (now === this.held) return; this.held = now; arm(this.me, (slot) => this.gear.worn[slot], true); }
  act(kind, data = {}) { this.acts.push({ kind, t: 0, start: null, ...data }); }
  face(dx, dy) { if (dx || dy) this.facing = Math.atan2(dx, dy); }
}

export class Actors {
  constructor(stage, terrain) {
    this.stage = stage; this.terrain = terrain; this.all = new Map(); this.leaving = new Set(); this.queue = []; this.wait = 0; this.now = 0;
    stage.onPose.push((t) => this.pose(t)); this.onStep = null;
    this.marker = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a })); this.marker.visible = false; stage.scene.add(this.marker);
    stage.onView.push((first) => { if (!first && !this.aiming) this.marker.visible = false; this.marker.scale.set(...(first ? [0.8, 0.35, 0.8] : [1, 1, 1])); this.marker.material.opacity = first ? 0.5 : 1; this.marker.material.transparent = first; });
    this.gear = null; this.onCue = () => {};      // told about everything but the map as its moment comes, for sounds and announcements
  }
  get busy() { return this.queue.length > 0; }

  play(steps) { while (this.queue.length) this.step(this.queue.shift(), true); this.queue.push(...steps); this.wait = this.now; this.advance(); }
  finish() { while (this.queue.length) this.step(this.queue.shift(), true); }

  advance() {
    while (this.queue.length && this.now >= this.wait - 1e-6) {
      if (this.unmade(this.queue)) return;
      const step = this.queue.shift(), dur = this.step(step, false);
      this.wait = Math.max(this.wait, this.now - 1 / 12) + dur;      // counted from when it was due, so poses do not add up to delays
    }
  }

  // A beam or an arrow is gone in a moment, so give the sculptor half a second to have it ready.
  unmade(q) {
    if (!q[0].some((c) => c.do === 'cell' && (c.fly || c.cell.thing?.kind === 'effect') && !this.terrain.ready(c.cell))) { this.since = null; return false; }
    this.since ??= this.now; return this.now - this.since < 0.5;
  }

  // Start one step. Returns how long to hold before the next.
  step(cues, hurry) {
    let hold = 0; const need = (k) => { hold = Math.max(hold, GAP[k]); };
    for (const c of cues) {
      if (c.do !== 'cell') this.onCue(c, hurry);
      const a = this.all.get(c.key);
      switch (c.do) {
        case 'reset': for (const x of this.all.values()) this.stage.scene.remove(x.group); this.all.clear(); this.terrain.reset(); this.fresh = true; break;
        case 'cell': this.terrain.set(c.cell, hurry ? null : c.fly); break;
        case 'level': this.terrain.enter(this.terrain.style, c.name); break;
        case 'gear': this.gear = c.gear || c; this.all.get(HERO)?.dress(this.all.get(HERO).who, this.gear); this.stage.mood(this.gear.flags); break;
        case 'enter': { let n = this.all.get(c.who.key); if (n) { n.dress(c.who); this.put(n, c.who.x, c.who.y); } else { n = new Actor(c.who, this.stage.scene); this.all.set(c.who.key, n); } if (c.who.key === HERO) { n.dress(c.who, this.gear); this.follow(n, this.fresh); } break; }
        case 'change': a ? a.dress(c.who) : null; if (this.all.get(c.who.key)) this.all.get(c.who.key).dress(c.who); break;
        case 'move': {
          const m = this.all.get(c.key) || new Actor({ ...c.who, x: c.from.x, y: c.from.y }, this.stage.scene); this.all.set(c.key, m); m.dress(c.who);
          m.face(c.to.x - c.from.x, c.to.y - c.from.y);
          if (c.far) this.put(m, c.to.x, c.to.y); else { // Carry on from where it is seen, unless it has fallen behind: then from the last square, not through walls.
            if (m.seen.distanceTo(m.to) < 0.7) m.from.copy(m.seen); else m.from.copy(m.to); m.to.set(c.to.x, c.to.y); m.acts = m.acts.filter((x) => x.kind !== 'move'); m.act('move'); need('move'); }
          if (c.key === HERO) this.follow(m, c.far && m.from.distanceTo(m.to) > 14); break;
        }
        case 'attack': {
          const t = this.all.get(c.target); if (a && t) a.face(t.to.x - a.to.x, t.to.y - a.to.y);
          if (!hurry && c.key === HERO) this.stage.lunge = 0.22;
          if (!hurry) { a?.act('attack', { dx: t ? t.to.x - a.to.x : Math.sin(a.facing), dy: t ? t.to.y - a.to.y : Math.cos(a.facing) }); t?.act(c.hit ? 'flinch' : 'dodge', { delay: 0.12, dx: a ? t.to.x - a.to.x : 0, dy: a ? t.to.y - a.to.y : 1 }); need('attack'); }
          break;
        }
        case 'hurt': if (!hurry && a) a.act('flinch', { dx: 0, dy: 0 }); break;
        case 'die': if (a) { this.all.delete(c.key); if (hurry) this.stage.scene.remove(a.group); else { a.act('die'); this.leaving.add(a); need('die'); } } break;
        case 'exit': if (a) { this.all.delete(c.key); this.stage.scene.remove(a.group); } break;
        case 'beat': need('beat'); break;
        default:
      }
    }
    if (cues.some((c) => c.do === 'cell')) this.fresh = false;
    this.stage.dirty = true; return hold;
  }
  put(a, x, y) { a.from.set(x, y); a.to.set(x, y); a.seen.set(x, y); a.acts = a.acts.filter((k) => k.kind !== 'move'); }
  follow(a, jump) { this.stage.look(a.to.x, a.to.y, jump); }
  // The ring that shows where the hero is aiming. The camera goes along, and comes back when it is over.
  mark(at) { this.aiming = !!at; const was = this.marker.visible, me = this.all.get(HERO); this.marker.visible = !!at; if (at) { this.marker.position.set(at.x, 0.12, at.y); this.stage.look(at.x, at.y); } else if (was && me) this.follow(me); this.stage.dirty = true; }

  // From inside, the ring lies on the square straight ahead: where a step, a kick or a throw would go.
  // A gamepad's stick may point elsewhere, and then the ring shows from above too.
  point(step) { this.pointed = step; if (step === null && !this.stage.first && !this.aiming) this.marker.visible = false; this.stage.dirty = true; }
  ahead(a) { const [dx, dy] = DELTA[((this.pointed ?? 0) + (this.stage.facing ?? 0)) % 8], x = a.to.x + dx, y = a.to.y + dy; this.marker.visible = !this.aiming; this.marker.position.set(x, 0.05 + this.terrain.height(x, y), y); }

  // Twelve times a second, put everyone in their next pose.
  pose(now) {
    this.now = now; this.advance();
    for (const a of [...this.all.values(), ...this.leaving]) {
      const swims = a.who.letter === ';', on = (at) => (a.aloft ? 0 : this.terrain.height(at.x, at.y, swims)); let base = on(a.to), x = a.to.x, z = a.to.y, y = 0, s = 1, scale = 1, lean = 0, roll = 0;
      a.acts = a.acts.filter((k) => {
        k.start ??= now - 1 / 24 + (k.delay || 0); const t = now - k.start; if (t < 0) { return true; }
        if (k.kind === 'move') { const p = Math.min(1, t / LAST.move); x = a.from.x + (a.to.x - a.from.x) * p; z = a.from.y + (a.to.y - a.from.y) * p; base = on(a.from) * (1 - p) + base * p; if (p < 1) { const h = 4 * p * (1 - p); y = 0.2 * h; s = 0.94 + 0.16 * h; } else s = 0.9; return t < LAST.move + 0.06; }
        if (k.kind === 'attack') { const p = Math.min(1, t / LAST.attack), reach = p < 0.25 ? -0.14 * (p / 0.25) : p < 0.55 ? 0.5 * ((p - 0.25) / 0.3) : 0.5 * (1 - (p - 0.55) / 0.45), l = Math.hypot(k.dx, k.dy) || 1; x += k.dx / l * reach; z += k.dy / l * reach; y = p > 0.25 && p < 0.8 ? 0.12 : 0; s = p < 0.25 ? 0.86 : 1.06; lean = p > 0.2 && p < 0.7 ? 0.35 : 0; return p < 1; }
        if (k.kind === 'flinch') { const p = Math.min(1, t / 0.34), w = Math.sin(p * Math.PI), l = Math.hypot(k.dx, k.dy) || 1; x += k.dx / l * 0.2 * w; z += k.dy / l * 0.2 * w; s = 1 - 0.32 * w; roll = 0.22 * w * (a.phase > 4 ? 1 : -1); return p < 1; }
        if (k.kind === 'dodge') { const p = Math.min(1, t / 0.32), w = Math.sin(p * Math.PI), l = Math.hypot(k.dx, k.dy) || 1; x += -k.dy / l * 0.16 * w; z += k.dx / l * 0.16 * w; roll = 0.2 * w; return p < 1; }
        if (k.kind === 'die') { const p = Math.min(1, t / LAST.die); s = p < 0.25 ? 1.15 : Math.max(0.12, 1.1 - p); scale = p < 0.7 ? 1 : Math.max(0.01, 1 - (p - 0.7) / 0.3); if (p >= 1) { a.gone = true; return false; } return true; }
        if (k.kind === 'enter') { const p = Math.min(1, t / LAST.enter); scale = 0.55 + 0.45 * p; s = 1 + 0.25 * Math.sin(p * Math.PI); return p < 1; }
        return false;
      });
      if (a.gone) { this.stage.scene.remove(a.group); this.leaving.delete(a); continue; }
      a.seen.set(x, z); if (a.aloft) y += 0.32 + 0.05 * Math.sin(now * 2.4);
      const idle = !a.acts.length ? 1 + 0.025 * Math.sin(now * 3.1 + a.phase) : 1;
      const first = this.stage.first, hero = a.who.key === HERO; a.group.visible = !(first && hero);
      a.yaw = turnTo(a.yaw, !a.flat ? a.facing : first ? Math.atan2(this.stage.at.x - x, this.stage.at.z - z) : Math.sin(a.facing) * 0.4, 0.55);
      a.group.position.set(x, y + base, z); a.group.rotation.y = a.yaw; a.body.rotation.set(lean, 0, roll); squash(a.body, s * idle); a.body.scale.multiplyScalar(scale);
      if (hero) { this.stage.torch.position.set(x, first ? 1.5 : 2.1, first ? z : z + 0.9); this.stage.floorGoal = on(a.to) + (a.aloft ? 0.32 : 0); if (first || this.pointed != null) this.ahead(a); }
    }
  }
}
