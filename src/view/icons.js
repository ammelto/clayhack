// Little pictures of things, for lists. Each is drawn once, on a canvas nobody sees.
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import { modelKey } from '../models/registry.js';
import * as shelf from '../models/shelf.js';
import { tint } from './tint.js';

const SIZE = 96, done = new Map(); let r, scene, camera, holder;
function set() {
  if (r !== undefined) return !!r;
  try {
    r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0); r.setSize(SIZE, SIZE, false); scene = new THREE.Scene(); camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 20); camera.position.set(0, 0, 8);
    const s = claySet(scene, { light: [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.6, 0xffd9a8, 0.5, 1.12], size: 6, shadowSize: 2 }); s.backdrop.visible = false; setupRenderer(r, s); holder = new THREE.Group(); scene.add(holder);
  } catch { r = null; } return !!r;
}
function shoot(model, thing) {
  const o = tint(model.clone(), thing.tint), { flat, yaw = 0 } = model.userData, turn = new THREE.Group(); turn.add(o); o.rotation.y = flat ? Math.PI - yaw + 0.7 : thing.kind === 'object' ? 0 : 0.35; turn.rotation.x = flat ? 1.25 : 0.5;
  turn.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(turn, true), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), s = 0.92 / Math.max(size.x, size.y);
  turn.position.copy(mid).negate(); holder.clear(); holder.add(turn); holder.scale.setScalar(s); r.render(scene, camera); return r.domElement.toDataURL();
}
// Fills an <img> with a picture of this thing, now or when it has been sculpted.
export function picture(img, thing) {
  if (!set()) { img.remove(); return img; } const key = `${modelKey(thing)}|${thing.tint}`, put = (m) => { let u = done.get(key); if (!u) done.set(key, u = shoot(m, thing)); img.src = u; };
  if (done.has(key)) img.src = done.get(key); else { const m = shelf.get(thing, put); if (m) put(m); } return img;
}
export const canDraw = () => set();
// A still picture of anything, w by h, at so many pixels of the page. It is drawn on the same hidden canvas, and handed over on one of its own.
export function still(g, w, h, wide, high) {
  if (!set()) return null; const fine = Math.min(2, devicePixelRatio || 1, 4000 / Math.max(wide, high)), W = Math.round(wide * fine), H = Math.round(high * fine), s = 1 / Math.max(w, h), out = document.createElement('canvas'); out.width = W; out.height = H; out.style.aspectRatio = `${wide} / ${high}`; out.style.width = `${wide}px`;
  r.setSize(W, H, false); Object.assign(camera, { left: -w * s / 2, right: w * s / 2, top: h * s / 2, bottom: -h * s / 2 }); camera.updateProjectionMatrix(); holder.clear(); holder.add(g); holder.scale.setScalar(s); r.render(scene, camera); out.getContext('2d').drawImage(r.domElement, 0, 0);
  holder.clear(); r.setSize(SIZE, SIZE, false); Object.assign(camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5 }); camera.updateProjectionMatrix(); return out;
}
