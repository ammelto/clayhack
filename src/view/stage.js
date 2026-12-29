// The set: camera, lamps, lens and the stop-motion clock. Poses change twelve times a second; the camera is smooth.
import * as THREE from 'three';
import { boil, claySet, setupRenderer } from 'claymation/kit';
import { clayLens } from 'claymation/post';
import { Heat } from './heat.js';

export const FPS = 12;
const NIGHT = 0x1d1726, MAX_PIXELS = 2.2e6;
// [key colour, strength, direction, sky, ground, strength, rim colour, strength, exposure]
const DUNGEON = [0xffdcb4, 2.1, [3.2, 4.4, 2.2], 0xa9a4e0, 0x8a6a70, 0.75, 0xffd9a8, 0.8, 1.0];

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(NIGHT); this.scene.fog = new THREE.Fog(NIGHT, 17, 32);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);
    this.set = claySet(this.scene, { light: DUNGEON, size: 14, shadowSize: 10 }); this.set.backdrop.visible = false;
    setupRenderer(r, this.set); r.shadowMap.autoUpdate = false;
    this.torch = new THREE.PointLight(0xffcf9c, 8, 9, 1.6); this.scene.add(this.torch);
    // Every flame on the map (square -> [{ x, y, z, power }]). Only the few nearest really light anything: the number of lamps never changes.
    this.fires = new Map(); this.lamps = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xff9a4c, 0, 4.6, 1.5); this.scene.add(l); return l; });
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.zoom = 1; this.wide = 1.05; this.room = this.roomGoal = 0; this.time = 0; this.frame = -1; this.onPose = []; this.dirty = true; this.dark = 1;
    this.lens = clayLens(r, this.scene, this.camera, { focus: 0.5, band: 0.24, blur: 1.6, vignette: 0.42 });
    this.heat = new Heat(this.camera); this.lens.composer.insertPass(this.heat, 1);
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), settle = () => { this.calm = calm.matches; this.heat.strength = this.calm ? 0.25 : 1; this.mood(this.flags || []); }; calm.addEventListener('change', settle); settle();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
    this.stats = { ms: 0 };
    let last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); this.tick(Math.min(0.1, (now - last) / 1000)); last = now; };
    requestAnimationFrame(loop);
  }
  resize() {
    const p = this.renderer.domElement.parentElement, w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.lens.setSize(); this.dirty = true;
  }
  // How the world looks to the hero just now: 'blind', 'hallucinating', 'underwater', or as it is.
  mood(flags) {
    this.flags = flags; const has = (f) => flags.includes(f); this.dizzy = has('hallucinating'); this.dark = has('blind') ? 0.34 : has('underwater') ? 0.75 : 1; this.wet = has('underwater'); this.heat.sway = this.calm ? 0 : this.wet ? 0.0035 : this.dizzy ? 0.005 : 0;
    const night = this.wet ? 0x123a4c : has('blind') ? 0x0b0910 : this.night ?? NIGHT; this.scene.background.set(night); this.scene.fog.color.set(night);
    this.set.key.color.set(this.wet ? 0x9fdcf0 : this.day ? 0xffffff : DUNGEON[0]); this.set.key.intensity = DUNGEON[1] * this.dark * (this.day ? 1.35 : 1); this.torch.color.set(this.wet ? 0xa6e6ff : this.day ? 0xf4f6ff : 0xffcf9c); this.dirty = true;
  }
  // The dark around each part of the dungeon.
  setting({ kind, night }) { this.day = kind === 'Air' || kind === 'Astral Plane'; this.night = night; this.mood(this.flags || []); }
  look(x, z, now = false) { this.goal.set(x, 0, z); if (now) this.at.copy(this.goal); this.dirty = true; }
  // Keep the hero in the middle of what is left when something covers this many pixels on the right.
  aside(px) { this.roomGoal = px; this.dirty = true; }
  zoomBy(f) { this.zoom = Math.min(2.2, Math.max(0.6, this.zoom * f)); this.dirty = true; }

  tick(dt) {
    this.time += dt;
    const frame = Math.floor(this.time * FPS), pose = frame !== this.frame;
    const away = this.at.distanceTo(this.goal), moving = away > 0.002;
    if (moving) { if (away > 12) this.at.copy(this.goal); else this.at.lerp(this.goal, 1 - Math.exp(-dt * 7)); }
    if (pose) {
      this.frame = frame; boil(frame);
      for (const f of this.onPose) f(frame / FPS, frame);
      this.torch.intensity = (8 + Math.sin(frame * 2.1) * 0.5 + Math.sin(frame * 0.7) * 0.5) * (this.dark < 0.5 ? 0.7 : 1);
      this.light(frame);
      if (this.dizzy) { this.set.key.color.setHSL((frame / 90) % 1, 0.75, 0.72); this.torch.color.setHSL((frame / 62 + 0.4) % 1, 0.8, 0.66); }
      this.set.root.position.set(Math.round(this.at.x), 0, Math.round(this.at.z));
      this.renderer.shadowMap.needsUpdate = true;
    }
    const shift = this.roomGoal - this.room, sliding = Math.abs(shift) > 0.5; this.room = sliding ? this.room + shift * (1 - Math.exp(-dt * 9)) : this.roomGoal;
    if (!pose && !moving && !sliding && !this.dirty) return;       // nothing new to see: let the laptop rest
    this.dirty = false;
    // A tall, narrow window has to stand further back to see the same width.
    const back = this.back = this.zoom * Math.max(1, this.wide / this.camera.aspect);
    this.camera.position.set(this.at.x, 10.2 * back, this.at.z + 8.6 * back); this.camera.lookAt(this.at.x, 0.2, this.at.z);
    const c = this.renderer.domElement; this.reach = 5.4 * back * this.camera.aspect * (1 + this.room / Math.max(1, c.clientWidth)) + 3;      // how many squares can be seen to either side
    if (this.room) this.camera.setViewOffset(c.clientWidth, c.clientHeight, this.room / 2, 0, c.clientWidth, c.clientHeight); else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.scene.fog.near = 13 * back + 3; this.scene.fog.far = 13 * back + 15;
    this.heat.ready(this.time); const t = performance.now(); this.lens.render(frame); this.stats.ms = this.stats.ms * 0.95 + (performance.now() - t) * 0.05;
  }

  light(frame) {
    const near = [...this.fires.values()].flat().map((f) => ({ f, d: Math.hypot(f.x - this.at.x, f.z - this.at.z) })).sort((a, b) => a.d - b.d), edge = Math.min(near[this.lamps.length]?.d ?? 99, 13);
    // One that is about to give up its lamp to a nearer flame has faded out by then.
    this.lamps.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n.f.x, n.f.y, n.f.z); l.intensity = n.f.power * 3.2 * this.dark * Math.max(0, Math.min(1, (edge - n.d) / 1.5)) * (1 + 0.12 * Math.sin(frame * 1.9 + n.f.x * 5) + 0.08 * Math.sin(frame * 0.8 + n.f.z * 3)); });
  }

  // The map square under a point of the window.
  squareAt(clientX, clientY) {
    const b = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(), hit = new THREE.Vector3();
    ray.setFromCamera(new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), this.camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15), hit) ? { x: Math.round(hit.x), y: Math.round(hit.z) } : null;
  }
}
