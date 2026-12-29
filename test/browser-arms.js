// Watches the hands at work, and measures from the clay of the sleeves themselves (not from what view/arms.js makes of it) whether they are ever over the hero or the
// floors, or end inside the picture: const a = await import('/test/browser-arms.js'); await a.watch(['4', '7'])
// Gives { poses, arms, hero: poses with an arm over the hero, floor: the most squares of floor that were covered at once, near: poses with an arm over a floor that is not far from the hero, ends: sleeves that were seen to end, worst: [...] }
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), g = () => window.clayhack;
export function look() {
  const c = g().terrain.crew, s = g().stage, cam = s.camera, wide = cam.aspect, V = cam.position.clone(), out = { arms: 0, hero: false, floor: 0, ends: 0, near: false, who: [] }, spots = c.picture, hit = new Set(); cam.updateMatrixWorld();
  for (const j of c.jobs) for (const [name, p] of [[`${j.kind} a`, j.a], [`${j.kind} b`, j.b]]) if (p) for (const [key, o] of p.held) {
    if (!o.visible || key === 'wire' || !o.children.length) continue; o.updateMatrixWorld(true); let seen = false, far = -1, last = null; const mine = new Set();
    o.traverse((m) => { const a = m.isMesh && m.geometry.attributes.position; if (!a) return; for (let i = 0; i < a.count; i += 2) { V.fromBufferAttribute(a, i); const d = V.lengthSq(); V.applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const front = V.z < -0.5; V.applyMatrix4(cam.projectionMatrix); const x = V.x * wide, y = V.y, on = front && Math.abs(V.x) < 1 && Math.abs(y) < 1; if (d > far) { far = d; last = on; } if (!on) continue; seen = true; for (let k = 0; k < spots.length; k++) if (!mine.has(k) && Math.hypot(spots[k][0] - x, spots[k][1] - y) < spots[k][2] * (k ? 1 : 0.7)) mine.add(k); } });
    if (seen) out.arms++; if (last) out.ends++; if (mine.size || last) out.who.push([name, key, mine.size, mine.has(0), !!last]); for (const k of mine) { hit.add(k); if (k && spots[k][3] >= 3) out.near = true; }
  }
  out.hero = hit.has(0) && spots[0][3] >= 50; out.floor = hit.size - (hit.has(0) ? 1 : 0); return out;
}
export async function watch(levels = ['4'], { zooms = [1, 1.6, 2.2, 0.7], seconds = 14 } = {}) {
  const L = await import('/test/browser-looks.js'), all = { poses: 0, arms: 0, hero: 0, floor: 0, over: 0, near: 0, ends: 0, done: 0, worst: [] };
  for (const level of levels) {
    await L.go(level, { zoom: 1 }); const c = g().terrain.crew, s = g().stage, floors = [...g().terrain.known.values()].filter((o) => /room$|corr$/.test(o.terrain?.sym || '')); L.hold(); for (let t = performance.now(); !c.equipped && performance.now() - t < 8000;) { L.run(1 / 12); await nap(20); }
    for (const [i, zoom] of zooms.entries()) {
      const f = floors[Math.floor((floors.length * (i + 0.5)) / zooms.length)]; s.zoom = zoom; s.look(f.x, f.y, true); for (let n = 0; n < 4; n++) s.tick(0.03); c.wait = 0; const was = c.works.size;
      for (let n = 0; n < seconds * 12; n++) { L.run(1 / 12); if (n % 2) continue; const o = look(); all.poses++; all.arms += o.arms; if (o.hero) all.hero++; if (o.floor) all.over++; if (o.near) all.near++; all.floor = Math.max(all.floor, o.floor); all.ends += o.ends; if (o.hero || o.near || o.ends) all.worst.push([level, zoom, f.x, f.y, n, ...o.who]); if (n % 12 === 0) await nap(0); }
      all.done += c.works.size - was;
    }
  }
  L.free(); all.bad = all.worst.length; all.worst = all.worst.filter((_, i, a) => i % Math.ceil(a.length / 6) === 0); return all;
}
