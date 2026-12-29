// Words for things made of clay: drawn on a canvas and laid a hair in front of them. Sizes are in squares of the map.
import * as THREE from 'three';

const FINE = 300, FACE = 'ui-rounded, "SF Pro Rounded", Nunito, "Segoe UI", system-ui, sans-serif', INK = '#33222c';
const pen = (c, size, bold) => { c.font = `${bold ? 800 : 600} ${size * FINE}px ${FACE}`; };
// lines: [{ text, head, in }]. `size` is how big the letters may be: they shrink until everything fits. `paper` is the colour of a label
// to write on; without it the words are cut into whatever is behind.
export function plaque(lines, w, h, { size = 0.11, align = 'left', paper = null, ink = INK, glow = 'rgb(255 250 235 / .55)', bold = false, middle = false } = {}) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = Math.round(w * FINE); canvas.height = Math.round(h * FINE);
  const pad = paper ? 0.035 : 0, room = w - pad * 2, wide = (s) => Math.max(...lines.map((l) => { pen(c, s, bold || l.head); return c.measureText(l.text).width / FINE + (l.in || 0) * s * 1.1; })); let s = Math.min(size, (h - pad * 2) / (lines.length * 1.3)); const most = wide(s); if (most > room) s *= room / most;
  if (paper) { c.fillStyle = paper; c.beginPath(); c.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 0.045 * FINE); c.fill(); c.strokeStyle = 'rgb(80 40 20 / .3)'; c.lineWidth = 3; c.stroke(); }
  c.textAlign = align; c.textBaseline = 'middle'; const step = s * 1.3, top = middle || paper ? (h - step * lines.length) / 2 : 0;
  lines.forEach((l, i) => {
    pen(c, s, bold || l.head); const x = (align === 'center' ? w / 2 : pad + (l.in || 0) * s * 1.1) * FINE, y = (top + step * (i + 0.5)) * FINE;
    if (!paper) { c.fillStyle = glow; c.fillText(l.text, x + 1.5, y + 2.5); } c.fillStyle = l.head ? '#8a3218' : ink; c.fillText(l.text, x, y);
  });
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.95, depthWrite: false })); m.receiveShadow = true; m.userData.plaque = true; return m;
}
// Break words over a few lines so that a label comes out about as wide as it is meant to.
export function fold(text, wide) { const out = []; let line = ''; for (const w of text.split(/\s+/)) { if (line && line.length + 1 + w.length > wide) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; } if (line) out.push(line); return out.map((t) => ({ text: t })); }
// Give back what the plaques under this took up.
export function wipe(root) { root.traverse((m) => { if (m.userData.plaque) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }); }
