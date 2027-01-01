// The page behind scripts/card-art.mjs that photographs what there is to see until the title is there (src/ui/kneading.js): on a table of the class, by the light of one lamp, a lump of clay becomes one of a dozen creatures, all of which stand about on
// the title. The room, the light and the clay are those of the title (src/view/title.js), and so is what stands there in the end, except that nothing is painted yet. ?keep only shows it, and does not send it. ?of=newt,eye makes only those, and leaves the server running.
//
// The dragon (bodies/drake.js) is made here by hand, the way one is made: all of the clay is there from the start, and what is pulled out of it is missing in the lump. The big things come first: the neck and the tail are drawn out, then the head, the legs and
// the wings are pinched, and the small things, scales and horns, are pressed on last. All the others are roughed out of the lump (roughed.js). Nobody is seen doing it. What is seen is where the fingers go in.
import * as THREE from 'three';
import { drake } from '../src/models/bodies/drake.js';
import { figure, unsculpted } from '../src/models/form/figure.js';
import { ball, both, cl, hypot, join, limb, mix, noise3, press, pull, roll, sm, tri } from '../src/models/form/shapes.js';
import { RAWS } from '../src/models/props/classroom.js';
import { build } from '../src/models/registry.js';
import { BENCH } from '../src/view/specs.js';
import { Stage } from '../src/view/stage.js';
import { HOLDS, ROWS } from '../src/ui/kneading.js';
import { tint } from '../src/view/tint.js';
import { TitleSet } from '../src/view/title.js';
import { filled, ROOM, roughed } from './roughed.js';

// ---- the clay ----
const RAW = RAWS[0], BOX = [-0.6, 0, -0.44, 0.6, 1.02, 0.44];
// Something that is drawn out of what is there, u of the way: short and thick at first, from its first point on.
const out = (p, u) => p.map(([x, y, z, r]) => [...[x, y, z].map((v, i) => mix(p[0][i], v, 0.25 + 0.75 * u)), r * (1 + 0.55 * (1 - u))]), from = (a, b, u) => a.map((v, i) => mix(v, b[i], 0.2 + 0.8 * u)), two = (f) => [f(-1), f(1)];
// When each of it is begun and when it is done.
const PARTS = [
  [-0.04, 0.38, (u) => limb(out([[0, 0.28, -0.02, 0.145], [0, 0.41, 0.005, 0.108], [0, 0.52, -0.045, 0.084], [0, 0.61, -0.05, 0.078], [0, 0.68, 0, 0.075]], u))],      // neck
  [0.06, 0.46, (u) => limb(out([[0, 0.13, -0.15, 0.12], [-0.12, 0.08, -0.29, 0.085], [-0.29, 0.062, -0.26, 0.063], [-0.39, 0.052, -0.1, 0.05], [-0.37, 0.045, 0.08, 0.038], [-0.27, 0.045, 0.19, 0.026]], u))],      // tail
  [0.22, 0.58, (u) => [ball(0, mix(0.66, 0.715, u), 0.025 * u, 0.095), limb(out([[0, 0.7, 0.03, 0.08], [0, 0.69, 0.14, 0.066], [0, 0.69, 0.235, 0.06]], u)), limb(out([[0, 0.66, 0, 0.066], [0, 0.618, 0.11, 0.05], [0, 0.614, 0.205, 0.042]], u))]],      // head
  [0.22, 0.5, (u) => two((s) => press([s * mix(0.1, 0.155, u), 0.135, -0.035], [s, 0.05, 0.1], 0.13, 0.082, { long: 1.02 }))],      // haunches
  [0.34, 0.66, (u) => two((s) => roll(out([[s * 0.115, 0.345, 0.045, 0.068], [s * 0.155, 0.25, 0.085, 0.056], [s * 0.125, 0.15, 0.13, 0.043], [s * 0.125, 0.05, 0.175, 0.042]], u)))],      // arms
  [0.44, 0.68, (u) => two((s) => roll(out([[s * 0.2, 0.07, -0.08, 0.05], [s * 0.215, 0.045, 0.02, 0.043], [s * 0.222, 0.04, 0.12, 0.05]], u)))],      // feet
  [0.42, 0.84, (u) => two((s) => wing(s, u))],
  [0.66, 0.88, (u) => [both(limb(out([[0.052, 0.775, 0, 0.034], [0.08, 0.835, -0.055, 0.028], [0.1, 0.905, -0.075, 0.02], [0.09, 0.965, -0.05, 0.011]], u))), both(pull([0.09, 0.695, -0.02], from([0.09, 0.695, -0.02], [0.175, 0.71, -0.09], u), 0.034, { side: [0, 1, 0], tip: 0.25 }))]],      // horns
];
// A wing is a stub that is drawn up, flattened between finger and thumb, and only then pulled out into fingers with a skin between them.
function wing(s, u) {
  const S = [s * 0.08, 0.38, -0.08], at = (p) => from(S, p, u), W = at([s * 0.27, 0.74, -0.13]), T = [[s * 0.52, 0.69, -0.1], [s * 0.51, 0.47, -0.11], [s * 0.38, 0.31, -0.13]].map((p) => p.map((v, i) => mix(W[i], v, sm(0.15, 1, u)))), R = at([s * 0.09, 0.27, -0.12]), t = mix(0.045, 0.0165, u), all = [...T, R], fat = 1 + 0.8 * (1 - u), web = [];
  for (let i = 0; i + 1 < all.length; i++) { const a = all[i], b = all[i + 1], m = a.map((v, j) => mix((v + b[j]) / 2, W[j], 0.22 * u)); m[2] -= 0.03 * u; if (u > 0.12) web.push(tri(W, a, m, t), tri(W, m, b, t)); }
  return join(0.03, limb([[...S, 0.045 * fat], [...at([s * 0.2, 0.52, -0.17]), 0.036 * fat], [...W, 0.031 * fat]]), T.map((p) => limb([[...W, 0.026 * fat], [...W.map((v, i) => mix(v, p[i], 0.5) + (i === 1 ? 0.03 * u : 0)), 0.02 * fat], [...p, 0.013 * fat]])), web);
}
// Where the fingers go in while it is s of the way, and the thumb on the other side: always where something is being made.
const GRIPS = [[0, [0.2, 0.2, 0.17], [-0.22, 0.24, 0.08]], [0.1, [0.13, 0.42, 0.1], [-0.14, 0.4, 0.06]], [0.2, [0.11, 0.5, 0.08], [-0.13, 0.46, 0.05]], [0.3, [0.1, 0.66, 0.09], [-0.1, 0.6, 0.07]], [0.4, [0.08, 0.72, 0.17], [-0.08, 0.66, 0.17]], [0.5, [0.17, 0.2, 0.14], [-0.17, 0.26, 0.13]], [0.6, [0.3, 0.6, -0.06], [-0.3, 0.6, -0.06]], [0.7, [0.42, 0.6, -0.08], [-0.42, 0.6, -0.08]], [0.8, [0.1, 0.84, 0], [-0.1, 0.84, 0]], [0.9, [0.3, 0.1, 0.05], [-0.16, 0.14, 0.12]]];
const TIP = 0.085, volume = (f, step = 0.03) => { let n = 0; for (let x = BOX[0]; x < BOX[3]; x += step) for (let y = 0.005; y < BOX[4]; y += step) for (let z = BOX[2]; z < BOX[5]; z += step) if (f(x, y, z) < 0) n++; return n * step ** 3; };
const other = ([x, y, z]) => [-x * 0.9, y - 0.05, z + 0.03];
// s: how far it is, 0 to 1. hold: how deep the fingers are in it. turned: they have it from the other side.
function formed(s, hold, turned, all) {
  const made = PARTS.filter(([a]) => s > a).map(([a, b, f]) => f(sm(a, b, s))).flat(2), k = mix(0.09, 0.022, s), low = sm(0, 0.6, s);
  const body = (fat) => join(k, ball(0, mix(0.125, 0.2, low) * mix(fat, 1, low), -0.04 * low, 0.155 * fat * mix(1.4, 1, low), 0.18 * fat * mix(0.84, 1, low), 0.16 * fat * mix(1.14, 1, low)), ball(mix(0.05, 0, low), mix(0.15, 0.32, low), 0.01, 0.13 * fat, 0.125 * fat * mix(0.95, 1, low), 0.12 * fat), made);
  let a = 0.9, b = 1.9; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (volume(body(m)) < all) a = m; else b = m; } const f = body((a + b) / 2), raw = (1 - sm(0, 0.5, s)) * 0.05, rough = 0.012 * (1 - s) + 0.004;
  const prints = GRIPS.filter(([t]) => t <= s + 1e-6).flatMap(([t, p, q]) => { const age = (s - t) * 10, deep = age < 0.5 ? mix(0.012, 0.055, hold) : 0.012 * Math.max(0, 1 - age / 4); const now = age < 0.5 && turned; return [[...(now ? other(p) : p), TIP * 0.9, deep], [...(now ? other(q) : q), TIP * 1.15, deep * 0.85]]; });
  return (x, y, z, most) => { let d = f(x, y, z, most); if (d > 0.1) return d; d += rough * noise3(x * 6, y * 6, z * 6, 9) + raw * noise3(x * 4.3 + 1, y * 4.3 + 5, z * 4.3, 7); for (const [p, q, r, w, deep] of prints) { const l = hypot(x - p, y - q, z - r) / w; if (l < 1.5) d += deep * (l < 1 ? (1 - l * l) ** 2 : 0) - deep * 0.16 * (l > 0.8 ? sm(0.8, 1.05, l) * sm(1.5, 1.05, l) : 0); } return d; };
}
// At the end it is the dragon of the title, all of it of the same raw clay. Just before that it has no scales yet, nor the spines on its back.
const pieces = unsculpted(() => drake({ coat: RAW, belly: RAW })), last = []; pieces.updateMatrixWorld(true); pieces.traverse((o) => { if (o.clay) last.push(o.clay); });
const ALL = volume((x, y, z) => { let d = 9; for (const { f, bounds: b } of last) if (x > b[0] && y > b[1] && z > b[2] && x < b[3] && y < b[4] && z < b[5]) d = Math.min(d, f(x, y, z)); return d; });
const LAID = [1, 6, 7], dragon = (bare) => figure((P) => { last.forEach(({ f, bounds }, i) => { if (!bare || !LAID.includes(i)) P.add(RAW, bounds, f, { melt: 0, detail: 64 }); }); P.eyes([0.074, 0.75, 0.1], [0.021, 0.021, 0.026], 0x8a4f39); });
// The rows of the sheet, n of them (kneading.js), from the lump to the dragon.
const TURN = 0.3, lumped = (hold, turned) => formed(0, hold, turned, ALL), sculpted = (f, box) => figure((P) => P.add(RAW, box, f, { detail: 60, melt: 0 }));
const ofDragon = () => (i, hold, turned) => (i >= ROWS - 2 ? dragon(i < ROWS - 1) : sculpted(formed(i / (ROWS - 2), hold, turned, ALL), BOX));
// Nothing is painted yet: whatever colours it has are all of the one clay. Only its eyes are a little darker, as holes are.
function raw(o) {
  const c = new THREE.Color(RAW); o.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.color; if (!a) return; m.geometry = m.geometry.clone(); const b = a.clone(); for (let i = 0; i < b.count; i++) b.setXYZ(i, c.r, c.g, c.b); m.geometry.setAttribute('color', b); }); tint(o, RAW);
}
// Everybody else who stands about on the title is roughed out (roughed.js). turn: how they are turned to be known best. Each has as much clay in it as the lump, unless it would then be too big for the board.
const ACROSS = 0.66, UP = 1.12;
function ofAnybody({ name, letter, turn }) {
  const o = new THREE.Group(), by = new THREE.Group(), box = new THREE.Box3(), it = build({ kind: 'creature', name, letter, color: 7, level: 1 }); raw(it); by.add(it); o.add(by); by.rotation.y = turn - TURN;
  const size = (v) => { by.position.set(0, 0, 0); by.scale.setScalar(v); o.updateMatrixWorld(true); box.setFromObject(o, true); by.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); return box.getSize(new THREE.Vector3()); };
  const s = size(1), most = Math.min((2 * ACROSS) / Math.max(s.x, s.z), UP / s.y); size(most); const clay = clayIn(o), now = most * Math.min(1, Math.cbrt(ALL / clay)); size(now); o.updateMatrixWorld(true);
  const r = roughed(o, lumped(0, false), ROWS - 1, TURN); said.push(`${name}: ${now.toFixed(2)} times its size, clay ${r.clay.map((v) => v.toFixed(3)).join(' to ')}`);
  return (i, hold, turned) => (i === ROWS - 1 ? o : i ? sculpted(r.form(i, hold, turned), ROOM) : sculpted(lumped(hold, turned), BOX));
}
const said = [], clayIn = (o) => filled(o).reduce((a, b) => a + b, 0) * 0.0125 ** 3;
const MODELS = { dragon: ofDragon, ...Object.fromEntries([['minotaur', 'H', 0.3], ['mumak', 'q', 0.65], ['dwarf', 'h', 0.3], ['white unicorn', 'u', 0.75], ['kitten', 'f', 0.32], ['little dog', 'd', -0.45], ['gnome', 'G', 0.25], ['newt', ':', 0.8], ['cockatrice', 'c', 0.6], ['floating eye', 'e', 0.15], ['grid bug', 'x', 0.4]].map(([name, letter, turn]) => [name.split(' ').at(-1), () => ofAnybody({ name, letter, turn })])) };

// ---- the picture ----
const asked = new URLSearchParams(location.search), Z = 13, WIDE = 1680, HIGH = 1260, VIEW = { x: 0, y: BENCH + 1.2, z: Z, yaw: 0, tilt: 0.24, far: 14, lens: Math.tan((15 * Math.PI) / 180) }, note = document.getElementById('note');
const room = { x0: -17.5, x1: 17.5, y0: 0, y1: 40, z0: 0, z1: 42, things: [{ make: 'table', x: 0, y: 0, z: Z + 0.4, w: 24, d: 5, turn: 0, size: 1, walls: [] }, { make: 'board', x: 0, y: BENCH, z: Z, w: 2.9, d: 2.3, turn: 0.05, size: 1, walls: [] }] };
class Close extends TitleSet { view() { return VIEW; } }
const stage = new Stage(document.getElementById('view')), title = new Close(stage), g = new THREE.Group(); title.sun.set(-1, 1.25, 0.95).normalize(); stage.calm = true; title.furnish(room, 60); title.show(); stage.lens.set({ focus: 0.5, band: 0.45, blur: 1.6, vignette: 0 });
g.position.set(0, BENCH + 0.225, Z); g.scale.setScalar(1.55); g.rotation.y = 0.3; title.root.add(g);
while (title.set.missing || title.now.letters || title.veiled) await new Promise((r) => setTimeout(r, 100));
title.shadows.show = () => {}; title.root.traverse((o) => { if (o.position.y > 50) o.visible = false; }); for (const o of title.root.children) if (o !== g && o !== title.now.g) o.visible = false;      // no name and nobody at the window: nothing else is to move here
stage.renderer.setPixelRatio(1); stage.renderer.setSize(WIDE, HIGH, false); stage.camera.aspect = WIDE / HIGH; stage.lens.setSize(); stage.set.key.shadow.normalBias = 0.008; stage.stale = true;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let row = null; const pose = (i, hold = 0, turned = false) => { g.clear(); const o = row(i, hold, turned); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.add(o); stage.stale = true; stage.tick(0.1); stage.tick(0.1); return stage.still(); };
// The sheet: a row for each step, and in each row what the fingers do. CUT: the part of the picture that it is of, which has to have all in it that changes. It is WIDE / CUT[2] times as wide as that (index.html).
const CUT = [560, 410, 560, 560], SIZE = 480, made = {}, blob = (c, q) => new Promise((ok) => c.toBlob(ok, 'image/webp', q)), wanted = asked.get('of')?.split(',') || Object.keys(MODELS);
for (const name of wanted) {
  row = MODELS[name](); const sheet = canvas(SIZE * HOLDS.length, SIZE * ROWS), x = sheet.getContext('2d'); x.imageSmoothingQuality = 'high'; note.textContent = `Sculpting: ${name}`;
  for (let i = 0; i < ROWS; i++) for (const [j, [hold, turned]] of HOLDS.entries()) {
    if (i >= ROWS - 2 && j) { x.drawImage(sheet, 0, i * SIZE, SIZE, SIZE, j * SIZE, i * SIZE, SIZE, SIZE); continue; }      // by now nobody has hold of it
    const c = pose(i, hold, turned); x.drawImage(c, ...CUT, j * SIZE, i * SIZE, SIZE, SIZE); await new Promise((r) => setTimeout(r));
    if (name === 'dragon' && !i && !j) { const small = canvas(1080, 810), y = small.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 1080, 810); made['first.webp'] = await blob(small, 0.66); }
  }
  made[`${name}.webp`] = await blob(sheet, 0.72);
}
note.textContent = [...said, ...Object.entries(made).map(([n, b]) => `${n}: ${Math.round(b.size / 1000)} KB`)].join(', ');
if (!asked.has('keep')) { for (const [n, body] of Object.entries(made)) await fetch(`/card-art/${n}`, { method: 'POST', body }); if (!asked.has('of')) await fetch('/card-art/done', { method: 'POST' }); } document.title = 'Done';
