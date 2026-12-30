// The light of the imagination (view/dream.js) in the real page, with it and without: await import('/test/browser-dream.js').
import * as looks from './browser-looks.js';
export { looks };
const s = () => window.clayhack.stage, nap = (ms) => new Promise((r) => setTimeout(r, ms));
// The picture as it is now, with this much of it.
export function at(amount) { const st = s(), { dream } = st, was = dream.share, set = (k) => { dream.toward(k, 0, true); st.dim(); st.torch.intensity = 8 * (1 + (st.first ? 0 : 0.3) * dream.amount); }; set(amount); const c = st.still(); set(was); return c; }
// Reality on the left, the imagination on the right.
export async function pair(name, wide = 900) {
  const a = at(0), b = at(1), h = Math.round((wide * a.height) / a.width), c = document.createElement('canvas'); c.width = wide * 2 + 8; c.height = h; const g = c.getContext('2d'); g.drawImage(a, 0, 0, wide, h); g.drawImage(b, wide + 8, 0, wide, h);
  await fetch(`/shot/${name}.jpg`, { method: 'POST', body: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)) }); return name;
}
// What it costs the graphics card, in milliseconds a picture: it has to have finished before one can read from it.
export function cost(n = 30) {
  const { dream, lens, renderer } = s(), gl = renderer.getContext(), px = new Uint8Array(4), took = (k) => { dream.toward(k, 0, true); lens.render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { lens.render(i); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; };
  const off = Math.min(took(0), took(0)), on = Math.min(took(1), took(1)); return { off: +off.toFixed(2), on: +on.toFixed(2), size: [renderer.domElement.width, renderer.domElement.height] };
}
export { nap };
// How much the colours in the middle of the picture change. Cards in NetHack's sixteen colours lie round the hero, and are looked at with it and without: the turn of the hue in degrees, for each that has one.
export async function cards(radius = 2) {
  const { Mesh, PlaneGeometry, MeshStandardMaterial, Color, Vector3 } = await import('three'), st = s(), list = [0xb02a22, 0x2f8a3a, 0x8a5a2c, 0x2c4aa8, 0x9a3a9a, 0x2a9aa0, 0xe07a28, 0x5ac84a, 0xf0d040, 0x4a7af0, 0xe06ad0, 0x4ad8d8, 0x5a3a20], put = list.map((c, i) => { const a = (i / list.length) * 2 * Math.PI, m = new Mesh(new PlaneGeometry(0.6, 0.6), new MeshStandardMaterial({ color: c, roughness: 0.9 })); m.rotation.x = -Math.PI / 2; m.position.set(st.at.x + Math.cos(a) * radius, 1.3, st.at.z + Math.sin(a) * radius); st.scene.add(m); return m; });
  const read = (k) => { const c = at(k), g = c.getContext('2d'); return put.map((m) => { const p = m.position.clone().project(st.camera), d = g.getImageData((p.x + 1) / 2 * c.width - 3, (1 - p.y) / 2 * c.height - 3, 6, 6).data; let r = 0, q = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; q += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255, col = new Color().setRGB(r / n, q / n, b / n, 'srgb'), h = {}; col.getHSL(h, 'srgb'); return { h: h.h * 360, l: h.l, hex: col.getHexString() }; }); };
  st.dirty = true; const a = read(0), b = read(1); for (const m of put) m.removeFromParent(); return a.map((x, i) => { const t = Math.abs(((b[i].h - x.h + 540) % 360) - 180); return `${list[i].toString(16)}: ${x.hex} to ${b[i].hex}, turned ${t.toFixed(0)}, light ${(b[i].l / x.l).toFixed(2)}`; });
}
