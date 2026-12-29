// How the hero looks over what lies underfoot, for trying it in the real page:
//   const u = await import('/test/browser-underfoot.js'); await u.start(); await u.sheet();
// sheet() shows a few moments of each kind of thing side by side. It only paints them: the game knows nothing of it.
import * as d from './browser-debug.js';
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms));
export const object = (name, cls, color = 7, more = {}) => ({ kind: 'object', name, cls, color, pile: false, ...more }), body = (kind, name, letter, color) => ({ kind, name, letter, color });
export const THINGS = [object('long sword', 'weapon', 6), object('plate mail', 'armor', 6), object('scroll of light', 'scroll', 15), object('potion of water', 'potion', 4), object('chest', 'tool', 3), object('gold piece', 'coin', 11), object('apple', 'food', 1), object('wand of light', 'wand', 6), object('diamond', 'gem', 15), object('brass lantern', 'tool', 11), object('boulder', 'rock', 7), body('corpse', 'jackal', 'd', 3), body('statue', 'gnome', 'G', 7), object('spellbook of light', 'spellbook', 4, { pile: true })];

export async function start(options) { await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none', ...options }); await nap(1500); }
// `times` are seconds after the thing appears. 1.1 is when the hero turns to it, and 2 when the first gesture begins.
export async function sheet(list = THINGS, { times = [1.9, 2.4, 2.9, 3.3], zoom = 0.6, size = 220, wide = 2, gear } = {}) {
  const { stage: s, terrain, actors, state, shelf } = g(), me = state.hero, cell = state.cell(me.x, me.y), cv = document.createElement('canvas'), src = s.renderer.domElement, hidden = s.hidden, was = [s.zoom, actors.gear];
  cv.width = size * times.length * wide; cv.height = size * Math.ceil(list.length / wide); const c = cv.getContext('2d'); c.font = '15px sans-serif'; c.fillStyle = '#fff';
  s.hidden = () => true; s.zoom = zoom; if (gear) actors.step([{ do: 'gear', gear: { ...actors.gear, ...gear } }], true); await nap(gear ? 1500 : 0);      // the clock is turned by hand
  for (const [i, thing] of list.entries()) {
    await shelf.want(thing); terrain.set({ ...cell, thing: null }); for (let k = 0; k < 8; k++) s.tick(1 / 12); terrain.set({ ...cell, thing }); let n = 0;
    for (let t = 1 / 12; n < times.length; t += 1 / 12) {
      s.tick(1 / 12); if (t < times[n] - 1e-6) continue; s.dirty = true; s.tick(1e-4);
      const b = src.getBoundingClientRect(), r = src.width / b.width, p = s.pointOf(me.x, me.y), h = 300 * r, x = ((i % wide) * times.length + n++) * size, y = Math.floor(i / wide) * size;
      c.drawImage(src, (p.x - b.left) * r - h / 2, (p.y - b.top) * r - h * 0.6, h, h, x, y, size, size); if (n === 1) c.fillText(thing.name, x + 6, y + 18);
    }
  }
  terrain.set(cell); [s.zoom] = was; if (gear) actors.step([{ do: 'gear', gear: was[1] }], true); s.hidden = hidden;
  let im = document.getElementById('sheet'); if (!im) { im = document.createElement('img'); im.id = 'sheet'; im.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100vw;height:100vh;object-fit:contain;background:#000'; im.onclick = () => im.remove(); document.body.append(im); }
  im.src = cv.toDataURL(); await im.decode(); return [cv.width, cv.height];
}
