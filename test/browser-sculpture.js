// The finished sculpture of a made-up dungeon, for trying it in the real page: const s = await import('/test/browser-sculpture.js'); s.open('whole'); then, once window.res is there, s.near(3).
import { GAMES, dungeon } from './dungeon.js';
import { View } from '../src/view/sculpture/view.js';
import { nap } from './browser-ending.js';

// What NetHack says of a hero of this class who did so many of the great deeds: s.open({ main: 12, mines: 4, sokoban: 4, seed: 11 }, { hero: ['Tourist', 8] })
const DEEDS = ['completed Sokoban', 'completed the Gnomish Mines', 'defeated Medusa', 'handled the Bell of Opening', 'entered Gehennom', 'had the Candelabrum of Invocation', 'had the Book of the Dead', 'ascended'], told = (role, deeds) => [{ title: '', lines: ["Wiz's attributes:", '', 'Background:', ` You were a Beginner, a level 14 female human ${role}.`, ` You were level 14 with a maximum of 126 hit points when you left.`] }, { title: '', lines: ['Achievements:', '', ...DEEDS.slice(0, deeds).map((d) => ` You ${d}.`)] }];
let view = null;
// which: one of GAMES, or what dungeon() takes. What came of it, and how long it took, is in window.res.
export async function open(which = 'middle', more = {}) {
  window.res = null; try { view?.close(); } catch { /* it never opened */ } view = null; const st = window.clayhack.stage, g = dungeon(GAMES[which] || which); if (more.hero) g.m.pages.unshift(...told(...more.hero)); for (const e of document.body.querySelectorAll('button, .hud, #hud, #touch, #screens, section, footer')) e.style.visibility = 'hidden';
  try { const v = (view = window.vv = new View(st)), t0 = performance.now(); await v.open({ m: g.m, atlas: g.atlas, ...more }); const first = Math.round(performance.now() - t0); v.begin(); const { cave } = v.trophy, towns = await towned(); window.res = { first, towns, pieces: cave.pieces.length, worlds: cave.pieces.filter((p) => p.world).length, things: cave.pieces.reduce((n, p) => n + (p.world ? p.world.tint.length / 3 : 0), 0) }; } catch (e) { window.res = String(e.stack || e); }
}
// Look at a level, by where it is among them. to: more for the camera, like { far, tilt, turn }.
export async function level(n, to = {}) { const i = view.stops.findIndex((s) => s.kind === 'level') + n; view.visit(i, true); return near(to); }
export async function near(to = {}, ms = 2500) { if (to.by) { view.goal.far *= to.by; } Object.assign(view.goal, to); view.at = { ...view.goal }; const st = window.clayhack.stage; for (const end = performance.now() + ms; performance.now() < end; await nap(30)) { st.dirty = true; st.tick(1 / 30); } return facts(); }
// What is drawn, shadows and all, and how long a picture takes.
export function facts() { const { cave } = view.trophy, st = window.clayhack.stage, { info } = st.renderer, gl = st.renderer.getContext(), dot = new Uint8Array(4); info.autoReset = false; info.reset(); let ms = performance.now(); for (let i = 0; i < 5; i++) { st.dirty = true; st.tick(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); } ms = Math.round((performance.now() - ms) / 5); info.autoReset = true; return { ms, stop: view.stops[view.index]?.name, sets: cave.towns.sets.size, built: cave.pieces.filter((p) => p.built).length, triangles: Math.round(info.render.triangles / 5), calls: Math.round(info.render.calls / 5) }; }
// What the towns cost: the same picture without them.
export function without() { const { cave } = view.trophy, all = [...cave.towns.sets.values(), ...cave.pieces.map((p) => p.town).filter(Boolean)], was = all.map((m) => m.visible); for (const m of all) m.visible = false; const f = facts(); all.forEach((m, i) => { m.visible = was[i]; }); facts(); return f; }
// Resolves when every town is there, with how long that took from the start.
export async function towned() { const { cave } = view.trophy, t0 = performance.now(); while (!cave.pieces.every((p) => p.world || !(p.job.world || /^hill$/.test(p.job.what) || (p.job.what === "body" && !p.job.share)))) { if (performance.now() - t0 > 40000) return 'never'; await new Promise((r) => setTimeout(r, 20)); } return Math.round(performance.now() - t0); }
