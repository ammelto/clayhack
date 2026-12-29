// The page behind scripts/card-art.mjs: photographs the clay that server/card.js makes its cards of, and sends the pictures back.
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import { ROLES } from '../src/game/roles.js';
import { bench } from '../src/models/bodies/tools.js';
import { squashed } from '../src/models/bodies/squashed.js';
import { letterShape } from '../src/models/letters.js';
import * as shelf from '../src/models/shelf.js';

const K = { THREE, kit, sd: kit.sd, op: kit.op, piece: kit.piece, eye: kit.eye, bead: kit.bead, clay: kit.clay }, prop = (name, cols) => ({ kind: 'prop', name, ...(cols && { cols }) });
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0);
const send = async (name, canvas) => { const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png')); await fetch(`/card-art/${name}`, { method: 'POST', body: blob }); const i = new Image(); i.src = URL.createObjectURL(blob); i.title = name; document.body.append(i); };
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function studio(light, size, shadowSize) { const scene = new THREE.Scene(), set = kit.claySet(scene, { light, size, shadowSize }); set.backdrop.visible = false; kit.setupRenderer(r, set); return { scene, set }; }
const LAMP = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.6, 0xffd9a8, 0.5, 1.12];

// The hall, with a slab for the words, and room for the hero on the left and the dungeon on the right.
async function hall() {
  const W = 1200, H = 630, { scene } = studio([0xffdcb4, 3, [2.2, 4.4, 4.2], 0xa9a4e0, 0x8a6a70, 1.1, 0xffd9a8, 0.8, 1.05], 14, 8), cam = new THREE.PerspectiveCamera(24, W / H, 0.5, 60); scene.background = new THREE.Color(0x1d1726);
  const put = async (name, cols, ...at) => { const o = (await shelf.want(prop(name, cols))).clone(); o.position.set(...at); scene.add(o); return o; };
  await put('hall-wall', 10.6, 0, 0, 0); await put('hall-floor', 6.6, -3.3, 0, 0); await put('hall-floor', 6.6, 3.3, 0, 0);
  const p = await put('hall-plinth', null, -3.58, 0, 1.25); p.scale.set(0.86, 0.86, 0.8); const q = await put('hall-plinth', null, 3.98, 0, 0.95); q.scale.set(0.86, 0.6, 0.7);
  for (const x of [-5.25, 5.25]) await put('hall-pillar', null, x, 0, 0);
  const F = bench(K), w = 2.52, h = 1.95, at = [0.13, 2.62]; F.put(0xf2e2bf, [F.box(...at, 0.06, w - 0.05, h - 0.05, 0.05, 0.04)], { d: 14, lumps: 0.35, k: 0.02 });
  F.put(0x9a6238, F.both((s) => [F.rod([at[0] + s * w, at[1] - h, 0.08], [at[0] + s * w, at[1] + h, 0.08], 0.085), F.rod([at[0] - w, at[1] + s * h, 0.08], [at[0] + w, at[1] + s * h, 0.08], 0.085)]), { k: 0.03, d: 16 }); F.put(0xf0b83a, F.both((a) => F.both((b) => F.ball(at[0] + a * w, at[1] + b * h, 0.13, 0.1))), { d: 34, shine: 0.9 }); scene.add(F.g);
  for (const [x, y, z, power] of [[-3.4, 3.6, 2.4, 9], [0.4, 3.2, 3.4, 5], [3.9, 3.4, 2.4, 8]]) { const l = new THREE.PointLight(0xffcf9c, power, 9, 1.6); l.position.set(x, y, z); scene.add(l); }
  scene.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); cam.position.set(0, 2.75, 12.6); cam.lookAt(0, 2.35, 0); r.setPixelRatio(1); r.setSize(W, H, false); r.shadowMap.needsUpdate = true; r.render(scene, cam); r.render(scene, cam); await send('hall.png', r.domElement);
}

// One thing by itself, seen from the front, as `k` pixels to a square of the map. Cut close, with its foot at the lowest edge.
const lone = studio(LAMP, 6, 2.4), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
function shoot(o, k, { tip = 0.14 } = {}) {
  const g = new THREE.Group(); g.add(o); g.rotation.x = tip; lone.scene.add(g); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), pad = 2 / k, w = Math.ceil((b.max.x - b.min.x + pad * 2) * k), h = Math.ceil((b.max.y - b.min.y + pad * 2) * k);
  Object.assign(eye, { left: b.min.x - pad, right: b.min.x - pad + w / k, bottom: b.min.y - pad, top: b.min.y - pad + h / k }); eye.position.set(0, 0, 12); eye.updateProjectionMatrix(); r.setPixelRatio(2); r.setSize(w, h, false); r.shadowMap.needsUpdate = true; r.render(lone.scene, eye); g.removeFromParent();
  const c = canvasOf(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h); return c;
}
async function heroes() {
  for (const { model } of ROLES) for (const flat of [false, true]) {
    const whole = (await shelf.want({ kind: 'creature', name: model, letter: '@', color: 15 })).clone(); let o = whole; if (flat) { const g = new THREE.Group(); g.add(whole); o = squashed(whole).model; } const turn = new THREE.Group(); turn.add(o); turn.rotation.y = 0.2; await send(`${model.replace(' ', '-')}${flat ? '-flat' : ''}.png`, shoot(turn, flat ? 235 : 245));
  }
  await send('grave.png', shoot((await shelf.want({ kind: 'terrain', sym: 'S_grave', color: 7 })).clone(), 250));
}
// The letters, all in one picture, in white clay to be coloured. Where each one is goes in letters.json: [x, width] on its line.
async function letters() {
  const all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?\'"-+:/&#*()', k = 64, HIGH = 1.6, LOW = 0.34, wide = 1500, high = Math.ceil(HIGH * k), at = {}, shots = []; let x = 0, line = 0;
  for (const ch of all) {
    // The kit's own letters hang by their middles. Commas and the like stand where they belong on the line.
    const { f, bounds: b } = letterShape(K, ch, 1, 0.1), m = kit.piece(f, b, 0xffffff, { detail: 46, seed: ch.charCodeAt(0), material: { shine: 0.5 } }), g = new THREE.Group(); g.add(m); lone.scene.add(g); m.castShadow = m.receiveShadow = true; const box = new THREE.Box3().setFromObject(m, true), w = Math.ceil((box.max.x - box.min.x) * k) + 4, drop = /[gjpqy]/.test(ch) ? 0.3 : ch === ',' ? 0.12 : 0;
    m.position.y = -drop; Object.assign(eye, { left: box.min.x - 2 / k, right: box.min.x - 2 / k + w / k, bottom: -LOW, top: HIGH - LOW }); eye.position.set(0, 0, 12); eye.updateProjectionMatrix(); r.setPixelRatio(2); r.setSize(w, high, false); r.shadowMap.needsUpdate = true; r.render(lone.scene, eye); g.removeFromParent();
    const c = canvasOf(w, high), d = c.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(r.domElement, 0, 0, w, high); if (x + w > wide) { x = 0; line++; } at[ch] = [x, line, w]; shots.push([c, x, line * high]); x += w + 2;
  }
  const sheet = canvasOf(wide, (line + 1) * high), d = sheet.getContext('2d'); for (const [c, x, y] of shots) d.drawImage(c, x, y); await send('letters.png', sheet); await fetch('/card-art/letters.json', { method: 'POST', body: JSON.stringify({ high, base: Math.round(LOW * k), cap: k, at }) });
}
// A layer of the dungeon, in white clay, the hole dug in it, the grass on top, and the flag.
async function dungeon() {
  const one = (make) => { const F = bench(K); make(F); return F.g; };
  await send('layer.png', shoot(one((F) => F.put(0xffffff, [F.box(0, 0, 0, 1, 0.3, 0.3, 0.05)], { d: 26, lumps: 1 })), 100, { tip: 0 }));
  await send('hollow.png', shoot(one((F) => F.put(0x2c1f2c, [F.box(0, 0, 0, 0.74, 0.13, 0.05, 0.08)], { d: 26, lumps: 0.8 })), 100, { tip: 0 }));
  await send('grass.png', shoot(one((F) => F.put(0x86c44e, [F.box(0, 0, 0, 1.03, 0.09, 0.34, 0.07), ...F.many(7, (i) => F.ball((i - 3) * 0.3, 0.07 + 0.03 * Math.sin(i * 2.1), 0.1, 0.2, 0.09, 0.2))], { k: 0.05, d: 26, lumps: 1 })), 100, { tip: 0.1 }));
  await send('flag.png', shoot((await shelf.want(prop('find-flag'))).clone(), 60, { tip: 0 })); await send('cup.png', shoot((await shelf.want(prop('hall-cup'))).clone(), 200, { tip: 0.1 }));
}
try { await hall(); await letters(); await dungeon(); await heroes(); await fetch('/card-art/done', { method: 'POST' }); document.title = 'Done'; document.getElementById('note').textContent = 'Done. The pictures are in server/art.'; } catch (e) { document.title = 'Failed'; document.getElementById('note').textContent = String(e.stack || e); }
