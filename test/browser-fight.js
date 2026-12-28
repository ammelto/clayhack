// Acts out a made-up fight and lays the poses side by side, to check the animation by eye.
export async function sheet(rounds, { every = 1, n = 12, w = 300, h = 225 } = {}) {
  const { stage, actors } = window.clayhack, c = document.createElement('canvas'), cols = 6, g = c.getContext('2d'); c.width = cols * w; c.height = Math.ceil(n / cols) * h; let i = 0;
  actors.play(rounds);
  await new Promise((done) => { let t = actors.now; const src = stage.renderer.domElement; const shoot = () => { t += every / 12; stage.dirty = true; actors.pose(t); stage.renderer.shadowMap.needsUpdate = true; stage.lens.render(i); const s = Math.min(src.width, src.height * w / h) * 0.55; g.drawImage(src, (src.width - s) / 2, (src.height - s * h / w) / 2, s, s * h / w, (i % cols) * w, Math.floor(i / cols) * h, w, h); g.fillStyle = '#fff'; g.fillText(i + 1, (i % cols) * w + 6, Math.floor(i / cols) * h + 14); if (++i < n) shoot(); else done(); }; shoot(); });
  c.style.cssText = 'position:fixed;inset:0;width:100%;z-index:99;background:#000'; c.id = 'sheet'; document.body.append(c); return i;
}
