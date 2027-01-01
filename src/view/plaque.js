// Words cut into clay: a tool is drawn through it, letter by letter (strokes.js), and leaves a round groove with a little clay pushed up on either side.
// They are laid a hair in front of what they are cut into, and the lamps of the scene light them like the rest of it. Sizes are in squares of the map.
import * as THREE from 'three';
import { strokes, wideOf } from './strokes.js';

const CAP = 0.7, INK = '#5a3a30', EDGE = 0.05, DEEP = 3.4;      // CAP: how much of a line's size a capital takes
const rgb = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b].map((v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
// FINE is how many dots there are to a square: more for a small slip, whose letters are small.
// lines: [{ text, head, in, small }]. small: how big its letters are next to the others. margin: how much of the slip stays free on either side. `size` is how big the letters may be: they shrink until everything fits. `paper` is the colour of a slip of clay of its own
// to cut them into; without it they go into whatever is behind. ink: how dark it is down in the groove. rim: the clay that is pushed up. A head is cut with a thicker tool.
export function plaque(lines, w, h, { size = 0.11, align = 'left', paper = null, ink = INK, rim = '#fff6e4', bold = false, middle = false, fine = 0, margin = 0 } = {}) {
  const FINE = fine || (w * h < 0.7 ? 520 : 300), W = Math.round(w * FINE), H = Math.round(h * FINE), canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true }); canvas.width = W; canvas.height = H;
  const pad = paper ? 0.035 : 0.012, room = w - Math.max(pad, margin) * 2, wide = (l, s) => wideOf(l.text) * s * CAP * (l.small || 1) + (l.in || 0) * s * 1.1; let s = Math.min(size, (h - pad * 2) / (lines.length * 1.3)); const most = Math.max(...lines.map((l) => wide(l, s))); if (most > room) s *= room / most;
  // How deep it is everywhere: the tool goes over every stroke a few times, narrower each time. Red is the groove, green the clay beside it.
  const step = s * 1.3, top = middle || paper ? (h - step * lines.length) / 2 : 0; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
  const paths = lines.map((l, i) => { const k = s * CAP * FINE * (l.small || 1), x = (align === 'center' ? (w - wide(l, s)) / 2 : align === 'right' ? w - pad - wide(l, s) : pad + (l.in || 0) * s * 1.1) * FINE, y = (top + step * (i + 0.5)) * FINE + k / 2, p = new Path2D(), dots = new Path2D(); for (const st of strokes(l.text)) { const on = st.length < 2 ? dots : p; st.forEach(([a, b], n) => (n ? on.lineTo(x + a * k, y - b * k) : on.moveTo(x + a * k, y - b * k))); if (on === dots) on.lineTo(x + st[0][0] * k + 0.01, y - st[0][1] * k); } return { p, tool: k * (l.head ? 0.235 : bold ? 0.215 : s < 0.08 ? 0.16 : 0.2), dots }; });
  for (const { p, dots, tool } of paths) for (const [way, big] of [[p, 1], [dots, 1.35]]) { c.strokeStyle = 'rgb(0 110 0)'; c.lineWidth = tool * big * 1.75; c.stroke(way); for (const n of [1.15, 0.88, 0.6, 0.32]) { c.strokeStyle = 'rgb(64 0 0)'; c.lineWidth = tool * big * n; c.stroke(way); } }      // a dot is pressed in with the end of it
  const cut = c.getImageData(0, 0, W, H).data, out = c.createImageData(W, H), bumps = c.createImageData(W, H), high = new Float32Array(W * H), INKS = rgb(ink), RIMS = rgb(rim), slip = paper && rgb(paper), e = EDGE * FINE;
  const clay = (x, y) => { const dx = Math.max(0, e - x, x - (W - 1 - e)), dy = Math.max(0, e - y, y - (H - 1 - e)); return Math.max(0, Math.min(1, (e - Math.hypot(dx, dy)) / 5)); };      // the slip: round at the corners, soft at the edge
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const g = cut[i * 4 + 1]; if (!g && !slip) continue; const deep = cut[i * 4] / 255; high[i] = 0.7 * (g / 110) * (1 - Math.min(1, deep * 4)) - DEEP * deep + (slip ? 3 * clay(x, y) + 0.7 * Math.sin(x * 0.031 + 1.3 * Math.sin(y * 0.023 + x * 0.007) + W) * Math.sin(y * 0.037 + Math.sin(x * 0.017)) : 0); }
  // Which way the surface faces, from how it goes up and down. Light comes from above: the upper side of a groove is dark, and its lower lip is bright. Where
  // nothing has been cut there is nothing to work out.
  const turned = bumps.data, seen = out.data, [r0, g0, b0] = slip || [0, 0, 0], [r1, g1, b1] = INKS, [r2, g2, b2] = RIMS; new Uint32Array(turned.buffer).fill(0xffff8080);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const j = i * 4, g = cut[j + 1]; if (!g && !slip) continue; const nx = high[x ? i - 1 : i] - high[x < W - 1 ? i + 1 : i], ny = high[y < H - 1 ? i + W : i] - high[y ? i - W : i], n = 127 / Math.sqrt(nx * nx + ny * ny + 1); turned[j] = 128 + nx * n; turned[j + 1] = 128 + ny * n; turned[j + 2] = 128 + n;
    const deep = cut[j] / 255, side = g ? Math.max(-1, Math.min(1, (0.35 * nx + 0.94 * ny) * 0.9)) : 0, dark = Math.min(0.95, 0.72 * Math.min(1, deep * 1.7) + 0.5 * Math.max(0, -side)), pale = 0.75 * Math.max(0, side) * (1 - 0.75 * deep), all = Math.min(1, dark + pale), own = slip ? 1 - all : 0, sum = own + dark + pale || 1;
    seen[j] = (r0 * own + r1 * dark + r2 * pale) / sum; seen[j + 1] = (g0 * own + g1 * dark + g2 * pale) / sum; seen[j + 2] = (b0 * own + b1 * dark + b2 * pale) / sum; seen[j + 3] = 255 * (slip ? clay(x, y) : all);
  }
  const b = document.createElement('canvas'); b.width = W; b.height = H; b.getContext('2d').putImageData(bumps, 0, 0); c.globalCompositeOperation = 'source-over'; c.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(canvas), normalMap = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, normalMap, transparent: true, roughness: 0.85, depthWrite: false })); m.receiveShadow = true; m.userData.plaque = true; return m;
}
// Only so much of it, from the left: 0 to 1. For while it is being written. w: how wide the whole of it is.
export function reveal(m, w, much) { m.visible = much > 0; m.scale.x = Math.max(0.001, much); m.position.x = (-w / 2) * (1 - much); m.material.map.repeat.x = m.material.normalMap.repeat.x = Math.max(0.001, much); }
// Break words over a few lines so that a label comes out about as wide as it is meant to.
export function fold(text, wide) { const out = []; let line = ''; for (const w of text.split(/\s+/)) { if (line && line.length + 1 + w.length > wide) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; } if (line) out.push(line); return out.map((t) => ({ text: t })); }
// Give back what the plaques under this took up.
export function wipe(root) { root.traverse((m) => { if (m.userData.plaque) { m.geometry.dispose(); m.material.map.dispose(); m.material.normalMap.dispose(); m.material.dispose(); } }); }
