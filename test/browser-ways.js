// The arrows that show the ways while NetHack asks for one (view/ways.js), for trying them in the real page: const w = await import('/test/browser-ways.js'); await w.start(['newt', 'hill orc']); await w.ask();
import * as d from './browser-debug.js';
const g = () => window.clayhack; export const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export async function calm() { for (let i = 0; i < 40; i++) { const ask = g().session?.ask; if (ask?.kind === 'command') return; if (ask) { g().session.answer({ key: '\x1b', text: null, picks: null, name: null }); g().dialogs.close(); } await nap(60); } }
// around: who stands about, asleep.
export async function start(around = [], options = {}, scheme = 'clayhack') { await d.start({ role: 'Ranger', race: 'elf', gender: 'female', align: 'chaotic', pettype: 'none', ...options }); await nap(1500); await calm(); for (const m of around) await d.make(`sleeping ${m}`); g().settings.set('controls', scheme); await nap(1200); }
// Something that wants a way: f fires.
export async function ask(k = 'f') { await calm(); g().session.answer({ key: k }); for (let i = 0; i < 60 && g().session.ask?.kind !== 'key'; i++) await nap(30); await nap(900); return g().session.ask?.query; }
// Where an arrow is in the window, by its way on the map (0 is up, and then clockwise).
export function spot(way) { const { actors, stage } = g(), a = actors.ways.arrows[way], p = a.all.getWorldPosition(a.all.position.clone()).project(stage.camera), b = stage.renderer.domElement.getBoundingClientRect(); return [Math.round(b.left + ((p.x + 1) / 2) * b.width), Math.round(b.top + ((1 - p.y) / 2) * b.height)]; }
// Turns the clock of the stage by hand, so that nothing depends on how fast the page is drawn.
export async function turn(seconds) { const { stage } = g(); for (let t = 0; t < seconds; t += 1 / 24) { stage.tick(1 / 24); if (Math.round(t * 24) % 8 === 0) await nap(0); } stage.dirty = true; stage.tick(0.0001); }
// Goes as near as it gets (close = 1), or back to the usual distance.
export async function near(on, angle = 0) { const { stage } = g(); stage.goes(on); stage.dial.set(on ? 0.33 : 1); stage.angle = stage.angleGoal = angle; await turn(1.2); return [stage.close, stage.slope, stage.angle, stage.dial.z]; }
const solid = (o) => { if (!o.isMesh || o.material?.transparent || o.material?.visible === false) return false; for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
// Of each arrow: where its corners are in the window, whether that is clear of the window's edges and of all that lies over the picture (whole), how much of it can be pointed at (mine: the share of its dots that hit() says are this arrow), and how much nothing in the dungeon hides (seen).
export function reach() {
  const { actors, stage } = g(), W = actors.ways, c = stage.renderer.domElement, b = c.getBoundingClientRect(), out = [];
  for (const a of W.arrows) { if (!a.all.visible) { out.push(null); continue; } a.all.updateWorldMatrix(true, true); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.body.traverse((o) => { if (!o.isMesh || !o.parent.visible) return; const p = o.geometry.attributes.position, v = a.all.position.clone(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(stage.camera); const X = b.left + ((v.x + 1) / 2) * b.width, Y = b.top + ((1 - v.y) / 2) * b.height; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } });
    const covers = W.covers(), whole = x0 >= b.left && y0 >= b.top && x1 <= b.right && y1 <= b.bottom && !covers.some((r) => r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0); let any = 0, mine = 0, seen = 0, by = '';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const X = x0 + ((i + 0.5) / 5) * (x1 - x0), Y = y0 + ((j + 0.5) / 5) * (y1 - y0), ray = stage.rayAt(X, Y), h = ray.intersectObject(a.body, true)[0]; if (!h) continue; any++; if (W.hit(X, Y) === a.way) mine++;
      ray.far = h.distance; const k = ray.intersectObjects(stage.scene.children.filter((o) => o !== W.root && o.visible), true).find((f) => solid(f.object)); if (!k) seen++; else by = `${(k.point.x - W.root.position.x).toFixed(2)}, ${k.point.y.toFixed(2)}, ${(k.point.z - W.root.position.z).toFixed(2)}`;
    }
    out.push({ way: a.way, box: [x0, y0, x1, y1].map(Math.round), whole, mine: any ? +(mine / any).toFixed(2) : 0, seen: any ? +(seen / any).toFixed(2) : 0, by, out: a.all.position.toArray().map((n) => +n.toFixed(2)) });
  }
  return out;
}
// Every way the camera can stand, one after the other: what is wrong with any of the arrows, and the smallest that there was.
export async function round({ zooms = [0.33, 0.45, 0.6, 1, 2.2], turns = 8, tips = [0] } = {}) {
  const { stage, actors } = g(), wrong = [], small = {}; let slow = 0; for (const z of zooms) for (const tip of tips) for (let i = 0; i < turns; i++) {
    stage.goes(z < 0.45); stage.dial.set(z); stage.angle = stage.angleGoal = (i * 2 * Math.PI) / turns + 0.1; stage.tip = stage.tipGoal = tip; await turn(0.25); await nap(0); const all = reach(), shown = all.filter(Boolean); if (shown.length < actors.ways.asked().ways.length) wrong.push(`${z} ${i} ${tip}: only ${shown.length}`);
    for (const r of shown) { if (!r.whole || r.mine < 0.9 || r.seen < 0.97) wrong.push(`${z} ${i} ${tip} way ${r.way}: ${r.whole ? '' : 'cut off '}${r.mine} ${r.seen} at ${r.box}, itself at ${r.out}, hidden by what is at ${r.by}`); small[z] = Math.min(small[z] ?? 999, r.box[2] - r.box[0]); }
    const h = g().state.hero, t = performance.now(); if (h) actors.ways.pose({ x: h.x, y: h.y }, null); slow = Math.max(slow, performance.now() - t);
  } return { wrong, small, slow };
}
