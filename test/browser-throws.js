// Has things thrown about and lays the poses side by side, to check the animation by eye: await import('/test/browser-throws.js').
// each([['rock', 'floor'], ['potion of water', 'floor'], ['rock', 'hit']]) has the hero throw one after another, one row for each.
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), HERO_KEY = () => [...window.clayhack.actors.all.values()].find((a) => a.who.hero);
export const THINGS = { rock: ['rock', 'rock', 7, 10], potion: ['ruby', 'potion', 1, 20], blue: ['brilliant blue', 'potion', 12, 20], dagger: ['dagger', 'weapon', 6, 10], arrow: ['arrow', 'weapon', 6, 1], egg: ['egg', 'food', 15, 1], pie: ['cream pie', 'food', 15, 10], apple: ['apple', 'food', 1, 2], ball: ['heavy iron ball', 'ball', 6, 480], venom: ['acid venom', 'venom', 2, 1], gold: ['gold piece', 'coin', 11, 1] };
// incoming: whoever stands there throws it at the hero.
// what: { thing, to: how far off, dx, dy, end: 'floor' | 'hit' | 'broke' | 'broke hit', foe, shot }. Returns the steps as the director would tell them.
export function steps({ thing, far = 4, dx = 1, dy = 0, end = 'floor', shot = false, foe = null, incoming = false }) {
  const { terrain } = window.clayhack, me = HERO_KEY(), at = (n) => ({ x: me.to.x + dx * n, y: me.to.y + dy * n }), [name, cls, color, heft] = THINGS[thing], t = { kind: 'object', name, cls, color, heft }, there = at(far), hit = /hit|broke/.test(end) ? { ...there, target: /hit/.test(end) ? foe : null, broke: /broke/.test(end) } : null, lands = /broke/.test(end) ? null : there;
  if (incoming) return [[{ do: 'throw', thing: t, by: foe, shot, path: Array.from({ length: far - 1 }, (_, i) => at(far - 1 - i)), hit: { x: me.to.x, y: me.to.y, target: me.who.key, broke: /broke/.test(end) }, lands: null, on: null }], [{ do: 'hurt', key: me.who.key }]];
  const path = Array.from({ length: Math.max(0, far - (hit ? 1 : 0)) }, (_, i) => at(i + 1)), cue = [{ do: 'throw', thing: t, by: me.who.key, shot, path, hit, lands, on: null }], cell = terrain.known.get(there.y * 80 + there.x);
  return lands ? [cue, [{ do: 'cell', cell: { ...cell, ...there, thing: t }, landed: { dx, dy }, ends: true }]] : [cue];
}
// every: which poses are shown. from: the first of them. close: how much of the width of the page is in a picture, whose middle is where the thing ends, or `back` squares short of it.
export async function sheet(list, { every = 1, from = 1, n = 12, cols = 6, w = 300, h = 200, close = 0.3, back = 0, up = 0.2 } = {}) {
  const { stage, actors } = window.clayhack, src = stage.renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d'), rows = Math.ceil(n / cols); c.width = cols * w; c.height = rows * list.length * h; document.getElementById('sheet')?.remove(); let foe = window.foe || 9500;
  const { monsters } = await import('/src/engine/glyphs.js');
  for (const [row, what] of list.entries()) {
    let key = null; const me = HERO_KEY(), far = what.far ?? 4, dx = what.dx ?? 1, dy = what.dy ?? 0, end = { x: me.to.x + dx * far, y: me.to.y + dy * far };
    if (/hit/.test(what.end || '')) { const m = monsters.find((q) => q.name === (what.who || 'hill orc')); key = window.foe = ++foe; actors.play([[{ do: 'enter', who: { ...m, key, id: key, ...end } }]]); await nap(1800); }
    const cues = steps({ ...what, foe: key }); actors.missiles.ready(cues[0][0]); await nap(900); let t = actors.now; actors.play(cues);
    const mid = stage.at.clone().set((what.incoming ? me.to.x : end.x) - dx * back, up, (what.incoming ? me.to.y : end.y) - dy * back).project(stage.camera), X = (mid.x + 1) / 2 * src.width, Y = (1 - mid.y) / 2 * src.height;
    for (let i = 1, at = 0; at < n; i++) { t += 1 / 12; for (const f of stage.onPose) f(t); if (i < from || (i - from) % every) continue; stage.renderer.shadowMap.needsUpdate = true; stage.lens.render(i); const s = src.width * close, px = (at % cols) * w, py = (row * rows + Math.floor(at / cols)) * h; g.drawImage(src, X - s / 2, Y - s * h / w / 2, s, s * h / w, px, py, w, h); g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(`${at ? '' : `${what.thing} `}${i}`, px + 6, py + 15); at++; }
    if (key) actors.play([[{ do: 'exit', key }]]);
  }
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;z-index:99;background:#000'; c.id = 'sheet'; document.body.append(c); return 'ok';
}
// A floor with nothing on it, big enough to throw across. Only the view knows of it.
export async function floor() {
  const { actors } = window.clayhack, me = HERO_KEY(), cells = []; for (let y = 1; y < 14; y++) for (let x = 18; x < 38; x++) { const side = x === 18 || x === 37, end = y === 1 || y === 13; cells.push({ do: 'cell', cell: { x, y, terrain: { sym: end ? 'S_hwall' : side ? 'S_vwall' : 'S_room', color: 7 }, thing: null, stood: false } }); }
  actors.play([[{ do: 'reset', place: `floor${Math.random()}` }], cells, [{ do: 'enter', who: { ...me.who, x: 24, y: 7 } }]]); actors.finish(); await nap(3500);
}
