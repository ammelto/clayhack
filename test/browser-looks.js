// Goes to a level in debug mode, shows all of it and stands still, for looking at the art:
//   const l = await import('/test/browser-looks.js'); await l.go('5')
import * as d from './browser-debug.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export async function go(level, { zoom = 1, at } = {}) {
  const c = window.clayhack; if (!c.session?.ask) await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral' });
  const settle = async () => { for (let i = 0; i < 80 && !c.session.ask; i++) await nap(40); return c.session.ask; };
  await settle(); c.session.answer({ key: '\x16' }); await nap(60); await settle(); if (c.session.ask.kind === 'line') c.session.answer({ text: level }); await nap(120); await settle();
  for (let i = 0; i < 6 && c.session.ask.kind !== 'command'; i++) { c.session.answer({ key: '\x1b' }); c.dialogs.close(); await nap(100); await settle(); }
  c.session.answer({ key: '\x06' }); await nap(100); await settle(); c.dialogs.close(); if (at) c.stage.look(...at, true); c.stage.zoom = zoom; c.stage.dirty = true; await nap(3500);
  return { place: c.state.place, theme: c.terrain.theme.kind, edge: c.terrain.theme.edge, motif: c.terrain.theme.motif, ms: +c.stage.stats.ms.toFixed(1), draws: c.stage.renderer.info.render.calls, tris: c.stage.renderer.info.render.triangles, fires: c.stage.fires.size };
}
// Lays pools of something into the picture only, around the hero: pools({ S_lava: [-5, -3, 3, 5], S_pool: [2, -3, 4, 3] }), each [x, y, wide, deep].
export function pools(list) {
  const c = window.clayhack, { x, y } = c.state.hero;
  for (const [sym, [i, j, w, h]] of Object.entries(list)) for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) c.terrain.set({ x: x + i + a, y: y + j + b, terrain: { sym, color: 1 }, thing: null });
}
// Holds the clock, and moves it on by hand: run(2) is two seconds of it. film() does so pose by pose and lays the frames out side by side over the
// page, which is how to judge a movement: film({ n: 12, every: 1, at: [x, z], size: 220 }). `at` is a map square to cut the frames around, or a function of the frame's number that gives one. `clear()` takes them away.
let held = null;
export const hold = () => { const s = window.clayhack.stage; if (!held) { held = s.hidden; s.hidden = () => true; } };
export const free = () => { if (held) window.clayhack.stage.hidden = held; held = null; clear(); };
export const clear = () => document.getElementById('film')?.remove();
export function run(seconds) { hold(); for (let i = 0; i < Math.round(seconds * 12); i++) window.clayhack.stage.tick(1 / 12); }
export function film({ n = 12, every = 1, at, y = 0.3, size = 220, across = 5, each } = {}) {
  hold(); clear(); const { stage } = window.clayhack, from = stage.renderer.domElement, sheet = document.createElement('canvas'), k = from.width / from.clientWidth; sheet.id = 'film'; sheet.width = across * size; sheet.height = Math.ceil(n / across) * size; sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#000'; const g = sheet.getContext('2d');
  for (let i = 0; i < n; i++) {
    each?.(i); const [ax, az, ay = y] = (typeof at === 'function' ? at(i) : at) || [stage.at.x, stage.at.z]; for (let j = 0; j < every; j++) stage.tick(1 / 12); stage.dirty = true; stage.tick(0.0001); const p = stage.at.clone().set(ax, ay, az).project(stage.camera), x = (p.x + 1) / 2 * from.width, z = (1 - p.y) / 2 * from.height;
    g.drawImage(from, x - size * k / 2, z - size * k / 2, size * k, size * k, (i % across) * size, Math.floor(i / across) * size, size, size);
  }
  document.body.append(sheet); return n;
}
