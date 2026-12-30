// The page behind scripts/card-art.mjs: photographs the clay that server/card.js makes its cards of, and sends the pictures back. ?only=rooms,joins does no more than that.
//
// A treasure room can be won in thousands of ways, so there is not a picture of each. What is here is one of every kind of room, all from the same place and all of the same size, so that they
// fit over one another; for every number of rooms, where each begins and ends (join-3.png) and what lies on the floor (hoard-3.png); and by themselves the heroes and what they slew.
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import { ROLES } from '../src/game/roles.js';
import { letterShape } from '../src/models/letters.js';
import { creatures } from '../src/models/registry.js';
import * as shelf from '../src/models/shelf.js';
import { Cutters } from '../src/view/sculpture/cutters.js';
import { furnish, modelsOf } from '../src/view/sculpture/room/furnish.js';
import { HARD, planOf, segments, shapeOf } from '../src/view/sculpture/room/plan.js';
import { Room } from '../src/view/sculpture/room/room.js';
import { Bench } from '../src/view/sculpture/room/tools.js';
import { looksOf } from '../src/view/sculpture/room/types.js';

const K = { THREE, kit, sd: kit.sd, op: kit.op, piece: kit.piece, eye: kit.eye, bead: kit.bead, clay: kit.clay }, prop = (name) => ({ kind: 'prop', name }), WIDE = 1200, HIGH = 630, only = new URLSearchParams(location.search).get('only')?.split(',');
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0);
const post = (name, body) => fetch(`/card-art/${name}`, { method: 'POST', body }).then((a) => { if (!a.ok) throw new Error(`${name} was not taken`); });
const send = async (name, canvas) => { const blob = await new Promise((ok) => canvas.toBlob(ok, /jpg$/.test(name) ? 'image/jpeg' : 'image/png', 0.84)); await post(name, blob); const i = new Image(); i.src = URL.createObjectURL(blob); i.title = name; document.body.append(i); document.getElementById('note').textContent = name; };
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), small = (w, h, from = r.domElement, sx = 0, sy = 0, sw = from.width, sh = from.height) => { const c = canvasOf(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(from, sx, sy, sw, sh, 0, 0, w, h); return c; };
const dots = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
function studio(light, size, shadowSize) { const scene = new THREE.Scene(), set = kit.claySet(scene, { light, size, shadowSize }); set.backdrop.visible = false; kit.setupRenderer(r, set); return { scene, set }; }
const LAMP = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.6, 0xffd9a8, 0.5, 1.12];

// ---- the rooms ----
const DAY = [0xffe6c6, 1.75, [-3, 5, 9], 0xe2dcff, 0xb09490, 0.85, 0xffd9a8, 0.6, 1.08], NIGHT = 0x3a2740, TILT = 0.17, hall = studio(DAY, 9, 10), cam = new THREE.PerspectiveCamera(24, WIDE / HIGH, 0.5, 200), cutters = new Cutters(); hall.set.key.shadow.normalBias = 0.035;
const FOE = { name: 'newt', letter: ':', color: 3 }, some = (n, f) => Array.from({ length: n }, (_, i) => f(i)), FACE = { gold: 3000, gems: 14, points: 25320, turns: 19410, hp: 81, power: 60 };
// A game that won these rooms. Nobody's: whatever is theirs alone is left out of the picture, or put on it afterwards.
function game({ rooms = [], vows = [], slain = 30, xl = 12, ...o } = {}) {
  const won = { how: 'escaped', end: null, posed: true, name: '', fate: '', seed: 5, rooms, vowed: vows, xl, ac: 2, six: [16, 12, 14, 10, 15, 11], cups: some(10, String), rosettes: [], slain: some(slain, () => FOE), gone: [], items: [], finds: [], clays: [], chests: 1, hero: { kind: 'creature', name: 'samurai', letter: '@', color: 15 }, weapon: null, shield: null, ...FACE, ...o };
  won.treasures = new Map(['hero', 'hourglass', 'score', 'words', 'odds', 'chest 0', 'gold', 'gems', 'health', 'power'].map((key) => [key, { key, title: '', lines: [] }])); return won;
}
const SIZES = { rough: [0.18, 14], good: [0.5, 22], best: [0.9, 40], won: [0.6, 30], rainbow: [1, 44] }, planFor = (won, size) => Object.assign(planOf(won, 14, SIZES[size][0]), { clear: 3.1 });      // clear: how much of the front is left free of signs, for the words
const pixel = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [((v.x + 1) * WIDE) / 2, ((1 - v.y) * HIGH) / 2]; };
// The front of the lowest step, where the words go: how far forward it is, and from where to where it goes up.
const faceOf = (p) => { const top = p.F - 0.13 * p.steps - 0.012; return { z: p.Zf + 0.18 * p.steps + 0.04, wide: p.wide, top, foot: top - 0.62 - p.WORD - p.foot }; };
// The camera stands where the room just fills the picture.
function aim(p) {
  const w = p.wide, { z: f, foot } = faceOf(p), ends = [[-w, p.tall, p.zA], [w, p.tall, p.zA], [-w, foot, f], [w, foot, f], [-w, 0.5, f], [w, 0.5, f]], at = new THREE.Vector3(0, 0, p.zA), look = (far, y) => { at.y = y; cam.position.set(0, y + Math.sin(TILT) * far, at.z + Math.cos(TILT) * far); cam.lookAt(at); cam.updateMatrixWorld(); return ends.map((e) => pixel(...e)); };
  let far = 10, y = 2; for (let i = 0; i < 60; i++) { const q = look(far, y), ys = q.map((e) => e[1]), xs = q.map((e) => e[0]), k = Math.max((Math.max(...xs) - Math.min(...xs)) / (WIDE - 26), (Math.max(...ys) - Math.min(...ys)) / (HIGH - 26)); y -= ((Math.max(...ys) + Math.min(...ys)) / 2 - HIGH / 2) * 0.008; far *= 1 + (k - 1) * 0.6; }
  const s = hall.set.key.shadow.camera, t = hall.set.key.target.position; Object.assign(s, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 }); s.updateProjectionMatrix(); t.set(0, 2, 1); hall.set.key.position.set(-3, 5, 9).normalize().multiplyScalar(30).add(t); hall.set.key.target.updateMatrixWorld();
}
const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), kit.clay(0x4c3640, { scale: 2 })); table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
const shot = (k = 2, w = WIDE, h = HIGH) => { r.setPixelRatio(k); r.setSize(w, h, false); r.shadowMap.needsUpdate = true; r.render(hall.scene, cam); r.render(hall.scene, cam); };
// Builds a room as fine as it can be cut, and has something done with it.
async function inside(won, size, make, { alone = false } = {}) {
  const plan = planFor(won, size), room = new Room({ won, plan, cutters }); table.position.y = faceOf(plan).foot; room.root.updateMatrixWorld(true); await room.start(); aim(plan); for (const p of room.parts) p.goal = 2; await Promise.all(room.parts.map((p) => new Promise((ok) => (p.cuts[2] ? ok() : room.want(p, 2, 1, ok))))); for (const p of room.parts) room.show(p);
  for (const [k, g] of room.things) if (/^(hero|statue|cup|plate)/.test(k) && !(plan.kept.peace && /^statue/.test(k))) g.visible = false; hall.scene.background = alone ? null : new THREE.Color(NIGHT); hall.scene.add(room.root); if (!alone) hall.scene.add(table); try { return await make(room, plan); } finally { table.removeFromParent(); room.done(); }
}
// Where everything goes that is put in afterwards. [x, y, how high] in the picture, by its foot; and for what they slew, in which part of the room that is.
function places(room, p) {
  const span = (x, y, z, h) => { const [u, v] = pixel(x, y, z), [, top] = pixel(x, y + h, z); return [u, v, v - top].map((n) => Math.round(n * 10) / 10); }, cups = []; for (let i = 0; room.things.has(`cup ${i}`); i++) { const b = room.things.get(`cup ${i}`).userData.box, c = b.getCenter(new THREE.Vector3()); cups.push(span(c.x, b.min.y, c.z, b.max.y - b.min.y)); }
  const { z, top, foot } = faceOf(p), [x0, y0] = pixel(-p.wide + 0.25, top - 0.05, z), [x1, y1] = pixel(p.wide - 0.25, foot + 0.08, z); return { hero: span(p.hx, p.F + p.rings * 0.085, p.hz, p.big), spots: p.spots.map(([x, y, z]) => [...span(x, p.F + y - 0.004, z, p.size), room.shape.seg ? room.shape.wedge(x, z).i : 0]), cups, board: [x0, y0, x1 - x0, y1 - y0].map(Math.round) };
}
const CLAY = {}, AT = {}, hex = (c) => `#${new THREE.Color(c).getHexString()}`;
async function rooms() {
  const one = (name, size, won, as = size) => inside(won, size, async (room, plan) => { shot(); await send(`${name}.jpg`, small(WIDE, HIGH)); AT[as] ||= places(room, plan); CLAY[name] = { statue: room.looks.list.map(({ L }) => hex(L.statue)), wall: hex(room.looks.one.wall) }; });
  for (const size of ['rough', 'good', 'best']) await one(`room-${size}`, size, game({ slain: SIZES[size][1] })); await one('room-burst', 'rough', game({ slain: SIZES.rough[1], how: 'died', posed: false, end: 'burst', xl: 2 }), 'burst');
  for (const type of HARD) for (let k = 0; k < 3; k++) await one(`room-${type}-${k}`, 'won', game({ rooms: [{ type, k }] }));
  // Every vow kept in a rainbow room changes it: a letter for each, and none where none was kept.
  const VOWS = ['pacifist', 'vegetarian', 'nudist', 'illiterate']; for (let b = 0; b < 16; b++) { const vows = VOWS.filter((_, i) => b & (1 << i)); await one(`room-rainbow${vows.length ? `-${vows.map((v) => v[0]).join('')}` : ''}`, 'rainbow', game({ rooms: HARD.map((type) => ({ type, k: 0 })), vows, slain: SIZES.rainbow[1], gold: 90000, gems: 60 })); }
  await post('rooms.json', JSON.stringify({ at: AT, clay: CLAY }));
}

// ---- several rooms in one ----
// For each dot, which room it is in, which one is over the nearest seam, how much of that is smeared over it, and how dark the seam makes it.
//   red: the room (0 to 6, or 7 for what goes across them all) * 8 + the one beside it, all times 4. green: how much of that one. blue: how light, 127 being as it was.
const WHERE = new THREE.ShaderMaterial({ uniforms: { part: { value: 0 } }, vertexShader: 'varying vec3 w; void main() { vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\np = modelMatrix * p; w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec3 w; uniform float part; void main() { gl_FragColor = vec4(w, part); }' });
function whereabouts(room) {
  const was = new Map(), look = (m, part) => { if (was.has(m)) return; was.set(m, m.material); m.material = WHERE.clone(); m.material.uniforms.part.value = part; m.material.side = THREE.DoubleSide; }; room.parts.forEach((p, i) => p.cuts[2].forEach((m) => look(m, i + 1))); room.root.traverse((m) => { if (m.isMesh) look(m, 9); }); hall.scene.traverse((m) => { if (m.isMesh) look(m, 0); });
  const to = new THREE.WebGLRenderTarget(WIDE, HIGH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out = new Float32Array(WIDE * HIGH * 4), back = hall.scene.background; hall.scene.background = null; r.setRenderTarget(to); r.setClearColor(0, 0); r.clear(); r.render(hall.scene, cam); r.readRenderTargetPixels(to, 0, 0, WIDE, HIGH, out); r.setRenderTarget(null); to.dispose(); hall.scene.background = back; for (const [m, mat] of was) { m.material.dispose(); m.material = mat; } return out;
}
async function joins() {
  const plain = (n) => game({ rooms: some(n, () => ({ type: 'puzzle', k: 0 })) }); let single; await inside(plain(1), 'won', async () => { shot(); single = dots(small(WIDE, HIGH)); });
  for (let n = 2; n <= 7; n++) await inside(plain(n), 'won', async (room, p) => {
    // What lies on the floor, by itself. All the rest still hides what is behind it, but leaves no colour.
    shot(); const all = dots(small(WIDE, HIGH)), at = whereabouts(room), s = shapeOf(p), { ends } = segments(p.rooms), best = n === 2 ? 1 : Math.ceil((n - 1) / 2), out = canvasOf(WIDE, HIGH), c = out.getContext('2d'), img = c.createImageData(WIDE, HIGH), ring = p.thick * 0.82, blocks = 19 + 2 * Math.round(6 - p.n * 0.4), cuts = ends.slice(1, -1), sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const light = (d, o) => 0.3 * d[o] + 0.6 * d[o + 1] + 0.1 * d[o + 2]; for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) {
      const o = (y * WIDE + x) * 4, q = ((HIGH - 1 - y) * WIDE + x) * 4, X = at[q], Y = at[q + 1] - p.F, Z = at[q + 2], part = room.parts[at[q + 3] - 1]?.part; let i = 7, j = 7, e = 9; const thing = at[q + 3] === 9;
      const around = () => { const t = Math.atan2(((p.zA - Z) / p.d) ** 2, Math.sign(X) * (X / p.a) ** 2), u = s.along(Math.max(0, t)); i = s.segU(u); j = i; cuts.forEach((k, b) => { const d = Math.abs(k - u) * s.long * Math.max(0.05, Math.min(1, Math.hypot(X, p.zA - Z) / Math.hypot(...s.wall(u * s.long)))); if (d < e) { e = d; j = u > k ? b : b + 1; } }); };
      if (part === 'vault') around(); else if (part === 'arch' || (thing && Z > p.zA - 0.02 && Z < p.zA + 0.36 && Y > p.hs)) { const v = Math.max(0, Y - p.hs), f = Math.hypot(X / p.a, v / p.up), D = Y < p.hs ? Math.abs(X) - p.a : (f - 1) / (Math.hypot(X / p.a ** 2, v / p.up ** 2) / Math.max(f, 1e-6)), an = Math.atan2(v / p.up, X / p.a), key = Math.abs(an - Math.PI / 2) < Math.PI / blocks / 2; i = Y > p.H - 0.09 || (key && D < ring) ? 7 : D < ring && Y > p.hs ? s.segU((Math.floor((an / Math.PI) * blocks) + 0.5) / blocks) : X > 0 ? 0 : n - 1; j = i; }
      else if (part === 'floor' || part === 'seats' || part === 'hoard' || (thing && Z < p.Zf + 0.02)) { const w = s.wedge(X, Z); i = w.i; j = w.j; e = thing ? 9 : w.e; }
      const mix = e < 0.09 ? 0.5 * (1 - sm(0, 0.09, e)) : 0, near = e < 0.2 && part !== 'hoard' ? 1 - sm(0.13, 0.2, e) : 0, dark = light(all, o) / Math.max(6, light(single, o)); img.data[o] = (i * 8 + j) * 4; img.data[o + 1] = Math.round(mix * 255); img.data[o + 2] = Math.round(127 * (1 + (Math.max(0.3, Math.min(1.6, dark)) - 1) * near)); img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0); await send(`join-${n}.png`, out); if (best !== Math.floor(n / 2) && n > 2) throw new Error('The best room has moved');
    const mine = new Set(); for (const k of ['gold', 'gems']) room.things.get(k)?.traverse((m) => mine.add(m)); room.parts.find((q) => q.part === 'hoard').cuts[2].forEach((m) => mine.add(m)); hall.scene.traverse((m) => { if (m.isMesh && !mine.has(m)) { m.material = m.material.clone(); m.material.colorWrite = false; m.material.transparent = false; } }); hall.scene.background = null; shot(); await send(`hoard-${n}.png`, small(WIDE, HIGH));
  });
}

// ---- by themselves ----
// Each hero as the kiln leaves them, on what they stand on. In heroes.json: [x, y, high] where in its picture their feet are, and how high somebody of their size is.
const edge = (d, w, h) => { let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
async function heroes() {
  const at = {}; for (const { model } of ROLES) for (const fate of ['glazed', 'bare', 'cracked', 'burst']) {
    const dead = fate === 'cracked' || fate === 'burst', bare = fate === 'bare', won = game({ rooms: bare ? HARD.map((type) => ({ type, k: 0 })) : [{ type: 'puzzle', k: 0 }], vows: bare ? ['nudist'] : [], ...(dead && { how: 'died', posed: false, end: fate, xl: fate === 'burst' ? 2 : 12 }), hero: { kind: 'creature', name: model, letter: '@', color: 15, ...(bare && { wears: {} }) } }), plan = planFor(won, 'won'), shape = shapeOf(plan), specs = modelsOf(won, plan), models = {};
    for (const [k, s] of specs) models[k] = await shelf.want(s); const root = new THREE.Group(), b = new Bench(root, models); b.specs = specs; furnish(b, { won, plan, shape, looks: looksOf(plan, shape.seg) }); b.bake(); for (const o of root.children) o.visible = o === b.groups.get('hero'); aim(plan); hall.scene.background = null; hall.scene.add(root); const M = 4; shot(M); const c = r.domElement, box = edge(dots(small(WIDE, HIGH)), WIDE, HIGH), pad = 2, [x, y] = [box[0] - pad, box[1] - pad], [w, h] = [box[2] + 2 * pad, box[3] + 2 * pad], k = 2;
    const name = `hero-${model.replace(' ', '-')}-${fate}`; await send(`${name}.png`, small(w * k, h * k, c, x * M, y * M, w * M, h * M)); const top = plan.F + plan.rings * 0.085, [u, v] = pixel(plan.hx, top, plan.hz), [, t] = pixel(plan.hx, top + plan.big, plan.hz); at[name] = [(u - x) * k, (v - y) * k, (v - t) * k].map((q) => Math.round(q * 10) / 10); root.removeFromParent(); b.done();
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
// A cup, and what stands there for somebody nobody has a likeness of.
async function things() { await send('cup.png', shoot((await shelf.want(prop('prize-cup'))).clone(), 200, { tip: 0.1 })); await send('grave.png', shoot((await shelf.want({ kind: 'terrain', sym: 'S_grave', color: 7 })).clone(), 250)); }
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
try { for (const [name, make] of Object.entries({ rooms, joins, heroes, statues, things, letters })) if (!only || only.includes(name)) await make(); if (!only) await post('done'); document.title = 'Done'; document.getElementById('note').textContent = 'Done. The pictures are in server/art.'; } catch (e) { document.title = 'Failed'; document.getElementById('note').textContent = String(e.stack || e); }
