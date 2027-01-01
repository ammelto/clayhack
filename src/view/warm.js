// Has the graphics card get to know things before they are seen. The first time anything is drawn it is slow: its shader is made, its points go over, and the card settles how it will draw the two together. With a
// whole room of new things that is half a second in which nothing moves, right as it is shown. Here it is done beforehand, a little between one picture and the next, by drawing one corner of each thing where
// nobody sees it. What a shader looks like goes by the lamps in the scene and by what it is drawn into, so both have to be as they will be: target() makes something like the buffer that the lens has.
import * as THREE from 'three';

const APART = 31, MUCH = 1.2e6, LONG = 5;      // APART: the layer that is only for this. MUCH: how many bytes go over in one go. LONG: how many milliseconds at the most, unless one thing alone takes longer
const known = new WeakMap(), eye = new THREE.PerspectiveCamera(), front = new THREE.PerspectiveCamera(); eye.layers.set(APART);
const of = (r) => { let k = known.get(r); if (!k) known.set(r, (k = { shapes: new WeakSet(), ways: new WeakSet(), scenes: new WeakMap() })); return k; };
// Until the next picture has been drawn. A page that nobody looks at draws none, so it does not wait for ever.
export const turn = () => new Promise((ok) => { if (!globalThis.requestAnimationFrame) { setTimeout(ok); return; } let on = true; const go = () => { if (on) { on = false; ok(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); });
// Something small to draw into that is to the card what the lens draws the scene into (lens.js).
let small = null; export const target = () => (small ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));

const list = (m) => (Array.isArray(m.material) ? m.material : [m.material]), bytes = (g) => Object.values(g.attributes).reduce((n, a) => n + (a.array?.byteLength || a.data?.array.byteLength || 0), g.index?.array.byteLength || 0);
// Draws the first corner of each of these, by themselves, but in the light of the whole scene.
// shade: with their shadows too, which have shaders of their own. The shadows in the scene are gone after that, and are drawn anew.
function draw(r, scene, meshes, into, shade) {
  const back = [], set = (o, k, v) => { const was = o[k]; if (was !== v) { back.push(() => { o[k] = was; }); o[k] = v; } }, had = r.getRenderTarget(), { shadowMap } = r;
  for (const m of meshes) {
    const g = m.geometry, { start, count } = g.drawRange; for (let o = m; o; o = o.parent) set(o, 'visible', true); set(m.layers, 'mask', 1 << APART); set(m, 'frustumCulled', false); if (m.isInstancedMesh) set(m, 'count', 1);
    if (!Array.isArray(m.material)) { g.setDrawRange(0, 3); back.push(() => g.setDrawRange(start, count)); }
  }
  scene.traverseVisible((l) => { if (l.isLight) set(l.layers, 'mask', l.layers.mask | (1 << APART)); }); set(shadowMap, 'autoUpdate', false); set(shadowMap, 'needsUpdate', shade);
  if (shade) scene.traverseVisible((l) => { if (l.isLight && l.castShadow) { l.shadow.needsUpdate = true; back.push(() => { l.shadow.needsUpdate = true; }); } });
  try { r.setRenderTarget(into); r.render(scene, eye); } finally { r.setRenderTarget(had); for (const f of back.reverse()) f(); }
}

// What of a mesh decides which shader it gets, besides its lamps.
const kind = (m, k) => `${k.uuid}|${m.isInstancedMesh ? (m.instanceColor ? 2 : 1) : 0}|${+m.receiveShadow}`;
// And which one its shadow gets.
const cast = (m, k) => `shadow|${m.isInstancedMesh ? (m.instanceColor ? 2 : 1) : 0}|${k.shadowSide ?? k.side}|${k.alphaTest > 0 ? k.uuid : ''}`;
// Whether the card knows this mesh already, so that it can be shown at once.
export const knows = (r, m) => of(r).shapes.has(m.geometry);
// Everything in the scene, or only in `root`, that this renderer has not drawn yet, whether it is visible now or not. into: null for what is drawn straight on the canvas. over(): whether nobody wants it any more. shadows: also what draws their shadows. Only for a scene that is not on the screen.
// It resolves when all of it is known, with how many things were new. now: all in one go, for when nothing on the page moves.
export async function warm(r, scene, { root = scene, into = target(), over = () => false, now = false, shadows = false } = {}) {
  const { shapes, ways, scenes } = of(r), all = []; let t = performance.now(); const rest = async () => { await turn(); t = performance.now(); return over(); };
  root.traverse((m) => { if ((m.isMesh || m.isPoints || m.isLine) && m.geometry && m.material) all.push(m); });
  let lamps = `${into ? 1 : 0}`; scene.traverseVisible((l) => { if (l.isLight) lamps += `${l.type}${+l.castShadow}`; }); let asked = scenes.get(scene); if (asked?.lamps !== lamps) { scenes.set(scene, (asked = new Map())); asked.lamps = lamps; }      // with other lamps they are other shaders
  // First the shaders, of which the browser makes several at a time while the page goes on.
  for (const m of all) for (const k of list(m)) {
    const id = kind(m, k); if (asked.has(id)) continue; const had = r.getRenderTarget(); r.setRenderTarget(into); try { r.compile(m, front, scene); } finally { r.setRenderTarget(had); }
    asked.set(id, r.properties.get(k).currentProgram); if (!now && performance.now() - t > LONG && (await rest())) return 0;
  }
  for (const p of new Set(asked.values())) while (p && !ways.has(p) && !p.isReady()) if (await rest()) return 0;
  // Then everything is drawn: no more than one new shader at a time, and not too many points.
  let some = [], size = 0, fresh = false, shade = false, n = 0; const go = () => { if (some.length) draw(r, scene, some, into, shade); some = []; size = 0; fresh = shade = false; };
  for (const m of all) {
    const way = list(m).map((k) => asked.get(kind(m, k))).filter((p) => p && !ways.has(p)), old = shapes.has(m.geometry), dark = shadows && m.castShadow ? list(m).map((k) => cast(m, k)).filter((id) => !asked.has(id)) : []; if (old && !way.length && !dark.length) continue; if (!old) size += bytes(m.geometry); shapes.add(m.geometry); for (const p of way) { ways.add(p); fresh = true; } for (const id of dark) { asked.set(id, null); fresh = shade = true; } some.push(m); n++;
    if (!now && (fresh || size > MUCH)) { go(); if (await rest()) return n; }
  } go(); return n;
}
