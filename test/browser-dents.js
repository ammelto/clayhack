// Fights to the death, laid side by side to check by eye that blows land where the dents are and that the body stays the same:
//   const d = await import('/test/browser-dents.js'); await d.start(); await d.sheet([['hill orc', 'long sword'], ['jackal', 'mace', 2]]);
// Each row: the blow as it comes, a few blows later, the fall, and the corpse. [who, weapon, blows, corpse or not]
import * as d from './browser-debug.js';
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms));
export async function start(options) { await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none', ...options }); await nap(1500); }
export async function sheet(list, { w = 190, h = 190, zoom = 0.6, close = 330, on = 0.7 } = {}) {
  const { monsters } = await import('/src/engine/glyphs.js'), { stage: s, terrain, actors, state, shelf } = g(), me = state.hero, { x, y } = me, was = actors.gear, cv = document.createElement('canvas'), c = cv.getContext('2d'), src = s.renderer.domElement, COLS = 10, before = [s.hidden, s.zoom]; document.getElementById('sheet')?.remove(); cv.width = COLS * w; cv.height = list.length * h; s.hidden = () => true; s.zoom = zoom;
  const cell = { ...state.cell(x, y), x: x + 1, thing: null, stood: true };
  for (const [row, [name, weapon, blows = 3, left = true]] of list.entries()) {
    const m = monsters.find((q) => q.name === name), key = 9000 + row, spec = { name: m.name, letter: m.letter, color: m.color }, tool = weapon && { kind: 'object', name: weapon, cls: 'weapon', color: 6 }; await shelf.want({ kind: 'creature', ...spec }); await shelf.want({ kind: 'corpse', ...spec }); if (tool) await shelf.want(tool); let col = 0;
    const tick = (n = 1) => { for (let i = 0; i < n; i++) s.tick(1 / 12); }, shoot = (label) => { s.dirty = true; s.tick(1e-5); const b = src.getBoundingClientRect(), r = src.width / b.width, p = s.pointOf(x + on, y), k = close * r; c.drawImage(src, (p.x - b.left) * r - k / 2, (p.y - b.top) * r - k * 0.55, k, k, col++ * w, row * h, w, h); c.fillStyle = '#fff'; c.font = '12px sans-serif'; c.fillText(label, (col - 1) * w + 5, row * h + 14); };
    actors.play([[{ do: 'gear', gear: { ...was, worn: { ...was.worn, weapon: tool || undefined } } }, { do: 'cell', cell }, { do: 'enter', who: { ...m, key, id: key, x: x + 1, y } }]]); tick(14);
    const hit = () => actors.play([[{ do: 'attack', key: 1, target: key, hit: true }]]); hit(); tick(4); shoot(`${name}, ${weapon || 'fists'}`); tick(2); shoot('lands'); tick(7); shoot('after 1'); for (let i = 1; i < blows; i++) { hit(); tick(13); } shoot(`after ${blows}`);
    actors.play([[{ do: 'cell', cell: { ...cell, stood: undefined, thing: left ? { kind: 'corpse', ...spec, size: m.size } : null } }, { do: 'die', key }]]); for (let i = 0; i < 5; i++) { tick(i ? 1 : 2); shoot(`falls ${i + 1}`); } tick(5); shoot(left ? 'corpse' : 'gone'); actors.play([[{ do: 'cell', cell }]]); tick(2);
  }
  actors.play([[{ do: 'gear', gear: was }]]); [s.hidden, s.zoom] = before; cv.id = 'sheet'; cv.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100vw;height:100vh;object-fit:contain;background:#000'; document.body.append(cv); return [cv.width, cv.height];
}
