// Films the dial (view/zoom.js): one turn of the wheel after the other, from right behind the hero to the rack, and back.
//   const m = await import('/test/browser-moves.js'); const { pictures, log } = await m.film({ to: 'rack' }); document.body.append(m.sheet(pictures))
// Time is moved by hand, so it does not matter how fast the page really draws. Each picture is put together from what lies on top of what, as the browser would.
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms));
export function now(wide = 480) {
  const { stage, map } = g(), own = stage.renderer.domElement, w = own.clientWidth, h = own.clientHeight, out = document.createElement('canvas'); out.width = wide; out.height = Math.round((wide * h) / w); const c = out.getContext('2d');
  if (!stage.covered) c.drawImage(stage.still(), 0, 0, out.width, out.height); const v = map.view; if (v?.game) { v.renderer.render(v.scene, v.camera); c.globalAlpha = +(v.canvas.style.opacity || 1); c.drawImage(v.canvas, 0, 0, out.width, out.height); } return out;
}
export const state = () => { const { stage: s, map: m } = g(); return { z: +s.dial.z.toFixed(2), goal: +s.dial.goal.toFixed(2), close: +s.close.toFixed(2), following: s.following, map: +(m.view?.game ? m.view.there : 0).toFixed(2), over: m.over, box: !!m.box, leaving: m.leaving, dream: +s.dream.amount.toFixed(2), tilt: Math.round((Math.asin(-s.camera.getWorldDirection(s.camera.position.clone()).y) * 180) / Math.PI) }; };
// way: 1 is out. The wheel turns `notch` pixels every `every` seconds, for as long as until(state) is false, and then it is watched for `after` seconds. A picture is kept every `keep` seconds.
export async function film({ way = 1, notch = 60, every = 0.05, until = () => false, most = 6, after = 1, keep = 0.12, wide = 480, at = null, live = false } = {}) {
  const { stage, map } = g(), was = stage.hidden, pictures = [], log = [], slow = []; stage.hidden = () => true; const real = performance.now.bind(performance); let t = real(), end = null, turned = 0, kept = -1, worst = 0; performance.now = () => t;
  // live: as fast as it is in the game, to see where it is held up
  try {
    for (let i = 0; i < 60 * (most + after); i++) {
      t += 1000 / 60; const s = i / 60; if (end === null && (until(state()) || s > most)) end = s; if (end !== null && s > end + after) break;
      if (end === null && s >= turned) { turned = s + every; const on = map.box ? map.floors : stage.renderer.domElement, [x, y] = at?.() || (map.box && map.over && map.view.heroAt()) || [innerWidth / 2, innerHeight / 2]; on.dispatchEvent(new WheelEvent('wheel', { deltaY: way * notch, clientX: x, clientY: y, bubbles: true, cancelable: true })); }
      const a = real(); stage.tick(1 / 60); const ms = real() - a; worst = Math.max(worst, ms); if (ms > 25) slow.push(`${Math.round(ms)}ms at ${state().z}${state().box ? ' map' : ''}`); if (s - kept >= keep) { kept = s; pictures.push(now(wide)); log.push(state()); } const left = 1000 / 60 - (real() - a); await nap(live && left > 0 ? left : 0);
    }
  } finally { performance.now = real; stage.hidden = was; } return { pictures, log, slow, worst: Math.round(worst), scrolled: end };
}
export function sheet(pictures, across = 5) { const { width: w, height: h } = pictures[0], c = document.createElement('canvas'); c.width = w * across; c.height = h * Math.ceil(pictures.length / across); const x = c.getContext('2d'); pictures.forEach((p, i) => { x.drawImage(p, (i % across) * w, Math.floor(i / across) * h); }); return c; }
