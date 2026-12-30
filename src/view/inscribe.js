// Words cut into a tile of the floor, by plaque.js, and laid close over its top: they go down into the joints between its stones, over its bumps, and
// into whatever dents have been trodden in it since. So they are in that one tile, and not on a slip lying on it.
import * as THREE from 'three';
import { LOOKS } from '../game/reading.js';
import { plaque } from './plaque.js';
import { wideOf } from './strokes.js';
import { UNEVEN, worked } from './worked.js';
import { COLS, ROWS } from '../protocol.js';

const W = 0.8, H = 0.76, MOST = 0.24, CAP = 0.7, LINE = 1.3, N = 32, OVER = 0.007, V = new THREE.Vector3();
// Break words over lines no longer than this, in sizes of a letter.
export function broken(text, room) { const out = []; let line = ''; for (const word of text.split(/\s+/).filter(Boolean)) { const more = line ? `${line} ${word}` : word; if (line && wideOf(more) * CAP > room) { out.push(line); line = word; } else line = more; } if (line) out.push(line); return out; }
// As large as they can be on one tile.
export function fitted(text) { let size = MOST, lines; for (;; size *= 0.94) { lines = broken(text, (W - 0.03) / size); const long = Math.max(...lines.map((l) => wideOf(l) * CAP * size)); if (size < 0.03 || (lines.length * LINE * size <= H - 0.03 && long <= W - 0.02)) return { size, lines }; } }

// How high the top of a tile, which is `own` turned and tilted a little, is under each point of a piece of it: w by h, with its middle at cx, cz on the map.
function top(geometry, own, cx, cz, w, h) {
  const p = geometry.attributes.position, idx = geometry.index, n = idx ? idx.count : p.count, high = new Float32Array((N + 1) ** 2).fill(-9), at = [];
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(own); at.push(((V.x - cx) / w + 0.5) * N, V.y, ((V.z - cz) / h + 0.5) * N); }
  for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * (idx ? idx.getX(t + k) : t + k)), ax = at[a], az = at[a + 2], bx = at[b], bz = at[b + 2], x = at[c], z = at[c + 2], d = (bz - z) * (ax - x) + (x - bx) * (az - z); if (Math.abs(d) < 1e-9) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(az, bz, z))); j <= Math.min(N, Math.max(az, bz, z)); j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, x))); i <= Math.min(N, Math.max(ax, bx, x)); i++) {
      const u = ((bz - z) * (i - x) + (x - bx) * (j - z)) / d, v = ((z - az) * (i - x) + (ax - x) * (j - z)) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = u * at[a + 1] + v * at[b + 1] + (1 - u - v) * at[c + 1], k = j * (N + 1) + i; if (y > high[k]) high[k] = y;
    }
  } return high;
}
// What nobody has read yet: that there is something, but not what.
const SCRAWL = ['~~~~ ~~~', '~~ ~~~~~', '~~~~~ ~~'];
// carving: { on, text } from game/carvings.js, or {} for a scrawl. The words lie where the tile does, the right way up for the map.
// u: what has been done to the clay of this level (worked.js).
export function inscribe(geometry, own, { on, text } = {}, { fine, u } = {}) {
  const { size, lines } = text ? fitted(text) : { size: 0.2, lines: SCRAWL }, ink = LOOKS[on]?.ink;
  return press(plaque(lines.map((l) => ({ text: l })), W, H, { size, align: 'center', middle: true, bold: true, fine, ...(ink && { ink }) }), geometry, own, own.elements[12], own.elements[14], W, H, 9, u);
}
// Lay a plaque of w by h over the top of a tile, with its middle at x, z on the map. deep: how far it follows a joint down. Small words would be lost in one.
export function press(m, geometry, own, x, z, w, h, deep = 9, u = worked) {
  const high = top(geometry, own, x, z, w, h), g = new THREE.PlaneGeometry(w, h, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, least = Math.max(...high) - deep;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(least, high[i] > -9 ? high[i] : 0) + OVER); g.computeVertexNormals(); m.geometry.dispose(); m.geometry = g; m.position.set(x, 0, z);
  const a = m.material; a.polygonOffset = true; a.polygonOffsetFactor = a.polygonOffsetUnits = -2;
  a.onBeforeCompile = (s) => {      // dents, as the tiles have them (worked.js)
    Object.assign(s.uniforms, { uDents: u.uDents, uAt: { value: new THREE.Vector2(x, z) } });
    s.vertexShader = s.vertexShader.replace('void main() {', `${UNEVEN}\nuniform sampler2D uDents; uniform vec2 uAt;\nvoid main() {`).replace('#include <project_vertex>', `transformed.y += uneven(texture2D(uDents, (position.xz + uAt + 0.5) / vec2(${COLS}.0, ${ROWS}.0)).rg);\n#include <project_vertex>`);
  };
  a.customProgramCacheKey = () => 'inscribed'; return m;
}
