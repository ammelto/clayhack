// What lies under the hero, on a copy of the tile they stand on that slides in beside the game, the way a tile with words on it is held up to be read
// (view/reading.js). The dungeon and its camera stay as they are. It has a see-through canvas of its own, and only draws: ui/pile.js decides what is
// wanted and hears the clicks.
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import { spread } from '../game/pile.js';
import { TRAP } from '../game/state.js';
import * as shelf from '../models/shelf.js';
import { press } from './inscribe.js';
import { fold, plaque, wipe } from './plaque.js';
import { pieceOf } from './reading.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.6, 0xffd9a8, 0.5, 1.12], calm = matchMedia('(prefers-reduced-motion: reduce)');
const LEAN = 0.4, SIN = Math.sin(LEAN), COS = Math.cos(LEAN), VIEW = 1.7, FACE = 0.6;      // VIEW: squares of the map the canvas has room for. FACE: how much of its place a thing takes up, above its name
const LANDS = 0.34, JOLT = [0.07, 0.045], GONE = 0.34, AWAY = 0.32;      // seconds: when the tile stops, how high things jump at that, pose by pose, how long what is taken takes to go, and then the tile. See .pileview in style.css
const PLAIN = /^S_(room|darkroom|corr|litcorr|engroom|engrcorr)$/, size = new THREE.Vector3(), mid = new THREE.Vector3();      // PLAIN: squares with nothing on them to write over.
// What a thing is called on the floor: without what goes without saying, for there is little room.
export const short = (text) => text.replace(/ \((for sale|unpaid|no charge|contents|\d+ aum)[^)]*\)/g, '').replace(/^(an?|the) /i, '').replace(/\buncursed /, '');

export class PileView {
  // The canvas goes in front of `before`. terrain: whose tiles they are.
  constructor(before, terrain) { this.before = before; this.terrain = terrain; this.group = null; this.items = new Map(); this.on = false; }
  // Whether there can be a picture at all. Made when it is first wanted.
  warm() {
    if (this.renderer !== undefined) return !!this.renderer;
    try {
      const canvas = this.canvas = document.createElement('canvas'); canvas.className = 'pileview'; canvas.hidden = true; canvas.setAttribute('aria-hidden', 'true'); const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
      this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-VIEW / 2, VIEW / 2, VIEW / 2, -VIEW / 2, 0.1, 20); this.camera.position.set(0, 0, 8); const set = claySet(this.scene, { light: LIGHT, size: 6, shadowSize: 2 }); set.backdrop.visible = false; setupRenderer(r, set); this.before.before(canvas); this.renderer = r;
    } catch (e) { console.warn(e); this.renderer = null; } return !!this.renderer;
  }

  // items: from NetHack's list. at: the hero's square. room: from tileRoom() in game/pile.js.
  open(items, at, room) {
    this.end(); this.at = at; const sym = this.terrain.known.get(at.y * 80 + at.x)?.terrain.sym || '', fit = this.fit_ = sym === 'S_altar' ? 0.78 : 1;
    const floor = this.terrain.height(at.x, at.y), over = /stair|ladder|door/.test(sym) || TRAP.test(sym), lift = over ? Math.max(floor, this.top(at)) : floor, front = !over && sym !== 'S_altar' && !!this.terrain.tile(at.x, at.y)?.fixed.length; this.named = items.length <= (room.side < 300 ? 4 : 8) && PLAIN.test(sym) && !this.terrain.squares.get(at.y * 80 + at.x)?.cut;
    const g = this.group = new THREE.Group(), on = this.lie = new THREE.Group(); this.high = lift; this.up = (lift * SIN) / 2; g.rotation.x = Math.PI / 2 - LEAN; g.position.y = this.up; on.position.y = 0.015; on.scale.setScalar(fit); g.add(on); this.scene.add(g); this.floor = null;
    const { cells } = spread(items.length, { narrow: room.side < 300, front }); this.items = new Map(); this.to = 1; this.over = null; this.born = performance.now(); this.taken = false;
    items.forEach((it, i) => {
      const c = cells[i], o = new THREE.Group(), e = { it, o, c, i, up: 0, high: 0 }; on.add(o); this.items.set(it.index, e);
      const dress = (m) => { if (this.group === g) this.wear(e, m, it.thing); }, m = it.thing && shelf.get(it.thing.kind === 'object' ? { kind: 'object', name: it.thing.name, cls: it.thing.cls, color: it.thing.color } : it.thing, dress); if (m) dress(m);
    });
    this.lay(); this.fit(room); this.canvas.className = 'pileview'; this.canvas.hidden = false; this.start();
  }
  // The tile itself, with the name of each thing cut into it. It may still be on the bench, and then it comes when it is done.
  lay() { const { x, y } = this.at, tile = this.terrain.tile(x, y); if (!tile) return; this.floor = pieceOf(tile, tile.cut); for (const o of tile.fixed) this.floor.add(o);
    if (this.named) for (const { it, c } of this.items.values()) { const w = c.w * 0.96, h = c.d * (1 - FACE), p = plaque(fold(short(it.text), Math.max(9, Math.round(w * (c.d < 0.3 ? 50 : 38)))).slice(0, 3), w, h, { size: 0.048, align: 'center', bold: true, middle: true, ink: '#3a211c', fine: 800 }); this.floor.add(press(p, tile.geometry, tile.own, x + c.x, y + c.z + c.d / 2 - h / 2, w, h, 0.015)); }
    this.floor.position.set(-x, -this.high, -y); this.group.add(this.floor);
  }
  // Things lie as high as the top step of a stair or the teeth of a trap, or some would be hidden behind it.
  top(at) { const box = new THREE.Box3(); for (const o of this.terrain.tile(at.x, at.y)?.fixed || []) box.expandByObject(o); return box.isEmpty() ? 0 : Math.min(0.9, box.max.y); }
  // As large as its place allows, whichever way round that is. Long things may lie across it.
  wear(e, model, thing) {
    const o = tint(model.clone(), thing.tint), turn = new THREE.Group(), { flat, yaw = 0 } = model.userData, room = [e.c.w * 0.9, e.c.d * (this.named ? FACE : 0.92)]; turn.add(o); let best = null;
    for (const a of flat ? [0.35, 0.8, 1.2, Math.PI / 2] : [0.25]) { turn.rotation.y = a - (flat ? yaw : 0); turn.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(turn, true); b.getSize(size); const s = Math.min(room[0] / size.x, room[1] / (size.z + size.y * (SIN / COS)), 0.62); if (!best || s > best.s) best = { s, a: turn.rotation.y, x: b.getCenter(mid).x, z: mid.z, low: b.min.y, tall: size.y }; }
    turn.rotation.y = best.a; turn.position.set(-best.x * best.s, -best.low * best.s, -best.z * best.s + (best.tall * best.s * SIN) / COS / 2); turn.scale.setScalar(best.s); e.o.clear(); e.o.add(turn); e.o.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  }

  // Where it is in the window. side: how many pixels a square is.
  fit({ side, left, top, off }) {
    this.side = side; this.cx = left + side / 2; this.cy = top + side * 0.47; const n = Math.round(side * VIEW), c = this.canvas; Object.assign(c.style, { width: `${n}px`, height: `${n}px`, left: `${this.cx - n / 2}px`, top: `${this.cy - n / 2}px` }); c.style.setProperty('--off', `${off}px`);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(n, n, false); this.frame = -1;
  }
  // Where the place of a thing is in the window once the tile is there, as a box.
  rect(i) { const { x, z, w, d } = this.items.get(i).c, u = this.side * this.fit_, y = this.cy - this.up * this.side; return { left: this.cx + (x - w / 2) * u, top: y + (z - d / 2) * COS * u, width: w * u, height: d * COS * u }; }
  hover(i) { this.over = i; }
  want(i, on) { const e = this.items.get(i); if (e) e.up = on ? 1 : 0; }

  // taken: the places in the list of what goes along with the hero. The rest goes away as it came, on the tile.
  close(taken = []) {
    if (!this.group || !this.to) return; this.to = 0; if (calm.matches) { this.end(); return; } const go = new Set(taken); for (const [i, e] of this.items) e.goes = go.has(i); this.gone = performance.now(); this.taken = go.size > 0;
  }
  end() { this.on = false; if (!this.group) return; this.to = 0; wipe(this.group); this.floor?.userData.done(); this.scene.remove(this.group); this.group = this.floor = null; this.items = new Map(); this.canvas.hidden = true; }

  start() { if (this.on) return; this.on = true; const loop = (now) => { if (!this.on) return; requestAnimationFrame(loop); this.tick(now); }; requestAnimationFrame(loop); }
  // Twelve poses to the second, like everything of clay.
  tick(now) {
    const frame = Math.floor((now / 1000) * FPS); if (frame === this.frame) return; this.frame = frame; if (!this.floor) this.lay(); const still = calm.matches, t = (now - this.born) / 1000, out = this.to ? -1 : (now - this.gone) / 1000, wait = this.taken ? GONE : 0;
    if (out >= wait) this.canvas.classList.add('away'); if (out >= wait + AWAY) { this.end(); return; }
    for (const [i, e] of this.items) {
      const z = e.c.z - (this.named ? (e.c.d * (1 - FACE)) / 2 : 0); if (out >= 0 && e.goes) { const q = Math.min(1, out / GONE); e.o.visible = q < 1; e.o.position.set(e.c.x, e.high + 0.5 * q, z - 0.25 * q); e.o.scale.setScalar(Math.max(0.05, 1.1 - q)); continue; }
      const high = e.up ? 0.085 : this.over === i ? 0.03 : 0; e.high = still ? high : e.high + Math.max(-0.05, Math.min(0.05, high - e.high));      // up and down in a pose or two, and then it is still
      e.o.position.set(e.c.x, e.high + (still ? 0 : JOLT[Math.floor((t - LANDS) * FPS) - (e.i % 2)] || 0), z); e.o.scale.setScalar(e.up ? 1.1 : 1);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
