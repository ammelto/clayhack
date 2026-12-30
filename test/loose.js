// Finds clay that hangs in the air by itself. Vertices that share a corner are one lump, and two lumps hold together when they come within `near` of each other.
import * as THREE from 'three';

export function loose(o, near = 0.03) {
  o.updateMatrixWorld(true); const pts = [], up = [], used = new Set(), v = new THREE.Vector3(); let n = 0;
  const root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, tie = (a, b) => { const p = root(a), q = root(b); if (p !== q) up[p] = q; };
  o.traverse((m) => { if (!m.isMesh || m.userData.kept) return; for (let p = m; p; p = p.parent) if (p.userData.kept || !p.visible) return;
    const at = m.geometry.attributes.position, ix = m.geometry.index, from = n; for (let i = 0; i < at.count; i++, n++) { v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); pts.push([v.x, v.y, v.z, from]); up.push(n); }
    const count = ix ? ix.count : at.count, id = (i) => from + (ix ? ix.getX(i) : i); for (let i = 0; i < count; i += 3) { tie(id(i), id(i + 1)); tie(id(i), id(i + 2)); for (let k = 0; k < 3; k++) used.add(id(i + k)); } });
  const cells = new Map(), key = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, c = (t) => Math.floor(t / near); pts.forEach(([x, y, z], i) => { if (!used.has(i)) return; const k = key(c(x), c(y), c(z)), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); });
  pts.forEach(([x, y, z], i) => { if (used.has(i)) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const l = cells.get(key(c(x) + a, c(y) + b, c(z) + d)); if (l) for (const j of l) if (j < i && root(i) !== root(j) && Math.hypot(pts[j][0] - x, pts[j][1] - y, pts[j][2] - z) < near) tie(i, j); } });
  const lumps = new Map(); pts.forEach((p, i) => { if (!used.has(i)) return; const r = root(i), l = lumps.get(r) || { points: 0, at: [0, 0, 0] }; l.points++; for (let k = 0; k < 3; k++) l.at[k] += p[k]; lumps.set(r, l); });
  const list = [...lumps.values()].sort((a, b) => b.points - a.points).slice(1); return list.map((l) => `${l.points} points at ${l.at.map((t) => (t / l.points).toFixed(2)).join(', ')}`);
}
