// Puts the pieces together: engine session -> state and director -> view and UI, and answers back again.
import './style.css';
import { HERO } from './protocol.js';
import { Director } from './game/director.js';
import { Session } from './game/session.js';
import { State } from './game/state.js';
import * as shelf from './models/shelf.js';
import * as storage from './storage.js';
import { Bag } from './ui/bag.js';
import { Dialogs } from './ui/dialogs.js';
import { Hud } from './ui/hud.js';
import { gameKey } from './ui/input.js';
import { Actors } from './view/actors.js';
import { Stage } from './view/stage.js';
import { Terrain } from './view/terrain.js';
import { TitleSet } from './view/title.js';

const $ = (id) => document.getElementById(id), show = (screen) => { document.body.dataset.screen = screen; };
let stage, terrain, actors, titleSet, session = null, director = new Director(), saved = null, waiting = [], lastKey = 0;
const hud = new Hud(director.state);
const bag = new Bag({ hero: () => director.state.hero, health: () => +director.state.status.hp, aside: (px) => stage?.aside(px) });
const dialogs = new Dialogs($('dialog'), (a) => session?.answer(a), bag);

try { stage = new Stage($('view')); terrain = new Terrain(stage); actors = new Actors(stage, terrain); titleSet = new TitleSet(stage); } catch (e) { fail('This game needs WebGL, and this browser could not start it.', e); }

function fail(text, e) { console.error(e); $('troubleText').textContent = text; $('troubleMore').textContent = String(e?.message || e?.error || e || ''); show('trouble'); }

function begin(files, places = []) {
  bag.places = new Map(places); setTimeout(() => bag.warm(), 1500);
  director = new Director(new State()); hud.setState(director.state); dialogs.close(); actors.play([[{ do: 'reset' }]]); waiting = []; show('loading'); titleSet.hide();
  session = new Session({
    onTurn(m) {
      if (document.body.dataset.screen === 'loading') show('play');
      const { steps, messages } = director.take(m.events);
      actors.play(steps); hud.status(); if (messages.length) hud.say(messages);
      actors.mark(m.ask.kind === 'position' ? director.state.cursor : null);
      const open = dialogs.show(m.ask); if (!open || dialogs.open?.through) $('view').focus({ preventScroll: true });
      const again = m.ask.kind === 'command' && dialogs.again;
      if (waiting.length) press(waiting.shift());
      else if (again) { const hp = +director.state.status.hp; if (again === 'back' || hp >= bag.hp) press('i'); else dialogs.again = null; }      // back to the sack, unless something bit
    },
    async onOver(m) {
      session = null; dialogs.close(); const { steps, messages } = director.take(m.events); actors.play(steps); hud.status(); hud.say(messages);
      if (m.how === 'saved') { const s = director.state.status; const ok = await storage.saveGame({ files: m.files, places: [...bag.places], about: `${s.title}, ${director.state.place.replace('Dlvl:', 'level ')}, turn ${s.time}` }); await title(ok ? 'Saved. See you soon.' : 'This browser would not store the save, so it could not be kept.'); return; }
      await storage.clearGame(); theEnd(m.text); setTimeout(() => show('over'), 900);
    },
    onCrash(m) { session = null; fail('The dungeon fell in. Your last save is still safe.', m); },
  });
  session.start({}, files);
}

// NetHack draws its gravestone with punctuation. Lift the words off it and carve them into ours.
function theEnd(lines) {
  const words = lines.map((l) => /\|(.*)\|/.exec(l)?.[1].trim()).filter((t) => t && !/^[*\s]+$/.test(t)), grave = lines.findLastIndex((l) => /_\)?_*$|\/\\/.test(l));
  $('stone').hidden = !words.length; $('stone').replaceChildren(...['Rest in peace', ...words].map((t, i) => { const p = document.createElement(i ? 'p' : 'h2'); p.textContent = t; return p; }));
  $('endText').textContent = (words.length ? lines.slice(grave + 1) : lines).map((l) => l.trim()).filter(Boolean).join('\n');
}

async function title(note = '') { titleSet.show(); saved = await storage.loadGame(); $('resume').hidden = !saved; $('savedAbout').textContent = saved?.about || ''; $('titleNote').textContent = note; $('play').textContent = saved ? 'New game' : 'Play'; show('title'); ($('resume').hidden ? $('play') : $('resume')).focus(); }

function press(k) {
  if (!session) return;
  if (dialogs.open) { dialogs.key(k); return; }
  if (!session.ask) { if (waiting.length < 6) waiting.push(k); return; }
  bag.asked = k; session.answer({ key: k });
}

addEventListener('keydown', (e) => {
  if (document.body.dataset.screen !== 'play') return;
  if (dialogs.open?.arrow?.(e.key)) { e.preventDefault(); return; }
  const k = gameKey(e); if (k === null) return;
  if (dialogs.open?.typing) { if (k === '\x1b') { e.preventDefault(); dialogs.key(k); } return; }
  if (e.target.closest?.('button') && (k === '\r' || k === ' ')) return;
  e.preventDefault();
  if (e.repeat) { const now = performance.now(); if (now - lastKey < 130 || !session?.ask) return; }
  lastKey = performance.now(); press(k);
});
const click = (e, look) => {
  const at = stage.squareAt(e.clientX, e.clientY); if (!at || !session?.ask) return;
  if (dialogs.open) { dialogs.open.click?.(at); return; }
  if (at.x > 0 && at.x < 80 && at.y >= 0 && at.y < 21) session.answer(look ? { ...at, look } : at);
};
$('view').addEventListener('click', (e) => click(e, false));
$('view').addEventListener('contextmenu', (e) => { e.preventDefault(); click(e, true); });
$('view').addEventListener('wheel', (e) => { e.preventDefault(); stage.zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
for (const b of document.querySelectorAll('[data-key]')) b.onclick = () => { press(dialogs.open?.bag ? '\x1b' : b.dataset.key); $('view').focus({ preventScroll: true }); };
$('save').onclick = () => { if (!session?.save()) hud.say(['Answer the question first, then save.']); };
$('play').onclick = () => { if (!saved || confirm('Start a new game? Your saved game will be lost when this one ends or is saved.')) begin({}); };
$('resume').onclick = () => begin(saved.files, saved.places);
$('again').onclick = () => begin({}); for (const b of document.querySelectorAll('.home')) b.onclick = () => title();
addEventListener('beforeunload', (e) => { if (session) e.preventDefault(); });

// For tests and tinkering.
window.clayhack = { get session() { return session; }, get state() { return director.state; }, get dialogs() { return dialogs; }, bag, stage, actors, terrain, shelf, press, HERO };

if (stage) {
  // Sculpt what every game needs while the title is up.
  for (const [name, letter, color] of [['valkyrie', '@', 15], ['kitten', 'f', 15]]) shelf.get({ kind: 'creature', name, letter, color });
  shelf.get({ kind: 'object', name: 'clay', cls: 'rock', color: 7 }); for (const sym of ['S_room', 'S_vwall', 'S_corr']) for (let variant = 0; variant < 3; variant++) shelf.get({ kind: 'terrain', sym, color: 7, variant });
  title();
}
