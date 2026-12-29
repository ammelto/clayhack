// Everything that is thrown, shot or kicked, from the hand that lets go of it to where it ends: a stone thuds into the clay, dents it and rolls to where it
// lies; a bottle bursts, and its bits sink into the floor. How they move is in flight.js, and what happens is in the cue (game/throws.js).
//
// As with the creatures, the game waits for none of it. What NetHack says lies there is only put down once it has come to rest (`late`), and if something
// else is to be drawn there before that, or the hero leaves, it is there at once.
import * as THREE from 'three';
import { COLS, HERO } from '../protocol.js';
import { clayColor } from '../models/palette.js';
import { heal, worn } from '../models/bodies/dented.js';
import * as shelf from '../models/shelf.js';
import { aim } from './aim.js';
import { DROPS, FPS, SHORT, airtime, bitAt, burst, crown, drop, height, lofty, markOf, ruinOf, settle, settles, slope, spinOf, turns } from './flight.js';
import { pitOf } from './memory.js';
import { HIT } from './moves.js';
import { tint } from './tint.js';

export const THROW = 0.5;      // seconds of the body that throws. It lets go at HIT of that
const WIND = THROW * HIT, AGAIN = 0.1, YAW = 0.8, ROLL = 2.2, MOST = 12;      // YAW: how far blades and shafts are turned as they are sculpted (models/objects)
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler();
const STYLE = { dent: 'punch', stab: 'thrust', cut: 'slash' }, PIECES = { kind: 'effect', name: 'shards', color: 7 }, SPLAT = { kind: 'effect', name: 'splat', color: 7 };
const specOf = ({ kind, name, cls, letter, color }) => (kind === 'object' ? { kind, name, cls, color } : { kind, name, letter, color }), sq = (p) => `${p.x},${p.y}`, show = (o, yes) => { o.visible = yes; };
// What the player's own colour, or NetHack's, makes of it.
const paint = (thing, index = thing.color) => (index === thing.color && thing.tint != null ? thing.tint : clayColor(index ?? 7));

export class Missiles {
  constructor(actors) { this.actors = actors; this.stage = actors.stage; this.list = new Set(); this.count = 0; shelf.get(PIECES); shelf.get(SPLAT); }
  get terrain() { return this.actors.terrain; }
  get busy() { return this.list.size > 0; }
  // Whether it is sculpted already. If not, the sculptor starts now.
  ready(c) { return !c.thing || !!shelf.get(specOf(c.thing)); }
  // Whether a cell only says that something is in the air. What was on that square stays there.
  passes(c) { return (c.fly || c.gone) && c.cell.thing?.kind === 'object' && c.cell.thing.name !== 'boulder'; }

  // Where it goes: from the square it leaves to where it ends, and which way that is.
  course(c) {
    const by = c.by === null ? null : this.actors.all.get(c.by), last = c.path.at(-1); let end = c.hit || c.lands || last || null; const one = c.path[0] || end;
    // What comes back is caught by whoever stands at the end of its way.
    if (c.on && end === last && last) { const was = c.path.at(-2) || c.on, x = last.x + Math.sign(last.x - was.x), y = last.y + Math.sign(last.y - was.y); if ([...this.actors.all.values()].some((a) => a.to.x === x && a.to.y === y)) end = { x, y }; }
    let from = by ? { x: by.to.x, y: by.to.y } : c.on; if (!from && one) { const next = c.path[1] || end; from = { x: one.x - Math.sign(next.x - one.x), y: one.y - Math.sign(next.y - one.y) }; }
    if (!end) return { by, from, end, dx: by ? Math.sin(by.facing) : 0, dy: by ? Math.cos(by.facing) : 1, far: 0 };
    let dx = end.x - from.x, dy = end.y - from.y; if (!dx && !dy && last) { dx = last.x - from.x; dy = last.y - from.y; } const far = Math.hypot(dx, dy); if (!far) { dx = by ? Math.sin(by.facing) : 0; dy = by ? Math.cos(by.facing) : 1; }
    const l = Math.hypot(dx, dy) || 1; return { by, from, end, dx: dx / l, dy: dy / l, far };
  }
  // The blow it deals whoever it hits. The hero has a game to finish, so nothing dents them, and soft things dent nobody.
  blow(c, dx, dy) {
    const t = c.hit?.target == null ? null : this.actors.all.get(c.hit.target); if (!t) return null; const mark = c.thing && !c.hit.broke ? markOf(c.thing) : null, n = this.actors.hits = (this.actors.hits || 0) + 1, hit = { style: null, aim: null };
    hit.solve = () => { hit.solve = () => {}; if (!t.me) return; hit.aim = aim({ by: null, on: t.poise(this.actors.where(t)), dx, dy, style: STYLE[mark] || 'punch', far: true, n }); if (hit.aim && !mark) hit.aim.blow = null; };
    return { t, hit };
  }

  // Somebody lets go of something. Returns how long it is until it gets there.
  start(c) {
    const now = this.actors.now, { by, from, end, dx, dy, far } = this.course(c), seen = !!(by || c.by === null), venom = c.thing?.cls === 'venom'; let wind = 0;
    if (by) { wind = by.threw != null && now - by.threw < 1 ? AGAIN : WIND; by.threw = now + wind; if (c.by !== HERO || c.path.length || far) by.face(dx, dy); this.actors.rush(by); by.acts = by.acts.filter((k) => k.kind !== 'throw'); const { weapon, shield } = by.gear?.worn || {}; by.free = !c.shot && weapon && !shield ? 'left' : 'right'; by.act('throw', { style: venom ? 'spit' : c.shot ? 'shoot' : 'throw', side: by.free === 'left' ? -1 : 1, delay: wind - WIND, dx, dy }); if (c.by === HERO) this.stage.jab(wind); }
    if (!c.thing || !end) return by ? wind + 0.1 : 0;
    const start = now - 1 / 24, takes = far ? airtime(far, c.shot) : 0.17, heft = c.thing.heft || 0, spin = spinOf(c.thing), struck = this.blow(c, dx, dy);
    const f = { c, by, end, dx, dy, far, heft, spin, seen, struck, takes, at: start + wind, start, turn: this.terrain.rest(end.x, end.y, c.thing).turn, high: lofty(far, c.shot, heft) * (this.stage.first && c.by === HERO ? 0.5 : 1), rolls: this.stage.calm ? 0 : turns(far, spin), way: Math.atan2(dx, dy), low: !by && !c.shot, from: null, to: null, phase: 'air', bits: [], late: null, seed: (this.count = (this.count + 1) % 997) + 1 };
    f.origin = from; f.o = new THREE.Group(); f.turned = new THREE.Group(); f.o.add(f.turned); f.o.visible = false; this.actors.scene.add(f.o); f.half = { x: 0.13, y: 0.1, z: 0.13 }; f.mid = new THREE.Vector3(0, 0.1, 0);
    const put = (m) => { if (f.phase === 'over' || f.turned.children.length) return; const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()); b.getCenter(f.mid); f.half = { x: s.x / 2, y: s.y / 2, z: s.z / 2 }; f.fit = Math.min(1, 0.42 / Math.max(s.x, s.y, s.z)); const o = tint(m.clone(), c.thing.tint); worn(o, null); o.position.sub(f.mid); f.turned.add(o); }, m = shelf.get(specOf(c.thing), put); if (m) put(m);
    if (struck) { struck.hit.solve(); if (!struck.t.who.hero) struck.t.act('flinch', { delay: wind + takes, dx, dy, hit: struck.hit }); if (!c.hit.broke) this.actors.bit('pow', struck.t, -dx, -dy, 1, wind + takes, struck.hit); }
    if (this.list.size >= MOST) this.end(this.list.values().next().value); this.list.add(f); if (!wind) this.goes(f); return wind + takes + 1 / 24;
  }
  // The player is in a hurry: nobody sees it fly, but what it did is done.
  skip(c) {
    if (!c.thing) return; const { end, dx, dy } = this.course(c); if (!end) return; const s = this.blow(c, dx, dy); if (s) { s.hit.solve(); s.t.wound(s.hit); }
    if (c.hit?.broke) { const at = this.ground(c.hit, dx, dy); this.spill(c.thing, at.x, at.z, dx, dy, !!s); } else if (c.lands && !c.hit) this.dint(c, dx, dy);
  }

  // ---- What it does to the clay.
  // Where it strikes the floor: short of where it will lie, if it came from further off.
  strikes(c, dx, dy) { const r = this.terrain.rest(c.lands.x, c.lands.y, c.thing), x = c.lands.x + r.to.x * r.by, z = c.lands.y + r.to.z * r.by, by = c.path.length || c.by !== null ? SHORT : 0; return { x: x - dx * by, z: z - dy * by, rest: { x, z }, floor: r.floor, size: r.size }; }
  dint(c, dx, dy, half = null) {
    const s = this.strikes(c, dx, dy), m = this.terrain.memory, heft = c.thing.heft || 0; if (!this.terrain.takes(s.x, s.z)) return; const turn = Math.atan2(dx, dy);
    if (spinOf(c.thing) === 'point') m.nick(s.x + dx * 0.12, s.z + dy * 0.12, turn, 0.045, 0.12); else if (pitOf(heft)) m.thud(s.x, s.z, turn, Math.min(0.34, Math.max(0.13, half ? (half.x + half.z) * 0.5 : 0.15)), heft);
  }
  // The floor under what bursts: against somebody, in front of them.
  ground(p, dx, dy) { const by = p.target == null ? 0 : 0.26; return { x: p.x - dx * by, z: p.y - dy * by }; }
  spill(thing, x, z, dx, dy, small = false) {
    const ruin = ruinOf(thing), m = this.terrain.memory; if (ruin.wet && this.terrain.takes(x, z)) m.splash(x, z, Math.atan2(dx, dy), new THREE.Color(paint(thing, ruin.inside)).multiplyScalar(0.7).getHex(), small ? 0.8 : 1);
  }

  // ---- What happens on the way.
  goes(f) { if (f.gone) return; f.gone = true; if (!f.quiet) this.actors.onCue({ do: 'thrown', shot: f.c.shot, heft: f.heft }); }
  // Where it leaves from, when it does.
  leaves(f) {
    const { by, c, dx, dy, origin } = f; if (by?.me && this.actors.all.get(c.by) === by) { const { hand, size } = this.actors.reachOf(by, by.free); if (c.shot || c.thing.cls === 'venom') hand.addScaledVector(V.set(dx, 0, dy), size < 1 ? 0.1 : 0.2); f.near = size; return hand; }
    f.near = 1; return new THREE.Vector3(origin.x + (c.on ? 0 : dx * 0.5), this.terrain.height(origin.x, origin.y) + (f.low ? c.on ? 0.42 : 0.12 : 0.5), origin.y + (c.on ? 0 : dy * 0.5));
  }
  aims(f) {
    const { c, dx, dy, end } = f, floor = this.terrain.height(end.x, end.y);
    if (c.hit?.target === HERO && this.stage.first) { const e = this.stage.camera.position; return new THREE.Vector3(e.x - dx * 0.3, e.y - 0.12, e.z - dy * 0.3); }
    if (c.hit) { const s = f.struck?.hit.aim?.spot; if (s) return new THREE.Vector3(s.x - dx * f.half.x * 0.7, s.y, s.z - dy * f.half.z * 0.7); if (c.hit.target != null || !c.hit.broke) return new THREE.Vector3(end.x - dx * 0.25, floor + 0.42, end.y - dy * 0.25); return new THREE.Vector3(end.x, floor + f.half.y * 0.7, end.y); }
    if (c.lands) { const s = this.strikes(c, dx, dy); return new THREE.Vector3(s.x, s.floor + f.mid.y * s.size, s.z); }
    return new THREE.Vector3(end.x, c.on || this.terrain.takes(end.x, end.y) ? floor + 0.4 : floor - 0.35, end.y);      // caught, or gone out of sight, or into the water
  }
  // How it is turned, `left` of its way still to go (0 to 1), and `roll` of the last roll.
  turnAt(f, left, roll, up = 0) {
    if (f.spin === 'point') { Q.setFromAxisAngle(UP, f.way).multiply(R.setFromAxisAngle(SIDE, -Math.atan(up))).multiply(R.setFromAxisAngle(UP, -YAW)); return roll < 1 ? Q.slerp(R.setFromAxisAngle(UP, f.turn), 1 - roll) : Q; }
    if (f.spin === 'flat') return Q.setFromAxisAngle(UP, f.turn - left * f.rolls * Math.PI * 2 - roll * 0.9);
    return Q.setFromAxisAngle(UP, f.way).multiply(R.setFromAxisAngle(SIDE, -left * f.rolls * Math.PI * 2 - roll * (this.stage.calm ? 0 : ROLL))).multiply(R.setFromAxisAngle(UP, f.turn - f.way));
  }
  put(f, x, y, z, size, tall = 1) { const w = 1 / Math.sqrt(tall); f.o.position.set(x, y, z); f.o.scale.set(size * w, size * tall, size * w); }
  arrive(f) {
    const { c, dx, dy } = f; f.phase = c.hit?.broke ? 'bursts' : c.hit ? 'drops' : c.lands ? 'settles' : 'over'; f.at += f.takes; if (f.phase === 'over') return;
    if (f.phase === 'bursts') { this.breaks(f); return; } const loud = { do: 'landed', heft: f.heft, spin: f.spin, cls: c.thing.cls, on: c.hit ? 'body' : 'floor' }; if (!f.quiet) this.actors.onCue(loud); if (f.phase === 'drops') return;
    this.dint(c, dx, dy, f.half); if (pitOf(f.heft) && f.spin !== 'point') { this.terrain.brush(c.lands.x, c.lands.y, 'shake', f.heft >= 60 ? 2 : 1); const s = this.strikes(c, dx, dy), at = new THREE.Vector3(s.x, s.floor, s.z); if (this.terrain.takes(s.x, s.z)) this.scatter(f, { crumbs: this.stage.calm ? 0 : f.heft >= 60 ? 9 : 6 }, at, 0.03, this.terrain.theme.floor); }
  }
  breaks(f) {
    const { c, dx, dy } = f, ruin = ruinOf(c.thing), at = this.ground(c.hit, dx, dy), floor = this.terrain.height(c.hit.x, c.hit.y), high = Math.max(0.06, f.to.y - floor); f.wet = ruin.wet && paint(c.thing, ruin.inside);
    f.pool = new THREE.Vector3(at.x, floor, at.z); this.spill(c.thing, at.x, at.z, dx, dy, c.hit.target != null); if (!f.quiet) this.actors.onCue({ do: 'broken', shell: ruin.shell });
    if (!(c.hit.target === HERO && this.stage.first)) at.x = f.to.x, at.z = f.to.z; this.scatter(f, ruin, new THREE.Vector3(at.x, floor, at.z), high, paint(c.thing), f.wet);
  }
  // Bits fly from a place on the floor, `y` above it.
  scatter(f, ruin, at, y, color, wet = color) {
    const model = shelf.get(PIECES); if (!model) return; const from = Math.floor(at.x + 0.5) + Math.floor(at.z + 0.5) * 1000, open = (x, z) => { const X = Math.round(at.x + x), Z = Math.round(at.z + z); return X + Z * 1000 === from || (this.terrain.known.has(Z * COLS + X) && !this.terrain.raised(Z * COLS + X) && this.terrain.takes(X, Z)); };
    for (const b of burst(ruin, { dx: f.dx, dy: f.dy, y, seed: f.seed, open, few: this.stage.calm })) {
      const part = model.getObjectByName(b.sort === 'shard' ? `shard${b.n % 4}` : b.sort); if (!part) continue; const o = part.clone(); if (b.sort !== 'cork') tint(o, b.sort === 'drop' ? wet : ruin.shell === 'egg' && f.c.thing.name === 'egg' ? 0xf4ecdc : color); o.visible = false; this.actors.scene.add(o); f.bits.push({ b, o, at, y });
    }
  }
  poseBits(f, t) {
    let any = false; const m = this.terrain.memory;
    for (const it of f.bits) {
      if (!it.o) continue; const { b, o, at } = it, p = bitAt(b, t, it.y), shard = b.sort === 'shard'; if (t >= b.land && !it.down) { it.down = true; if (shard && b.n % 3 === 0 && this.terrain.takes(at.x + b.x, at.z + b.z)) m.nick(at.x + b.x, at.z + b.z, b.turn); }
      if (!p) { o.removeFromParent(); it.o = null; continue; } any = true; const lie = { shard: 0.022, cork: 0.042, neck: 0.024, drop: 0.03, crumb: 0.02 }[b.sort] * b.size;
      o.visible = true; o.position.set(at.x + p.x, at.y + Math.max(p.y, 0) + lie - p.sunk * (lie * 2 + 0.05), at.z + p.z); o.scale.setScalar(b.size * (b.sort === 'drop' ? 0.9 : 1));
      if (p.flat) o.rotation.set(shard ? -Math.PI / 2 : b.sort === 'cork' ? Math.PI / 2 : 0, 0, shard || b.sort === 'cork' ? b.turn : 0); else o.quaternion.setFromEuler(E.set(p.spin, b.turn, p.spin * 0.6));
    }
    return any;
  }
  // The middle of the splash.
  poseCrown(f, t) {
    const c = f.wet && f.wet !== true ? crown(t) : null; if (!f.splat && c) { const m = shelf.get(SPLAT); if (!m) return false; f.splat = tint(m.clone(), f.wet); this.actors.scene.add(f.splat); }
    if (!f.splat) return false; if (!c) { f.splat.removeFromParent(); f.splat = null; return false; } const k = f.c.hit.target != null ? 0.75 : 1; f.splat.position.copy(f.pool); f.splat.rotation.y = f.way; f.splat.scale.set(c.wide * k, c.tall * k, c.wide * k); return true;
  }

  // Twelve times a second, once everybody is in their pose.
  pose(now) {
    if (!this.list.size) return; this.stage.dirty = true;
    for (const f of this.list) {
      const { c, dx, dy } = f, size = 0.95, one = f.turned.children.length > 0; let t = now - f.at;
      if (f.phase === 'air' && t < -1e-6) { const h = this.leaves(f); if (!c.shot && c.thing.cls !== 'venom') { show(f.o, one); f.turned.quaternion.copy(this.turnAt(f, 1, 1)); this.put(f, h.x, h.y, h.z, size * (f.fit ?? 1) * f.near); } continue; }      // still in the hand
      if (f.phase === 'air') {
        if (!f.from) { this.goes(f); f.from = this.leaves(f); f.to = this.aims(f); } const p = Math.min(1, t / f.takes);
        if (p >= 1 - 1e-6) { this.arrive(f); t = now - f.at; } else { const near = Math.min(1, p * 3), a = f.from, b = f.to, k = (f.fit ?? 1) * f.near; show(f.o, one); f.turned.quaternion.copy(this.turnAt(f, 1 - p, 1, slope(p, a.y, b.y, f.high, f.far))); this.put(f, a.x + (b.x - a.x) * p, height(p, a.y, b.y, f.high), a.z + (b.z - a.z) * p, size * (k + (1 - k) * near), f.spin === 'point' ? 1 : 1 + 0.12 * Math.sin(p * Math.PI)); continue; }
      }
      if (f.phase === 'settles') {
        const k = settle(t, f.spin, f.heft), s = k && this.strikes(c, dx, dy); if (k) { show(f.o, one); f.turned.quaternion.copy(this.turnAt(f, 0, k.turn || (f.spin === 'point' ? k.back : 0))); const go = 1 - k.back; this.put(f, s.x + (s.rest.x - s.x) * go, s.floor + f.mid.y * size * k.tall + k.up, s.z + (s.rest.z - s.z) * go, size, k.tall); } else this.lie(f);
        if (!this.poseBits(f, t) && !k) this.end(f); continue;
      }
      if (f.phase === 'drops') {      // off whoever it hit, to where it lies. If nobody can say where that is, it ends up under them
        const k = drop(t); if (!k) { this.end(f); continue; } const r = c.lands && this.terrain.rest(c.lands.x, c.lands.y, c.thing), x = r ? c.lands.x + r.to.x * r.by : f.end.x, z = r ? c.lands.y + r.to.z * r.by : f.end.y, low = this.terrain.height(f.end.x, f.end.y) + f.mid.y * size * k.tall;
        show(f.o, one); f.turned.quaternion.copy(this.turnAt(f, 0, 1 - k.gone)); this.put(f, f.to.x + (x - f.to.x) * k.gone, f.to.y + (low - f.to.y) * k.gone ** 1.6 + k.up, f.to.z + (z - f.to.z) * k.gone, size, k.tall); continue;
      }
      if (f.phase === 'bursts') {
        const flat = t < 1 / FPS - 1e-6; show(f.o, one && flat); if (flat) { this.put(f, f.to.x, f.to.y, f.to.z, size, c.hit.target != null ? 0.85 : 0.68); continue; }      // for one pose it gives, and then it is in pieces
        const s = t - 1 / FPS, pool = this.poseCrown(f, s), bits = this.poseBits(f, s); if (!pool && !bits) this.end(f); continue;
      }
      this.end(f);
    }
  }

  // ---- What lies there in the end.
  // The square where something comes down is told about before it has: it is drawn when it has. Says whether that is so.
  keep(c) { if (!c.landed && !c.ends) return false; for (const f of this.list) if (f.phase !== 'over' && !f.lain && f.c.lands && sq(f.c.lands) === sq(c.cell) && f.c.thing.name === c.cell.thing?.name) { this.clear(c.cell); f.late = c.cell; return true; } return false; }
  // Something else is to be drawn there, so what was put off cannot wait any longer.
  clear(cell) { for (const f of this.list) if (f.late && sq(f.late) === sq(cell)) this.lie(f); }
  lie(f) { if (f.lain) return; f.lain = true; f.o.visible = false; const cell = f.late; f.late = null; if (cell) { this.terrain.set(cell); if (f.c.hit) this.terrain.impact(cell.x, cell.y, cell.thing); } }
  // It is over, whatever it was doing: all that it does to the clay is done.
  end(f) {
    if (!this.list.delete(f)) return; if (f.phase === 'air') { f.quiet = true; f.to ||= this.aims(f); this.arrive(f); if (f.struck && !f.struck.t.who.hero) f.struck.t.wound(f.struck.hit); }
    this.lie(f); f.phase = 'over'; for (const it of f.bits) it.o?.removeFromParent(); f.splat?.removeFromParent(); f.o.removeFromParent(); heal(f.o); this.stage.dirty = true;
  }
  finish() { for (const f of [...this.list]) this.end(f); }
}
