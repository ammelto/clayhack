// The hero picking things up, pose by pose, in the real page:
//   const p = await import('/test/browser-pocket.js'); await p.start(); await p.sheet(['apple'], ['long sword', 'potion of water', 'gold piece']);
// Each list is one time of picking up, and one row. sheet() only paints them: the game knows nothing of it.
import { THINGS, object, start } from './browser-underfoot.js';
export { start };
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms)), named = (n) => (typeof n === 'string' ? THINGS.find((t) => t.name === n) || object(n, 'tool') : n);
export async function sheet(...rows) {
  const { stage: s, terrain, actors, state, shelf } = g(), me = state.hero, cell = state.cell(me.x, me.y), cv = document.createElement('canvas'), src = s.renderer.domElement, was = [s.zoom, s.hidden], all = 14, wide = 7, size = 260;
  cv.width = size * wide; cv.height = size * rows.length * all / wide; const c = cv.getContext('2d'); c.font = '15px sans-serif'; c.fillStyle = '#fff'; s.hidden = () => true; s.zoom = 0.6; const heard = [], cue = actors.onCue; actors.onCue = (e, h) => { if (/ed$/.test(e.do)) heard.push(e.do); cue(e, h); };
  for (const [j, row] of rows.entries()) {
    const things = row.map(named); for (const t of things) await shelf.want(t); terrain.set({ ...cell, thing: { ...things.at(-1), pile: things.length > 1 } }); for (let k = 0; k < 30; k++) s.tick(1 / 12);
    actors.play([[...things.map((thing) => ({ do: 'pickup', key: 1, x: me.x, y: me.y, thing })), { do: 'cell', cell: { ...cell, thing: null } }]]);
    for (let i = 0; i < all; i++) { s.tick(1 / 12); s.dirty = true; s.tick(1e-4); const b = src.getBoundingClientRect(), r = src.width / b.width, p = s.pointOf(me.x, me.y), h = 260 * r; c.drawImage(src, (p.x - b.left) * r - h / 2, (p.y - b.top) * r - h * 0.72, h, h, i % wide * size, (j * all / wide + Math.floor(i / wide)) * size, size, size); c.fillText(i + 1, i % wide * size + 6, (j * all / wide + Math.floor(i / wide)) * size + 18); }
  }
  actors.onCue = cue; terrain.set(cell); [s.zoom, s.hidden] = was; await nap(0);
  let im = document.getElementById('sheet'); if (!im) { im = document.createElement('img'); im.id = 'sheet'; im.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100vw;height:100vh;object-fit:contain;background:#000'; im.onclick = () => im.remove(); document.body.append(im); }
  im.src = cv.toDataURL(); await im.decode(); return heard;
}
