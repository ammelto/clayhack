// Every kind of tile, decoration and piece of scenery as it was sculpted and as it is drawn, looked at next to each other in the real page: const t = await import('/test/browser-thin.js'); await t.all('terrain', 0, 60).
// Each is drawn by itself, under a low lamp: up close at twice the size it has in play, from the middle and from afar at the most dots to a square that version is used for (src/models/form/lighter.js).
// apart: how far a dot is off on average where the model is, out of 255. most: the most any is.
import * as THREE from 'three';
import { sculpted } from 'claymation/kit';
import { carve } from '../src/models/carve.js';
import { toned } from '../src/models/form/figure.js';
import { shapesOf } from '../src/models/form/lighter.js';
import { build, decor, scenery, terrain } from '../src/models/registry.js';

const first = (s) => [].concat(s)[0], AT = [270, 240, 44], SIZE = 512;
let r = null, scene, camera, sun;
function up() {
  if (r) return; r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(SIZE, SIZE, false); r.shadowMap.enabled = true; scene = new THREE.Scene(); scene.background = new THREE.Color(0x334455); scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.2)); sun = new THREE.DirectionalLight(0xffffff, 3); sun.position.set(-3, 3, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); scene.add(sun); camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
}
function shot(o, dots, c) {
  scene.add(o); const half = SIZE / dots / 2; Object.assign(camera, { left: -half, right: half, top: half, bottom: -half }); camera.position.copy(c).add(new THREE.Vector3(0.5, 12, 9)); camera.lookAt(c); camera.updateProjectionMatrix();
  r.render(scene, camera); scene.remove(o); const p = new Uint8Array(SIZE * SIZE * 4), gl = r.getContext(); gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, p); return p;
}
export function apart(a, b) { let sum = 0, n = 0, most = 0, over = 0; const [x, y, z] = a; for (let i = 0; i < a.length; i += 4) { const d = (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3; if (a[i] !== x || a[i + 1] !== y || a[i + 2] !== z) n++; sum += d; if (d > most) most = d; if (d > 16) over++; } return { apart: +(sum / Math.max(1, n)).toFixed(2), most: Math.round(most), over: +(100 * over / Math.max(1, n)).toFixed(2) }; }
export const specs = (kind) => (kind === 'terrain' ? terrain.filter((d) => !d.liquid).flatMap((d) => (d.forms ? forms(d.forms) : [undefined]).map((form) => ({ kind, sym: first(d.sym), color: 7, variant: 0, form }))) : (kind === 'decor' ? decor : scenery).map((d) => ({ kind, name: first(d.name) })));
let known = {}; const forms = (k) => known[k] || [undefined]; export const know = (o) => { known = o; };      // the forms of floors and walls, as the levels on hand have them
export async function one(spec) {
  up(); const was = build(spec), m = await carve(spec); if (!m.less) return null; const now = sculpted({ from: m.pieces }, () => toned({ from: m.tones, made: m.made, less: m.less }, () => build(spec))), n = (o) => { let k = 0; o.traverse((q) => { if (q.isMesh) k += q.geometry.index.count / 3; }); return k; }, out = { triangles: [n(was)] }, pictures = [];
  const c = new THREE.Box3().setFromObject(was).getCenter(new THREE.Vector3()); AT.forEach((dots, i) => { const a = shot(was, dots, c); now.traverse((q) => { if (q.isMesh && q.geometry.userData.less) q.geometry = shapesOf(q.geometry)[i]; }); out.triangles.push(n(now)); const b = shot(now, dots, c); pictures.push([a, b]); out[['near', 'middle', 'far'][i]] = apart(a, b); }); return { ...out, pictures };
}
export async function all(kind, from = 0, to = 1e9) {
  const list = specs(kind).slice(from, to), out = []; for (const s of list) { try { const o = await one(s); if (o) { delete o.pictures; out.push({ name: s.name || `${s.sym} ${s.form || ''}`, ...o }); } } catch (e) { out.push({ name: s.name || s.sym, error: String(e) }); } await new Promise((k) => setTimeout(k)); } return out;
}
