// The page behind scripts/card-art.mjs: photographs the clay that server/card.js makes its cards of, and sends the pictures back. ?only=halls,heroes does no more than that, and
// ?only=halls&who=wizard,knight only the buildings of those classes.
//
// There is a picture of the building of every class at every stage (hall-wizard-3.jpg), with nobody in it, and one more of the best there is, for whoever kept all four vows (hall-wizard-vows.jpg).
// What differs from game to game is photographed by itself and laid over it: the hero, what they slew, the prizes, and the words.
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import { heroPicture } from '../server/card.js';
import { GROWN } from '../src/game/facts.js';
import { ROLES } from '../src/game/roles.js';
import { letterShape } from '../src/models/letters.js';
import { creatures } from '../src/models/registry.js';
import * as shelf from '../src/models/shelf.js';
import { DEEDS, hallOf } from '../src/view/sculpture/halls/index.js';
import { Cutters } from '../src/view/sculpture/cutters.js';
import { furnish, modelsOf } from '../src/view/sculpture/room/furnish.js';
import { HARD, PRIZE, dice, planOf, shapeOf } from '../src/view/sculpture/room/plan.js';
import { Room } from '../src/view/sculpture/room/room.js';
import { Bench } from '../src/view/sculpture/room/tools.js';
import { looksOf } from '../src/view/sculpture/room/types.js';

const K = { THREE, kit, sd: kit.sd, op: kit.op, piece: kit.piece, eye: kit.eye, bead: kit.bead, clay: kit.clay }, prop = (name) => ({ kind: 'prop', name }), WIDE = 1200, HIGH = 630, asked = new URLSearchParams(location.search), only = asked.get('only')?.split(','), who = asked.get('who')?.split(',');
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0);
const post = (name, body) => fetch(`/card-art/${name}`, { method: 'POST', body }).then((a) => { if (!a.ok) throw new Error(`${name} was not taken`); });
const send = async (name, canvas) => { const blob = await new Promise((ok) => canvas.toBlob(ok, /jpg$/.test(name) ? 'image/jpeg' : 'image/png', 0.84)); await post(name, blob); const i = new Image(); i.src = URL.createObjectURL(blob); i.title = name; document.body.append(i); document.getElementById('note').textContent = name; };
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), small = (w, h, from = r.domElement, sx = 0, sy = 0, sw = from.width, sh = from.height) => { const c = canvasOf(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(from, sx, sy, sw, sh, 0, 0, w, h); return c; };
const dots = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
function studio(light, size, shadowSize) { const scene = new THREE.Scene(), set = kit.claySet(scene, { light, size, shadowSize }); set.backdrop.visible = false; kit.setupRenderer(r, set); return { scene, set }; }
const LAMP = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.6, 0xffd9a8, 0.5, 1.12];

// ---- the buildings ----
const DAY = [0xffe9cc, 2.5, [-3, 5, 9], 0xe2dcff, 0xb09490, 1.1, 0xffd9a8, 0.7, 1.2], NIGHT = 0x3a2740, TILT = 0.2, hall = studio(DAY, 9, 10), cam = new THREE.PerspectiveCamera(30, WIDE / HIGH, 0.5, 300), cutters = new Cutters(); hall.set.key.shadow.normalBias = 0.035;
const FOE = { name: 'newt', letter: ':', color: 3 }, some = (n, f) => Array.from({ length: n }, (_, i) => f(i)), FACE = { gold: 3000, gems: 14, points: 25320, turns: 19410, hp: 81, power: 60 };
// A game that did so many great deeds. Nobody's: whatever is theirs alone is left out of the picture, or put on it afterwards.
function game({ role = 'samurai', deeds = 0, vows = [], slain = 12 + 4 * deeds, xl = 4 + deeds * 3, ...o } = {}) {
  const won = { how: 'escaped', end: null, posed: true, name: '', fate: '', seed: 5, role, rooms: HARD.slice(0, deeds).map((type) => ({ type, k: 0 })), vowed: vows, xl, ac: 2, six: [16, 12, 14, 10, 15, 11], cups: some(deeds + 4, String), prizes: some(deeds + 4, (i) => HARD[i < deeds ? i : 99] || null), rosettes: [], slain: some(slain, () => FOE), gone: [], items: [], finds: [], clays: [], chests: deeds ? 1 : 0, hero: { kind: 'creature', name: role, letter: '@', color: 15 }, weapon: null, shield: null, ...FACE, gold: 120 + deeds * 9000, gems: 4 + deeds * 7, ...o };
  won.treasures = new Map(['hero', 'hourglass', 'score', 'words', 'odds', 'chest 0', 'gold', 'gems', 'health', 'power', ...won.cups.map((_, i) => `cup ${i}`)].map((key) => [key, { key, title: '', lines: [] }])); return won;
}
const pixel = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [((v.x + 1) * WIDE) / 2, ((1 - v.y) * HIGH) / 2]; };
// The camera stands where the building just fills the picture, over a board of clay for the words.
const TOP = 12, FOOT = 506, BOARD = [150, 512, 900, 106];
function aim(p) {
  const w = p.wide, f = p.front - 0.2, mid = (p.back + f) / 2, ends = [[-w, 0, f], [w, 0, f], [-w * 0.5, p.tall, mid], [w * 0.5, p.tall, mid], [0, 0, f]], at = new THREE.Vector3(0, 0, mid), look = (far, y) => { at.y = y; cam.position.set(0, y + Math.sin(TILT) * far, at.z + Math.cos(TILT) * far); cam.lookAt(at); cam.updateMatrixWorld(); return ends.map((e) => pixel(...e)); };
  let far = 24, y = 2; for (let i = 0; i < 90; i++) { const q = look(far, y), ys = q.map((e) => e[1]), xs = q.map((e) => e[0]), k = Math.max((Math.max(...xs) - Math.min(...xs)) / (WIDE - 60), (Math.max(...ys) - Math.min(...ys)) / (FOOT - TOP)); y -= (Math.max(...ys) - FOOT) * 0.012 * (far / 24); far *= 1 + (k - 1) * 0.6; }
  const s = hall.set.key.shadow.camera, t = hall.set.key.target.position; Object.assign(s, { left: -14, right: 14, top: 14, bottom: -12, near: 1, far: 90 }); s.updateProjectionMatrix(); t.set(0, 4, 0); hall.set.key.position.set(-3, 5, 9).normalize().multiplyScalar(40).add(t); hall.set.key.target.updateMatrixWorld();
}
const shot = (k = 2, w = WIDE, h = HIGH) => { r.setPixelRatio(k); r.setSize(w, h, false); r.shadowMap.needsUpdate = true; r.render(hall.scene, cam); r.render(hall.scene, cam); };
// The ground of that class round it, with what grows there, which is cut off at the front, and the board that stands before it.
function meadow(p, looks) {
  const root = new THREE.Group(), b = new Bench(root, {}), { land } = hallOf(p.who), rnd = dice(p.seed + p.who.length * 77), top = new THREE.Color(land.top), rock = new THREE.Color(land.rock), G = new THREE.PlaneGeometry(120, 74, 340, 370), q = G.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color(), n = kit.noise3, off = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - p.wide), Math.max(0, p.back - z)), high = (x, z) => { if (z > p.front + 0.15) return -4; const d = off(x, z), k = Math.min(1, d / 7); return -0.02 + k * k * (3 - 2 * k) * (1.1 + 1.3 * n(x * 0.13, z * 0.13, 3, 5) + 0.3 * n(x * 0.6, z * 0.6, 1, 5)) * Math.min(1, Math.max(0.12, (p.front + 3 - z) / 9)); };
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = -q.getY(i) - 18; q.setXYZ(i, x, high(x, z), z); c.copy(rock).lerp(top, Math.max(0, Math.min(1, 0.8 + 0.6 * n(x * 0.5, z * 0.5, 7, 2)))).offsetHSL(0, 0.1, -0.05).toArray(col, i * 3); } G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.computeVertexNormals(); const soil = b.plain(0xffffff).clone(); soil.vertexColors = true; b.add(G, soil);
  for (let k = 0, t = 0; k < 70 && t < 900; t++) { const x = (rnd() - 0.5) * 46, z = p.front - 1 - rnd() * 30, d = off(x, z); if (d < 1.3 || Math.abs(pixel(x, 0, z)[0] - WIDE / 2) > WIDE * 0.7) continue; k++; const y = high(x, z) - 0.05, h = 0.55 + rnd() * 0.6;
    if (!land.leaves || rnd() < 0.2) { const o = b.add(new THREE.IcosahedronGeometry(h * 0.38, 3), b.plain(land.rock), x, y + h * 0.1, z); o.scale.y = 0.7; continue; }
    const leaf = b.plain(land.leaves[k % land.leaves.length]); b.add(new THREE.CylinderGeometry(h * 0.07, h * 0.1, h * 0.6, 10), b.plain(0x7a5236), x, y + h * 0.3, z); if (/pine|poplar/.test(land.crown)) b.spin([[0, h * 0.25], [h * 0.36, h * 0.27], [h * 0.3, h * 0.6], [h * 0.12, h * 1.2], [0, h * 1.35]], leaf, x, y, z, 20); else b.add(new THREE.IcosahedronGeometry(h * 0.42, 4), leaf, x, y + h * 0.85, z); }
  const z = p.front + 0.6, [x0, y0, w0, h0] = BOARD, ray = (u, v) => { const d = new THREE.Vector3((u / WIDE) * 2 - 1, 1 - (v / HIGH) * 2, 0.5).unproject(cam).sub(cam.position), t = (z - cam.position.z) / d.z; return cam.position.clone().addScaledVector(d, t); }, a = ray(x0, y0), e = ray(x0 + w0, y0 + h0); b.box(a.x, e.x, e.y, a.y, z - 0.5, z, b.plain(looks.wall.clone().lerp(looks.trim, 0.25)), 0.07); return { root, done: () => b.done() };
}
// Builds one as fine as it can be cut, and has something done with it.
async function inside(won, make) {
  const plan = planOf(won), room = new Room({ won, plan, cutters }); room.root.updateMatrixWorld(true); await room.start(); aim(plan); const field = meadow(plan, room.looks); for (const p of room.parts) p.goal = 2; await Promise.all(room.parts.map((p) => new Promise((ok) => (p.cuts[2] ? ok() : room.want(p, 2, 1, ok))))); for (const p of room.parts) room.show(p);
  for (const [k, g] of room.things) if (/^(hero|statue|cup|plate)/.test(k) && !(plan.kept.peace && /^statue/.test(k))) g.visible = false; hall.scene.background = new THREE.Color(NIGHT); hall.scene.add(room.root, field.root); try { return await make(room, plan); } finally { field.root.removeFromParent(); field.done(); room.done(); }
}
// Where everything goes that is put in afterwards: [x, y, how high] in the picture, by its foot. first: a prize for each deed, cups: what else they achieved.
function places(p) {
  const span = (x, y, z, h) => { const [u, v] = pixel(x, y, z), [, top] = pixel(x, y + h, z); return [u, v, v - top].map((n) => Math.round(n * 10) / 10); }, [x, y, w, h] = BOARD;
  return { hero: span(p.hx, p.F + p.rings * 0.085, p.hz, p.big), spots: p.spots.map(([a, b, c]) => span(a, b - 0.004, c, p.size)), first: p.prizes.map(([a, b, c]) => span(a, b, c, PRIZE)), cups: p.small.map(([a, b, c]) => span(a, b, c, 0.21)), board: [x + 12, y + 8, w - 24, h - 16] };
}
const hex = (c) => `#${new THREE.Color(c).getHexString()}`;
async function halls() {
  const all = who ? await (await fetch('/server/art/halls.json')).json() : {}, one = (name, won) => inside(won, async (room, plan) => { shot(); await send(`${name}.jpg`, small(WIDE, HIGH)); all[name] = { ...places(plan), statue: hex(room.looks.statue) }; });
  for (const { model } of ROLES) { if (who && !who.includes(model)) continue; const id = `hall-${model.replace(' ', '-')}`; for (let deeds = 0; deeds <= DEEDS; deeds++) await one(`${id}-${deeds}`, game({ role: model, deeds })); await one(`${id}-vows`, game({ role: model, deeds: DEEDS, vows: ['pacifist', 'vegetarian', 'nudist', 'illiterate'] })); }
  await post('halls.json', JSON.stringify(all));
}

// ---- by themselves ----
// Each hero as the kiln leaves them, on what they stand on: early in their life, in the middle of it and late. In heroes.json: [x, y, high] where in its picture their feet are, and how high somebody of their size is.
const edge = (d, w, h) => { let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
async function heroes() {
  const at = {}; for (const { model } of ROLES) for (const fate of ['glazed', 'bare', 'cracked', 'burst']) for (const [grown, level] of GROWN.entries()) {
    if ((fate === 'burst' && grown > 0) || (fate === 'bare' && grown < 2)) continue;
    const dead = fate === 'cracked' || fate === 'burst', bare = fate === 'bare', won = game({ role: model, deeds: bare ? DEEDS : 1, vows: bare ? ['nudist'] : [], ...(dead && { how: 'died', posed: false, end: fate, xl: level }), hero: { kind: 'creature', name: model, letter: '@', color: 15, level, ...(bare && { wears: {} }) } }), plan = planOf(won), shape = shapeOf(plan), specs = modelsOf(won, plan), models = {};
    for (const [k, s] of specs) models[k] = await shelf.want(s); const root = new THREE.Group(), b = new Bench(root, models); b.specs = specs; furnish(b, { won, plan, shape, looks: looksOf(plan) }); b.bake(); for (const o of root.children) o.visible = o === b.groups.get('hero'); aim(plan); hall.scene.background = null; hall.scene.add(root); const M = 4; shot(M); const c = r.domElement, box = edge(dots(small(WIDE, HIGH)), WIDE, HIGH), pad = 2, [x, y] = [box[0] - pad, box[1] - pad], [w, h] = [box[2] + 2 * pad, box[3] + 2 * pad], k = 1.4;
    const name = heroPicture(model, fate, grown); await send(`${name}.png`, small(w * k, h * k, c, x * M, y * M, w * M, h * M)); const top = plan.F + plan.rings * 0.085, [u, v] = pixel(plan.hx, top, plan.hz), [, t] = pixel(plan.hx, top + plan.big, plan.hz); at[name] = [(u - x) * k, (v - y) * k, (v - t) * k].map((q) => Math.round(q * 10) / 10); root.removeFromParent(); b.done();
  }
  await post('heroes.json', JSON.stringify(at));
}
// What stands in the rows, every creature there is a model of, in white clay to be coloured. statues.json: how large each is, and its number.
async function statues() {
  const C = 72, ROW = 16, named = {}, list = creatures.filter((c) => c.name), sheet = canvasOf(C * ROW, C * Math.ceil(list.length / ROW)), d = sheet.getContext('2d'), white = kit.clay(0xffffff, { vertexColors: false, scale: 5, shine: 0.45 }); d.imageSmoothingQuality = 'high';
  const own = new THREE.OrthographicCamera(-0.7, 0.7, 1.25, -0.15, 0.1, 30), y = 0.55; own.position.set(0, y + Math.sin(TILT) * 10, Math.cos(TILT) * 10); own.lookAt(0, y, 0); Object.assign(own, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7 }); own.updateProjectionMatrix();
  for (const [n, make] of list.entries()) { const names = [make.name].flat(), name = names[0], root = new THREE.Group(), b = new Bench(root, { it: await shelf.want({ kind: 'creature', name, letter: '@', color: 15 }) }); b.cast('it', white, 0, 0, 0, 1, 0); root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); lone.scene.add(root); r.setPixelRatio(2); r.setSize(C * 2, C * 2, false); r.shadowMap.needsUpdate = true; r.render(lone.scene, own); d.drawImage(r.domElement, (n % ROW) * C, Math.floor(n / ROW) * C, C, C); root.removeFromParent(); b.done(); for (const s of names) named[s] = n; }
  await send('statues.png', sheet); const v = new THREE.Vector3(0, 0, 0).project(own), t = new THREE.Vector3(0, 1, 0).project(own); await post('statues.json', JSON.stringify({ cell: C, row: ROW, foot: Math.round(((1 - v.y) / 2) * C), high: Math.round(((t.y - v.y) / 2) * C), named }));
}

// One thing by itself, seen from the front, as `k` pixels to a square of the map. Cut close, with its foot at the lowest edge.
const lone = studio(LAMP, 6, 2.4), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
function shoot(o, k, { tip = 0.14 } = {}) {
  const g = new THREE.Group(); g.add(o); g.rotation.x = tip; lone.scene.add(g); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), pad = 2 / k, w = Math.ceil((b.max.x - b.min.x + pad * 2) * k), h = Math.ceil((b.max.y - b.min.y + pad * 2) * k);
  Object.assign(eye, { left: b.min.x - pad, right: b.min.x - pad + w / k, bottom: b.min.y - pad, top: b.min.y - pad + h / k }); eye.position.set(0, 0, 12); eye.updateProjectionMatrix(); r.setPixelRatio(2); r.setSize(w, h, false); r.shadowMap.needsUpdate = true; r.render(lone.scene, eye); g.removeFromParent(); return small(w, h);
}
// A cup, the prizes, and what stands there for somebody nobody has a likeness of.
async function things() { for (const d of HARD) await send(`prize-${d}.png`, shoot((await shelf.want(prop(`prize-${d}`))).clone(), 200, { tip: 0.1 })); await send('cup.png', shoot((await shelf.want(prop('prize-cup'))).clone(), 200, { tip: 0.1 })); await send('grave.png', shoot((await shelf.want({ kind: 'terrain', sym: 'S_grave', color: 7 })).clone(), 250)); }
// The letters, all in one picture, in white clay to be coloured. Where each one is goes in letters.json: [x, width] on its line.
async function letters() {
  const all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?\'"-+:/&#*()', k = 64, HIGH = 1.6, LOW = 0.34, wide = 1500, high = Math.ceil(HIGH * k), at = {}, shots = []; let x = 0, line = 0;
  for (const ch of all) {
    // The kit's own letters hang by their middles. Commas and the like stand where they belong on the line.
    const { f, bounds: b } = letterShape(K, ch, 1, 0.1), m = kit.piece(f, b, 0xffffff, { detail: 46, seed: ch.charCodeAt(0), material: { shine: 0.5 } }), g = new THREE.Group(); g.add(m); lone.scene.add(g); m.castShadow = m.receiveShadow = true; const box = new THREE.Box3().setFromObject(m, true), w = Math.ceil((box.max.x - box.min.x) * k) + 4, drop = /[gjpqy]/.test(ch) ? 0.3 : ch === ',' ? 0.12 : 0;
    m.position.y = -drop; Object.assign(eye, { left: box.min.x - 2 / k, right: box.min.x - 2 / k + w / k, bottom: -LOW, top: HIGH - LOW }); eye.position.set(0, 0, 12); eye.updateProjectionMatrix(); r.setPixelRatio(2); r.setSize(w, high, false); r.shadowMap.needsUpdate = true; r.render(lone.scene, eye); g.removeFromParent();
    const c = small(w, high); if (x + w > wide) { x = 0; line++; } at[ch] = [x, line, w]; shots.push([c, x, line * high]); x += w + 2;
  }
  const sheet = canvasOf(wide, (line + 1) * high), d = sheet.getContext('2d'); for (const [c, x, y] of shots) d.drawImage(c, x, y); await send('letters.png', sheet); await post('letters.json', JSON.stringify({ high, base: Math.round(LOW * k), cap: k, at }));
}
try { for (const [name, make] of Object.entries({ halls, heroes, statues, things, letters })) if (!only || only.includes(name)) await make(); if (!only) await post('done'); document.title = 'Done'; document.getElementById('note').textContent = 'Done. The pictures are in server/art.'; } catch (e) { document.title = 'Failed'; document.getElementById('note').textContent = String(e.stack || e); }
