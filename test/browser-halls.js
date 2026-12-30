// The buildings of the classes by themselves, in plain light: const h = await import('/test/browser-halls.js'); await h.sheet('wizard', [0, 1, 4, 8]) keeps a picture of them side by side. A peg stands
// wherever one of the slain can (white) or a prize (yellow), and in the hero's place (red).
import * as T from 'three';
import * as kit from 'claymation/kit';
import { HALLS, buildingOf } from '../src/view/sculpture/halls/index.js';
import { placesOf } from '../src/view/sculpture/halls/places.js';
import { raise } from '../src/view/sculpture/halls/raise.js';

let gl = null; const nap = () => new Promise((r) => setTimeout(r, 0));
export function build(who, deeds, cell = 0.1, pegs = true) {
  const b = buildingOf(who, deeds), g = new T.Group(), m = kit.clay(0xffffff, { scale: 5, prints: 0.4, shine: 0.2, boil: 0, vertexColors: true }); let n = 0, t = performance.now();
  raise(b.all, { cell, soil: () => [0.62, 0.58, 0.46], low: -0.25 }, (geo) => { const o = new T.Mesh(geo.clone(), m); n += geo.attributes.position.count; o.castShadow = o.receiveShadow = true; g.add(o); }); const ms = Math.round(performance.now() - t); t = performance.now();
  const spots = placesOf(b.all, b.ledges).flat(), prizes = placesOf(b.all, b.shelves, { step: 0.27, high: 0.24, taken: spots }).flat(), look = Math.round(performance.now() - t); if (pegs) for (const [list, c, h] of [[spots, 0xffffff, 0.3], [prizes, 0xffd040, 0.2], [[[b.hero[0], b.courts[0].y, b.hero[1]]], 0xd03030, 1.3]]) for (const [x, y, z] of list) { const o = new T.Mesh(new T.CapsuleGeometry(h * 0.3, h * 0.4, 4, 10), new T.MeshStandardMaterial({ color: c, roughness: 0.8 })); o.position.set(x, y + h * 0.5, z); o.castShadow = true; g.add(o); }
  g.userData = { points: n, ms, look, pieces: b.all.length, spots: spots.length, prizes: prizes.length, box: b.box.map((v) => +v.toFixed(1)) }; return g;
}
export async function sheet(who, stages = [0, 1, 4, 8], { cell = 0.1, w = 620, h = 620, turn = 0.3, tilt = 0.3, grey = false, pegs = true, name = '', high = null } = {}) {
  gl ||= new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(w, h, false); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; const out = document.createElement('canvas'), said = []; out.width = w * stages.length; out.height = h;
  for (const [i, s] of stages.entries()) {
    const g = build(who, s, cell, pegs), scene = new T.Scene(), tall = high || Math.max(g.userData.box[4], 7); scene.background = new T.Color(0xbfcad2); scene.add(g); const land = new T.Mesh(new T.CircleGeometry(40, 48), new T.MeshStandardMaterial({ color: 0x9a9272, roughness: 1 })); land.rotation.x = -Math.PI / 2; land.receiveShadow = true; scene.add(land);
    const sun = new T.DirectionalLight(0xfff0dc, 3); sun.position.set(-7, 13, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -8, far: 50 }); sun.shadow.normalBias = 0.04; sun.shadow.radius = 4; scene.add(sun, new T.HemisphereLight(0xdfe8f0, 0x8a7a60, 1.35)); if (grey) scene.overrideMaterial = new T.MeshStandardMaterial({ color: 0xb8b0a6, roughness: 0.95 });
    const cam = new T.PerspectiveCamera(28, w / h, 0.1, 100), far = Math.max(tall * 1.28, 12.5) / (2 * Math.tan(T.MathUtils.degToRad(14))) + 3, y = tall * 0.42; cam.position.set(Math.sin(turn) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, Math.cos(turn) * Math.cos(tilt) * far); cam.lookAt(0, y, 0); gl.render(scene, cam); out.getContext('2d').drawImage(gl.domElement, i * w, 0); said.push({ s, ...g.userData }); g.traverse((o) => o.geometry?.dispose()); await nap();
  }
  await new Promise((ok) => out.toBlob(async (b) => { await fetch(`/shot/hall-${who.replace(' ', '-')}${name}${grey ? '-grey' : ''}.jpg`, { method: 'POST', body: b }); ok(); }, 'image/jpeg', 0.88)); return said;
}
export const ALL = Object.keys(HALLS);
