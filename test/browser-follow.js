// Goes about right behind the hero, with real keys, in NetHack's debug mode: const f = await import('/test/browser-follow.js'); await f.start(); await f.hold('KeyD', 900).
import * as debug from './browser-debug.js';
import { until } from './browser-play.js';
const g = () => window.clayhack, nap = (ms) => new Promise((r) => setTimeout(r, ms)), KEY = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' }, deg = (a) => Math.round((a * 180) / Math.PI);
export async function start(options = {}) { await nap(1000); await debug.start(options); g().settings.set('controls', 'clayhack'); g().settings.set('view', 'follow'); await until(() => g().stage.close === 1 && !g().stage.trailing, 6000); return state(); }
export const state = () => { const { stage: s, state: d } = g(); return { hero: d.hero && [d.hero.x, d.hero.y], goal: deg(s.angleGoal), angle: deg(s.angle), slope: deg(s.slope), z: +s.dial.z.toFixed(2), close: +s.close.toFixed(2), following: s.following, facing: s.facing, ms: +s.stats.ms.toFixed(1) }; };
// Holds a key for so long. Says where the hero was, and where the camera, all along.
export async function hold(code, ms = 120, after = 300) {
  const out = [], e = (type) => dispatchEvent(new KeyboardEvent(type, { code, key: KEY[code] || code, bubbles: true, cancelable: true })), end = performance.now() + ms; e('keydown'); let was = '';
  while (performance.now() < end) { const s = state(), now = `${s.hero}`; if (now !== was) { was = now; out.push([...s.hero, s.goal, s.angle]); } await nap(16); } e('keyup'); await nap(after); const s = state(); out.push([...s.hero, s.goal, s.angle]); return out;
}
