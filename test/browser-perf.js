// How long every frame takes in the real page, and what made a slow one slow: const p = await import('/test/browser-perf.js'); await p.play(); await p.stairs(); await p.ending(); await p.title().
// Each says { frames, p50, p90, p99, max, over16, over33, over50, triangles, calls, slow: [...] }, in milliseconds, with the graphics card waited for, so a frame here takes a little longer than it does for a player.
// The page has to be in view. The times go up and down by a third from one run to the next: only compare what was measured one right after the other.
//
// Before anything was done about it, on an M2 Max at 2.2 million dots (31 December 2026):
//   ending   980 ms as the diorama is first seen, 486 ms as the kiln is, 197 ms as it begins; 16 frames over 33 ms
//   stairs   45 to 55 ms a frame, 176 ms as it begins, 12 million triangles in a picture and as many again for the shadows
//   begin    a stall of 390 ms, 4.5 seconds into every game
//   play     1.4 million triangles in the first room, 5.5 million on a level that is all explored; 13 to 20 ms for a frame, 7 to 11 of them without the smoothing of edges
//   title    the last of 117 models is there after 4.3 seconds, 1.7 million triangles in all
// Once what is new is made known to the card beforehand (src/view/warm.js), the big jobs are spread out, and no level is drawn on top of another:
//   ending   60 ms at the most, 4 frames over 33 ms; it is laid out in 240 ms while the last picture of the dungeon stands still
//   stairs   75 ms at the most on the way down, 26 ms a frame; on the way up 100 to 120 ms at the most, 38 ms a frame, all of it triangles
//   begin    no stall for the workshop; the first pictures of a game still take 180 ms
// With the lens smoothing only the scene, and every model thinned out (src/models/form/thin.js), against the version before all this, one right after the other, at 750 by 907:
//   stairs   down 26 to 20 ms a frame, 30 to 3 frames over 33 ms; up 34 to 27 ms, 67 to 15 frames over 33 ms, 39 to 12 million triangles with the shadows
//   ending   170 to 57 ms at the most, 9 to 4 frames over 33 ms. The card keeps its programs from one run to the next, so the 980 ms above are only seen the first time
//   begin    the first two pictures of a game still take 170 ms; 14 to 12 ms a frame after that
//   title    built, not from the dev server: all there after 2.2 seconds on a first visit where it was 2.9, and 0.6 to 0.9 on the next
// With the sculptors begun first (src/start.js), built, over a line of 50 Mbit: the title is there after 1.5 to 2.0 seconds on the first visit, and 0.6 to 0.9 on the next, where the figures came one by one until 2.2 and 1.0.
// Since then none of it is shown before all of it is there (src/ui/kneading.js, and test/browser-title.js to watch it). Built, in Chromium without a window, M2 Max with nothing else running, until the title is uncovered: first visit at 50 Mbit 3.2 to 3.3 s (1.9 to 2.2 before), at 4 Mbit 6.1 (4.5 to 5.0; 0.4 of it are the pictures of the clay), next visit 2.3 (0.7 to 0.8). About a second of each is the model being finished and looked at, and the lights coming up.
// If a small picture takes 60 ms all of a sudden, something else is using the card: measure again.
import * as d from './browser-debug.js';
import * as h from './browser-ending.js';
import { KINDS } from '../src/game/atlas.js';
import { COLS } from '../src/protocol.js';

const g = () => window.clayhack, line = new MessageChannel(), turn = () => new Promise((r) => { line.port1.onmessage = r; line.port2.postMessage(0); }), nap = (ms) => new Promise((r) => setTimeout(r, ms)), at = (l, k) => l[Math.min(l.length - 1, Math.floor(l.length * k))];
let log = null, now = null;

// Notes what every frame of the stage does while log is a list.
function wire() {
  const s = g().stage, r = s.renderer, gl = r.getContext(), dot = new Uint8Array(4); if (s.wired) return; s.wired = true;
  const wait = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); };
  const { lens } = s, draw = lens.render.bind(lens); lens.render = (f) => { if (!now) { draw(f); return; } const t = performance.now(); r.info.autoReset = false; r.info.reset(); draw(f); wait(); now.draw += performance.now() - t; now.calls = r.info.render.calls; now.triangles = r.info.render.triangles; r.info.autoReset = true; };
  const tick = s.tick.bind(s); s.tick = (dt) => {
    if (!log) { tick(dt); return; } const { memory, programs } = r.info, was = [programs.length, memory.geometries, memory.textures], t = performance.now(); now = { t, draw: 0, calls: 0, triangles: 0, who: s.guest ? 'guest' : s.shot ? 'shot' : 'play' }; tick(dt);
    now.ms = performance.now() - t; now.made = [programs.length - was[0], memory.geometries - was[1], memory.textures - was[2]]; log.push(now); now = null;
  };
}
// Runs the stage by the clock until over() says so, and says how it went. What happens between two frames (a message from a worker, a timer) counts as a stall.
export async function record(over, most = 60000) {
  wire(); const s = g().stage, hidden = s.hidden, begun = performance.now(), stalls = []; let last = begun; s.hidden = () => true; log = [];
  try { while (performance.now() - begun < most && !over()) { while (performance.now() - last < 16.6) { const t = performance.now(); await turn(); const ms = performance.now() - t; if (ms > 25) stalls.push([Math.round(t - begun), Math.round(ms)]); } const t = performance.now(); s.tick(Math.min(0.1, (t - last) / 1000)); last = t; } } finally { s.hidden = hidden; }
  const all = log, ms = all.map((f) => f.ms).sort((a, b) => a - b), drawn = all.filter((f) => f.calls); log = null; const mid = (k) => at(drawn.map((f) => f[k]).sort((a, b) => a - b), 0.5);
  return { seconds: +((performance.now() - begun) / 1000).toFixed(1), frames: all.length, drawn: drawn.length, p50: +at(drawn.map((f) => f.ms).sort((a, b) => a - b), 0.5)?.toFixed(1), p90: +at(ms, 0.9)?.toFixed(1), p99: +at(ms, 0.99)?.toFixed(1), max: +at(ms, 1)?.toFixed(1), over16: ms.filter((v) => v > 16.6).length, over33: ms.filter((v) => v > 33).length, over50: ms.filter((v) => v > 50).length, triangles: mid('triangles'), calls: mid('calls'),
    slow: all.filter((f) => f.ms > 33).sort((a, b) => b.ms - a.ms).slice(0, 12).map((f) => `${((f.t - begun) / 1000).toFixed(1)}s ${f.who} ${f.ms.toFixed(0)} ms, ${f.draw.toFixed(0)} of them drawing, ${f.made.join('/')} programs/geometries/textures, ${(f.triangles / 1e6).toFixed(1)}M in ${f.calls}`), stalls: stalls.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, ms]) => `${(t / 1000).toFixed(1)}s ${ms} ms`) };
}
// Notes every call of these methods that takes longer than 12 ms, in `took`: spy(View.prototype, 'stopsOf').
export const took = []; export function spy(o, ...names) { for (const n of names) { const was = o[n]; o[n] = function (...a) { const t = performance.now(); try { return was.apply(this, a); } finally { const ms = performance.now() - t; if (ms > 12) took.push(`${(t / 1000).toFixed(1)}s ${n} ${ms.toFixed(0)} ms`); } }; } }
const after = (ms) => { const t = performance.now(); return () => performance.now() - t > ms; };

// The first nine seconds of a game.
export async function begin(options) { setTimeout(() => d.start({ role: 'Valkyrie', race: 'human', align: 'neutral', ...options }), 200); return record(after(9000)); }
const going = async () => { if (!g().session) { await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral' }); await nap(7000); } };
// Standing still, and walking about in a small round.
export async function play() { await going(); const idle = await record(after(2500)); let done = false; (async () => { for (const k of 'jjllkkhhjjllkkhh') { g().session?.answer({ key: k }); await nap(180); } done = true; })(); return { idle, walk: await record(() => done, 8000) }; }
// Down the stairs, or up again if they are on the way up, with all of the level explored.
async function toStairs(kind) {
  for (let i = 0; i < 9 && g().session?.ask?.kind !== 'command'; i++) { g().session?.answer({ key: '\x1b' }); g().dialogs.close(); await nap(200); } await d.keys('\x06'); await nap(300); const spot = () => { const i = g().atlas.get(g().state.here.level).squares.findIndex((k) => KINDS[k] === kind); return i < 0 ? null : { x: i % COLS, y: Math.floor(i / COLS) }; }, to = spot(); if (!to) return false;
  const ask = () => g().session?.ask, there = () => { const { hero } = g().state; return hero.x === to.x && hero.y === to.y; };
  for (let i = 0; i < 40 && !there(); i++) {
    if (!(await wait(ask))) return false; const a = ask(); if (a.kind === 'command') g().session.answer({ key: '\x14' }); else if (a.kind === 'position') g().session.answer(to); else if (a.kind === 'menu') g().session.answer({ picks: null }); else g().session.answer({ key: '\x1b' });      // a wizard teleports to where they point; NetHack explains, once, how to do that
    g().dialogs.close(); await nap(400);
  } await wait(() => ask()?.kind === 'command'); return there();
}async function wait(f, ms = 4000) { const over = after(ms); while (!f()) { if (over()) return false; await nap(20); } return true; }
export async function stairs(way = 'down') {
  await going(); g().settings.set('stairs', true); if (!(await toStairs(way))) return { lost: g().state.cursor }; await nap(1500); const s = g().stage; let seen = false, end = null; setTimeout(() => g().session.answer({ key: way === 'down' ? '>' : '<' }), 200); const over = after(12000);
  const out = await record(() => { if (s.shot) seen = true; else if (seen) end ??= after(1500); return end?.() || (!seen && over()); }); return { seen, ...out };
}
// The hero dies: out of the dungeon, into the kiln, and the diorama. how: see shown() in browser-ending.js.
export async function ending(how = 'died', options = { xl: 4 }) { await going(); setTimeout(() => h.shown(how, options), 100); return record(() => g().finale.over, 90000); }

// How long it is until all of the title is there. The page is opened once more, inside this one; go to about.html first, so that nothing else is going on.
export async function title() {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:99;background:#000'; document.body.append(f); const t = performance.now(), ms = () => Math.round(performance.now() - t); f.src = '/index.html'; let shown = null, w; const from = [];
  for (let quiet = 0; ms() < 40000 && quiet < 40;) { await nap(25); w = f.contentWindow; const c = w?.clayhack; if (!c?.stage) continue; if (w.document.body.dataset.screen === 'title') shown ??= ms(); const left = c.shelf.busy(); if (from.at(-1)?.[1] !== left) from.push([ms(), left]); quiet = shown && !left ? quiet + 1 : 0; }
  const { stage } = w.clayhack; let triangles = 0; stage.scene.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index?.count || 0) / 3; }); const out = { shown, whole: from.at(-1)[0], left: from.filter((_, i) => i % Math.ceil(from.length / 12) === 0), triangles, pack: w.clayhack.shelf.found?.() }; f.remove(); return out;
}
