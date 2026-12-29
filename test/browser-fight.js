// Acts out a made-up fight and lays the poses side by side, to check the animation by eye.
export async function sheet(rounds, { every = 1, n = 12, w = 300, h = 225 } = {}) {
  const { stage, actors } = window.clayhack, c = document.createElement('canvas'), cols = 6, g = c.getContext('2d'); c.width = cols * w; c.height = Math.ceil(n / cols) * h; let i = 0;
  actors.play(rounds);
  await new Promise((done) => { let t = actors.now; const src = stage.renderer.domElement; const shoot = () => { t += every / 12; stage.dirty = true; actors.pose(t); stage.renderer.shadowMap.needsUpdate = true; stage.lens.render(i); const s = Math.min(src.width, src.height * w / h) * 0.55; g.drawImage(src, (src.width - s) / 2, (src.height - s * h / w) / 2, s, s * h / w, (i % cols) * w, Math.floor(i / cols) * h, w, h); g.fillStyle = '#fff'; g.fillText(i + 1, (i % cols) * w + 6, Math.floor(i / cols) * h + 14); if (++i < n) shoot(); else done(); }; shoot(); });
  c.style.cssText = 'position:fixed;inset:0;width:100%;z-index:99;background:#000'; c.id = 'sheet'; document.body.append(c); return i;
}
// One row for each blow, six poses along it: rows([['jackal'], ['hero', 'long sword'], ...]). A creature's nth blow: ['minotaur', 2].
export async function rows(list, { w = 213, h = 150, close = 0.3 } = {}) {
  const { monsters } = await import('/src/engine/glyphs.js'), { stage, actors } = window.clayhack, me = [...actors.all.values()].find((a) => a.who.hero), was = actors.gear, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 6 * w; c.height = list.length * h;
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), src = stage.renderer.domElement, { x, y } = me.to; document.getElementById('sheet')?.remove();
  for (const [row, [name, extra]] of list.entries()) {
    const hero = name === 'hero', m = hero ? monsters.find((q) => q.name === 'jackal') : monsters.find((q) => q.name === name), key = 9000 + row;
    if (hero) actors.play([[{ do: 'gear', gear: { ...was, worn: { ...was.worn, weapon: extra ? { kind: 'object', name: extra, cls: 'weapon', color: 6 } : undefined } } }]]);
    actors.play([[{ do: 'enter', who: { ...m, key, id: key, x: x + 1, y } }]]); await nap(1600);
    const a = hero ? me : actors.all.get(key); if (typeof extra === 'number') a.struck = extra - 2;
    let t = actors.now; actors.play([[{ do: 'attack', key: hero ? me.who.key : key, target: hero ? key : me.who.key, hit: true }]]);
    for (let i = 0; i < 6; i++) { t += 1 / 12; actors.pose(t); stage.renderer.shadowMap.needsUpdate = true; stage.lens.render(i); const s = src.width * close; g.drawImage(src, (src.width - s) / 2 + src.width * 0.035, (src.height - s * h / w) / 2 - src.height * 0.03, s, s * h / w, i * w, row * h, w, h); }
    g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(`${name} ${extra ?? ''}: ${a.acts.find((k) => k.style)?.style || ''}`, 5, row * h + 15);
    actors.play([[{ do: 'exit', key }]]); await nap(60);
  }
  actors.play([[{ do: 'gear', gear: was }]]); c.style.cssText = 'position:fixed;inset:0;width:100%;z-index:99;background:#000'; c.id = 'sheet'; document.body.append(c); return list.length;
}
