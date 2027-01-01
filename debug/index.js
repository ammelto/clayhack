// Debug mode, as the page has it. /debug on the tablet switches it on and off. Only debug builds load this (plugin.js); the game itself does not know of it.
// From the moment it is on, the game is one of those for trying things: main.js keeps nothing of a game whose playmode is 'debug'. What was there just before is kept first, so that can be taken up again.
import { Session } from '../src/game/session.js';
import { walk as keyOf } from '../src/ui/input.js';
import { RING } from '../src/ui/controls/schemes.js';
import { loadGame } from '../src/storage.js';
import { Chart } from './chart.js';
import { Walk, wayOut } from './walk.js';
import './debug.css';

const PACE = 90, until = async (f, ms = Infinity) => { for (const t = performance.now(); !f(); ) { if (performance.now() - t > ms) return false; await new Promise((r) => setTimeout(r, 50)); } return true; };
await until(() => window.clayhack && window.clayBench);
const game = window.clayhack, { own } = window.clayBench, $ = (id) => document.getElementById(id); let now = { on: false, floor: 0, squares: [] }, chart = null, trek = null, kept = null; const visited = new Set();

// ---- what the engine says ----
const start = Session.prototype.start; Session.prototype.start = function (...all) { now = { on: false, floor: 0, squares: [] }; trek = null; visited.clear(); show(); this.worker.addEventListener('message', ({ data }) => { if (game.session === this) hear(data); }); return start.apply(this, all); };
function hear(m) {
  if (m.type === 'checkpoint') kept?.(); if (m.type !== 'turn') return;
  const was = now.on; for (const e of m.events) if (e.t === 'debug') now = e;
  if (now.on !== was) { game.book.close(); game.spells.stop(); }      // the list of spells in it is another one now
  // The test place is no part of the dungeon: the atlas, and with it the map and the sculpture, forgets its floors when the hero has left.
  const here = game.state.here?.level; if (now.floor && here != null) visited.add(here); else if (visited.size && !visited.has(here)) { for (const l of visited) { game.atlas.levels.delete(l); game.atlas.built.delete(l); game.atlas.born.delete(l); game.atlas.deeds.levels.delete(l); } visited.clear(); }
  show();
}
const marked = () => game.playing?.playmode === 'debug', tell = (what, more = {}) => game.session?.worker.postMessage({ type: 'debug', do: what, ...more }), say = (text) => tell('say', { text });

// ---- what the player can ask for ----
async function turnOn() {
  const { session, playing } = game; if (!marked()) {
    const safe = new Promise((ok) => { kept = ok; }); session.checkpoint(); await Promise.race([safe, new Promise((ok) => setTimeout(ok, 3000))]); kept = null; await loadGame();      // it is in the browser once this has been answered
    if (game.session !== session) return; playing.playmode = 'debug';      // not its dungeon, which is built again from its number for the sculpture, by the rules it was made with
  }
  tell('on');
}
function head(on) { const to = wayOut(now.squares, on, { upwards: game.state.style === 'sokoban' }); if (!to) { say(on ? 'There is no way on from this level.' : 'There is no way back from this level.'); return; } trek = Object.assign(new Walk(to), { on, level: game.state.here?.level }); }
const MORE = [
  { name: 'exit', about: 'debug: walk to the way down', own: true, run: () => head(true) }, { name: 'entrance', about: 'debug: walk to the way up', own: true, run: () => head(false) },
  { name: 'testroom', about: 'debug: all the gear there is, by type', own: true, run: () => tell('go', { floor: 1 }) }, { name: 'creatures', about: 'debug: every creature there is, at peace', own: true, run: () => tell('go', { floor: 2 }) },
  { name: 'back', about: 'debug: back from the test place', own: true, run: () => tell('go', { floor: 0 }) },
];
own.push({ name: 'debug', about: 'switch debug mode on or off', own: true, run: () => { if (now.on) { trek = null; tell('off'); } else turnOn(); } });

// ---- walking by itself ----
function step() {
  if (!trek) return; const { session, state } = game, ask = session?.ask; if (!session || document.body.dataset.screen !== 'play' || !now.on || state.here?.level !== trek.level) { trek = null; return; } if (!ask || game.map.away) return;
  if (ask.kind !== 'command' || game.dialogs.open) { if (ask.kind === 'key') trek.refused(); game.press('\x1b'); return; }
  const a = trek.go(now.squares, state.cursor), { on } = trek;
  if (a.step >= 0) game.press(keyOf(RING[a.step])); else if (a.clear) tell('clear', a.clear); else if (a.leap) { trek = null; say('There is no way there on foot, so you are simply there.'); tell('leap', { x: a.leap.x, y: a.leap.y }); }
  else { trek = null; say(a.done === 'there' ? (on ? 'This is the way on.' : 'This is the way back.') : 'Something is in the way.'); }
}
setInterval(step, PACE); for (const t of ['keydown', 'pointerdown', 'wheel']) addEventListener(t, (e) => { if (e.isTrusted) trek = null; }, { capture: true, passive: true });      // whoever does something wants to go themselves

// ---- what there is to see ----
const sign = Object.assign(document.createElement('div'), { id: 'debugSign', hidden: true }); $('game').append(sign);
function show() {
  for (const c of MORE) { const i = own.indexOf(c); if (now.on && i < 0) own.push(c); else if (!now.on && i >= 0) own.splice(i, 1); }
  sign.hidden = !now.on && !marked(); sign.textContent = now.on ? 'Debug mode' : 'Debug mode is off, and this game does not count'; document.body.toggleAttribute('data-debug-game', marked());
  const { state, stage } = game; if (now.on && stage && state.hero && !state.here?.hidden) { chart ||= new Chart(stage); chart.draw(now.squares, state); } else chart?.hide();
}
// Nothing of such a game can be shared, and the title does not pretend that the browser was at fault.
new MutationObserver(() => { const s = document.body.dataset.screen; if (s === 'title') { chart?.hide(); if (marked() && $('titleNote').textContent) $('titleNote').textContent = 'That was a debug game, so it was not kept.'; } if (s !== 'play') trek = null; }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
window.clayDebug = { get now() { return now; }, get trek() { return trek; }, get chart() { return chart; }, tell, head, marked };
