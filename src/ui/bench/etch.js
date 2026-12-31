// A strip of clay that a word is cut into while somebody points at something, and that closes up again by itself. Unlike a plaque (view/plaque.js) it is worked out anew for every picture: how deep it is everywhere, from
// how far the tool has got and how far the walls of the groove have come together. It is one surface: a word that is still closing and one that is being cut next to it, or over it, are in the same clay.
import * as THREE from 'three';
import { strokes, wideOf } from '../../view/strokes.js';
import { scrawl } from './scrawl.js';

// CUT, HEAL: seconds; HURRY is how long it takes when another word is cut already, so that there are never two to read. FINE: dots to a square. SPREAD: how much later the last of a groove begins to close than the first of it.
export const CUT = 0.16, HEAL = 0.75, HURRY = 0.3;
const FINE = 150, CAP = 0.7, TOOL = 0.108, PIECE = 0.16, SPREAD = 0.7, DEEP = 3, LIP = 1.9, INK = [46, 22, 14], RIM = [255, 226, 190], clamp = (v) => Math.max(0, Math.min(1, v)), soft = (v) => v * v * (3 - 2 * v);

export class Etching {
  // It lies from x0 to x1, h high, with its middle at y. fine: dots to a square, where it is not seen as near as the names on the kit are.
  constructor({ x0, x1, y, z, h, size, fine = FINE }) {
    Object.assign(this, { x0, x1, h, size, fine }); const W = this.W = Math.round((x1 - x0) * fine), H = this.H = Math.round(h * fine); this.marks = []; this.deep = new Float32Array(W * H); this.side = new Float32Array(W * H); this.was = null;
    const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); return { x, data: x.createImageData(W, H), map: new THREE.CanvasTexture(c) }; }; this.seen = sheet(); this.turned = sheet(); this.seen.map.colorSpace = THREE.SRGBColorSpace; new Uint32Array(this.turned.data.data.buffer).fill(0xffff8080); this.turned.x.putImageData(this.turned.data, 0, 0);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, h), new THREE.MeshStandardMaterial({ map: this.seen.map, normalMap: this.turned.map, transparent: true, roughness: 0.85, depthWrite: false })); this.mesh.position.set((x0 + x1) / 2, y, z); this.mesh.receiveShadow = true; this.mesh.visible = false;
  }
  // Begins to cut a word, as near under x as there is room for.
  // up: how far above the middle of the strip; big: how much of its usual size; shaky: how badly it is written, 0 to 1 (scrawl.js). steady: every letter is as it is by itself, so that none of them changes when another is added.
  write(text, x, t, { up = 0, big = 1, shaky = 0, steady = false } = {}) {
    const { fine } = this, wide = wideOf(text), k = big * Math.min(this.size * CAP, (this.x1 - this.x0 - 0.24) / (wide || 1)), w = wide * k, from = Math.max(this.x0 + 0.08, Math.min(this.x1 - 0.16 - w, x - w / 2)) - this.x0, base = this.H / 2 - up * fine + (k * fine) / 2, parts = []; let long = 0;
    for (const st of steady ? [...text].flatMap((c, i) => { const on = wideOf(`${text.slice(0, i)}.`) - wideOf('.'); return c === ' ' ? [] : strokes(c).map((s) => s.map(([a, b]) => [a + on, b])); }) : scrawl(text, shaky)) {
      const at = st.map(([a, b]) => [(from + a * k) * fine, base - b * k * fine]); if (at.length < 2) { parts.push({ a: at[0], b: at[0], from: long, to: long + 4, big: 1.35 }); long += 4; continue; }
      for (let i = 1; i < at.length; i++) { const [a, b] = [at[i - 1], at[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / (PIECE * k * fine))); for (let j = 0; j < n; j++) { const on = (s) => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]; parts.push({ a: on(j), b: on(j + 1), from: long, to: long + d / n, big: 1 + 0.28 * shaky * Math.sin(long * 0.035 + 1) }); long += d / n; } }
    }
    this.leave(t, HURRY); for (const p of parts) p.late = (0.45 + 0.34 * Math.sin(p.a[0] * 0.045 + t * 7) + 0.24 * Math.sin(p.a[1] * 0.11 + p.a[0] * 0.021)); const late = parts.map((p) => p.late), least = Math.min(...late), most = Math.max(...late); for (const p of parts) p.late = (p.late - least) / (most - least || 1);      // something begins at once
    this.marks.push({ parts, long, began: t, left: null, tool: TOOL * k * fine * (1 + 0.35 * (1 - big)) * (1 - 0.28 * shaky) }); this.rests = false;
  }
  // Whoever pointed has gone: whatever has been cut by now closes.
  leave(t, takes = HEAL) { if (this.marks.length) this.rests = false; for (const m of this.marks) if (m.left === null) { m.left = t; m.takes = takes; } else if (takes < m.takes) { m.left = t - ((t - m.left) / m.takes) * takes; m.takes = takes; } }
  // The clay it was in is gone, and so is it.
  lose() { this.marks = []; this.rests = false; }
  // now: at once, for whoever would rather not see things move.
  draw(t, now = false) {
    if (this.rests) return; this.rests = this.marks.every((m) => m.left === null && (now || t >= m.began + CUT));      // nothing is going to change until somebody writes, or leaves
    this.marks = this.marks.filter((m) => m.left === null || (!now && t - m.left < m.takes)); const { W, H, deep, side } = this; let lo = W, hi = -1;
    if (this.was) for (let y = 0; y < H; y++) { deep.fill(0, y * W + this.was[0], y * W + this.was[1] + 1); side.fill(0, y * W + this.was[0], y * W + this.was[1] + 1); }
    for (const m of this.marks) {
      const far = now ? m.long : clamp(((m.left ?? t) - m.began) / CUT) * m.long, h = m.left === null ? 0 : (t - m.left) / m.takes;
      for (const p of m.parts) {
        if (p.from >= far && far < m.long) break; const q = clamp(h * (1 + SPREAD) - SPREAD * p.late) ** 0.8; if (q >= 1) continue; const s = clamp((far - p.from) / (p.to - p.from || 1)), bx = p.a[0] + (p.b[0] - p.a[0]) * s, by = p.a[1] + (p.b[1] - p.a[1]) * s;
        // The walls come together faster than the bottom comes up, so that it is a thin line before it is nothing.
        const r = m.tool * p.big * (1 - 0.72 * q), d = 1 - q * q, out = r * LIP + 1, dx = bx - p.a[0], dy = by - p.a[1], len = dx * dx + dy * dy || 1, x0 = Math.max(0, Math.floor(Math.min(p.a[0], bx) - out)), x1 = Math.min(W - 1, Math.ceil(Math.max(p.a[0], bx) + out)), y0 = Math.max(0, Math.floor(Math.min(p.a[1], by) - out)), y1 = Math.min(H - 1, Math.ceil(Math.max(p.a[1], by) + out)); lo = Math.min(lo, x0); hi = Math.max(hi, x1);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = clamp(((x - p.a[0]) * dx + (y - p.a[1]) * dy) / len), e = Math.hypot(x - p.a[0] - u * dx, y - p.a[1] - u * dy) / r, i = y * W + x; if (e < 1) deep[i] = Math.max(deep[i], d * Math.sqrt(1 - e * e)); if (e < LIP) side[i] = Math.max(side[i], (1 - q) * (e < 1 ? 1 : 1 - soft((e - 1) / (LIP - 1)))); }
      }
    }
    const span = hi < 0 ? null : [Math.max(0, lo - 1), Math.min(W - 1, hi + 1)], all = span && this.was ? [Math.min(span[0], this.was[0]), Math.max(span[1], this.was[1])] : span || this.was; this.was = span; this.mesh.visible = !!span; if (!all) return;
    const high = (x, y) => { const i = Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x)); return 1.1 * side[i] * (1 - deep[i]) - DEEP * deep[i]; }, c = this.seen.data.data, n = this.turned.data.data;
    // Light comes from above: the upper wall of a groove is dark and the lower one catches the light, as on a plaque.
    for (let y = 0; y < H; y++) for (let x = all[0]; x <= all[1]; x++) {
      const i = y * W + x, j = i * 4; if (!side[i]) { c[j + 3] = 0; n[j] = n[j + 1] = 128; n[j + 2] = 255; continue; } const nx = high(x - 1, y) - high(x + 1, y), ny = high(x, y + 1) - high(x, y - 1), l = 127 / Math.sqrt(nx * nx + ny * ny + 1); n[j] = 128 + nx * l; n[j + 1] = 128 + ny * l; n[j + 2] = 128 + l;
      const g = deep[i], lit = Math.max(-1, Math.min(1, (0.35 * nx + 0.94 * ny) * 0.9)), dark = Math.min(0.95, 0.9 * Math.min(1, g * 1.5) + 0.4 * Math.max(0, -lit) * side[i]), pale = 0.7 * Math.max(0, lit) * (1 - 0.8 * g) * side[i], sum = dark + pale || 1; for (let k = 0; k < 3; k++) c[j + k] = (INK[k] * dark + RIM[k] * pale) / sum; c[j + 3] = 255 * Math.min(1, dark + pale);
    }
    for (const s of [this.seen, this.turned]) { s.x.putImageData(s.data, 0, 0, all[0], 0, all[1] - all[0] + 1, H); s.map.needsUpdate = true; }
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.seen.map.dispose(); this.turned.map.dispose(); }
}
