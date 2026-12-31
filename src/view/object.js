// Something the player has in front of them and handles: the box that keeps an eye on the kiln (ui/kilnbox.js), a board of strips (ui/board.js), a clipboard (ui/clipboard.js). It is one small scene of clay on a see-through
// canvas, and only draws: what can be pressed are real buttons that lie unseen on top of it, so a click, a key and a screen reader do what they always do. Everything is measured in squares of `unit` pixels, from the
// top left corner and downwards, as on a page. They all share one hidden canvas to draw on, as there can only be so many, and nothing is drawn while nothing moves.
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import * as shelf from '../models/shelf.js';
import { plaque, wipe } from './plaque.js';
import { FPS } from './stage.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12], FOV = 13, MAX_PIXELS = 3e6;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
let shared; const drawer = () => { if (shared === undefined) try { shared = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); shared.setClearColor(0, 0); shared.setPixelRatio(1); } catch (e) { console.warn(e); shared = null; } return shared; };

// What is put together out of models and words, somewhere under `root`. Sizes are in squares, from the top left corner and downwards.
export class Parts {
  clear() { this.laid = {}; wipe(this.root); this.root.clear(); }
  // A model at (x, y), turned by so much. It is there as soon as it has been made. The group that is returned can be moved about; call wake() then.
  put(spec, { x = 0, y = 0, z = 0, s = 1, turn = 0, into = this.root, dress } = {}) {
    const g = new THREE.Group(), now = this.laid; g.position.set(x, -y, z); g.scale.setScalar(s); g.rotation.z = turn; into.add(g); const add = (m) => { if (this.laid !== now) return; const c = m.clone(); dress?.(c); g.add(c); this.wake(); }, m = spec.name === 'ware-none' ? null : shelf.get(typeof spec === 'string' ? { kind: 'prop', name: spec } : spec, add); if (m) add(m); return g;
  }
  // Words that are cut into it, with their middle at (x, y).
  cut(text, { x, y, z = 0.2, w, size = 0.44, into = this.root, rows = 1, ...o }) { const m = plaque([].concat(text).map((t) => (typeof t === 'string' ? { text: t, head: true } : t)), w, size * 1.5 * (Array.isArray(text) ? text.length : rows), { size, align: 'center', middle: true, bold: true, fine: Math.max(80, Math.min(240, this.unit * 3)), ...o }); m.position.set(x, -y, z); into.add(m); this.wake(); return m; }
}

export class ObjectView extends Parts {
  static get can() { return !!drawer(); }
  // room: how much there is round it on the canvas, for what sticks out and for shadows.
  constructor({ room = 0.6 } = {}) {
    super(); this.room = room; this.canvas = document.createElement('canvas'); this.canvas.className = 'objectview'; this.canvas.setAttribute('aria-hidden', 'true'); this.pen = this.canvas.getContext('2d'); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
    const set = this.set = claySet(this.scene, { light: LIGHT, size: 14, shadowSize: 13 }); set.backdrop.visible = false; if (drawer()) setupRenderer(shared, set); this.root = new THREE.Group(); this.scene.add(this.root); this.time = 0; this.until = 0; this.frame = -1; this.move = () => {};
  }
  // How big it is. What was on it has to be put there again.
  lay(w, h, unit) {
    this.clear(); Object.assign(this, { w, h, unit }); const { room } = this, W = (w + room * 2) * unit, H = (h + room * 2) * unit, fine = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (W * H))); this.canvas.width = Math.round(W * fine); this.canvas.height = Math.round(H * fine); Object.assign(this.canvas.style, { width: `${W}px`, height: `${H}px`, left: `${-room * unit}px`, top: `${-room * unit}px` });
    const x = w / 2, y = -h / 2, c = this.camera; c.aspect = W / H; c.position.set(x, y, (h / 2 + room) / Math.tan(THREE.MathUtils.degToRad(FOV / 2))); c.lookAt(x, y, 0); c.updateProjectionMatrix();
    const { key } = this.set, reach = Math.max(w, h) * 0.62 + 1; key.position.set(x - 14, y + 18, 24); key.target.position.set(x, y, 0); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 90 }); key.shadow.camera.updateProjectionMatrix();
  }
  // Lays a button, or anything else on the page, over a part of it.
  over(e, x, y, w, h) { const u = this.unit; Object.assign(e.style, { left: `${x * u}px`, top: `${y * u}px`, width: `${w * u}px`, height: `${h * u}px` }); return e; }

  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); }
  wake() { this.dirty = true; if (this.on || !this.showing) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; this.time += Math.min(0.1, (now - this.last) / 1000); this.last = now; this.tick(); if (this.showing && (this.dirty || this.time < this.until)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  start() { this.showing = true; this.wake(); } stop() { this.showing = this.on = false; }
  // Twelve times a second, as everything that is moved by hand.
  tick() { const frame = Math.floor(this.time * FPS), last = this.time >= this.until; if (frame === this.frame && !this.dirty && !last) return; this.frame = frame; this.dirty = false; this.move(last ? this.time : frame / FPS, calm.matches); this.draw(); }
  draw() { const { width, height } = this.canvas; if (!shared || !width) return; const size = shared.getSize(new THREE.Vector2()); if (size.x !== width || size.y !== height) shared.setSize(width, height, false); shared.render(this.scene, this.camera); this.pen.clearRect(0, 0, width, height); this.pen.drawImage(shared.domElement, 0, 0); }
}
