// Puts the pieces together: engine session -> state and director -> view and UI, and answers back again.
import './style.css';
import { HERO } from './protocol.js';
import { Atlas } from './game/atlas.js';
import { Director } from './game/director.js';
import { Session } from './game/session.js';
import { State } from './game/state.js';
import * as shelf from './models/shelf.js';
import { feat } from './game/feats.js';
import { readScores } from './game/scores.js';
import { arrowsOn, settings } from './settings.js';
import * as sound from './sound/player.js';
import * as storage from './storage.js';
import { Bag } from './ui/bag.js';
import { Chooser } from './ui/chooser.js';
import { Dialogs } from './ui/dialogs.js';
import { Hud } from './ui/hud.js';
import { gameKey, useDigits, walk } from './ui/input.js';
import { TowerMap } from './ui/tower.js';
import { picture } from './view/icons.js';
import { Actors } from './view/actors.js';
import { Stage } from './view/stage.js';
import { Terrain } from './view/terrain.js';
import { TitleSet } from './view/title.js';

const $ = (id) => document.getElementById(id), show = (screen) => { document.body.dataset.screen = screen; };
let stage, terrain, actors, titleSet, session = null, director = new Director(), saved = null, keep = {}, playing = null, waiting = [], lastKey = 0, moves = 0, checked = 0, atlas = new Atlas(), going = null;
const hud = new Hud(director.state);
const bag = new Bag({ hero: () => director.state.hero, health: () => +director.state.status.hp, aside: (px) => stage?.aside(px) });
const map = new TowerMap({ dock: $('map'), hero: () => director.state.hero, walk: (x, y) => { going = { x, y }; } });
const dialogs = new Dialogs($('dialog'), (a) => session?.answer(a), bag, map); dialogs.picture = picture;

try { stage = new Stage($('view')); terrain = new Terrain(stage); actors = new Actors(stage, terrain); titleSet = new TitleSet(stage); } catch (e) { fail('This game needs WebGL, and this browser could not start it.', e); }

// What each cue sounds like. A cue that is hurried past makes no noise, but good news is never lost.
if (actors) actors.onCue = (c, hurry) => {
  const news = c.do === 'achievement' && feat(c); if (news) hud.banner(news);
  if (hurry && !news) return;
  switch (c.do) {
    case 'sound': sound.play(c.name, c.volume); break; case 'tune': sound.playTune(c.instrument, c.notes, c.volume); break; case 'bell': sound.play('clay_bell', 40); break;
    case 'achievement': if (news) sound.play(c.id ? 'clay_feat' : 'clay_stronger', 70); else if (c.moment === 5) sound.play('clay_weaker', 70); break;
    case 'move': if (c.key === HERO && !c.far) sound.play('clay_step', 50); break; case 'attack': setTimeout(sound.play, 110, c.hit ? 'clay_hit' : 'clay_miss', 60); break;
    case 'hurt': sound.play('clay_hurt', 60); break; case 'die': sound.play('clay_die', 60); break; default:
  }
};

function fail(text, e) { console.error(e); $('troubleText').textContent = text; $('troubleMore').textContent = String(e?.message || e?.error || e || ''); show('trouble'); }

// What a new player starts with. NetHack asks its own questions at the end of a game, as it should.
const CHOICES = { disclose: 'ni na nv ng nc no', bones: true };
const aboutNow = () => { const s = director.state.status; return `${s.title}, ${director.state.place.replace('Dlvl:', 'level ')}, turn ${s.time}`; };
const record = (files, extra) => ({ files, places: [...bag.places], atlas: atlas.save(), options: playing, about: aboutNow(), said: director.state.messages.slice(-40), ...extra });
// Every so often, and whenever the page is hidden, keep the game so far. It is one game, not a way to undo it.
function check(now) { if (playing?.playmode === 'debug' || session?.ask?.kind !== 'command' || (!now && (++moves < 12 || performance.now() - checked < 8000))) return; moves = 0; checked = performance.now(); session.checkpoint(); }

// The whole dungeon: NetHack's #overview, asked for as a menu.
function openMap() { if (session?.ask?.kind !== 'command' || dialogs.open) { if (!dialogs.open) hud.say(['Answer the question first, then look at the map.']); return; } press('m'); press('\x0f'); }
// On the way to some stairs, by NetHack's own travel command. Anything else it asks puts an end to that.
function onward(ask) {
  if (!going) return false; const to = going;
  if (ask.kind === 'command' && !to.asked) { to.asked = true; session.answer({ key: '_' }); return true; }
  if (ask.kind === 'menu' && ask.how === 'none' && to.asked && /^Tip:/.test(ask.items[0]?.text)) { session.answer({ picks: null }); return true; }      // NetHack explains, once, how to point at a square
  going = null; if (ask.kind !== 'position') return false; session.answer({ x: to.x, y: to.y }); return true;
}

function begin(options, { files = {}, places = [], atlas: maps, said = [] } = {}) {
  playing = options; moves = 0; useDigits(false);
  bag.places = new Map(places); setTimeout(() => bag.warm(), 1500); atlas = new Atlas(maps); going = null; map.start(atlas); map.noting = false;
  director = new Director(new State()); hud.setState(director.state); dialogs.close(); actors.gear = null; terrain.enter('main', ''); stage.mood([]); actors.play([[{ do: 'reset' }]]); waiting = []; show('loading'); titleSet.hide();
  session = new Session({
    onTurn(m) {
      if (document.body.dataset.screen === 'loading') show('play');
      for (const e of m.events) if (e.t === 'numberpad') useDigits(e.on); else if (e.t === 'pack') hud.pack(e.items, picture); else if (e.t === 'packfocus') $('pack').focus();
      const { steps, messages } = director.take(m.events);
      if (said.length) { hud.recall(said.slice(-8)); director.state.messages.unshift(...said); said = []; }
      actors.play(steps); hud.status(); if (messages.length) hud.say(messages);
      if (m.ask.kind === 'command') { atlas.note(director.state); if (map.warm() && director.state.here) map.note(atlas.get(director.state.here.level)); check(false); }
      if (onward(m.ask)) return;
      actors.mark(m.ask.kind === 'position' ? director.state.cursor : null);
      const open = dialogs.show(m.ask); if (!open || dialogs.open?.through) $('view').focus({ preventScroll: true });
      const again = m.ask.kind === 'command' && dialogs.again;
      if (waiting.length) press(waiting.shift());
      else if (m.ask.kind === 'command' && map.noting) { map.noting = false; openMap(); }      // back to the floor the note is on
      else if (again) { const hp = +director.state.status.hp; if (again === 'back' || hp >= bag.hp) press('i'); else dialogs.again = null; }      // back to the sack, unless something bit
    },
    onCheckpoint(m) { storage.saveGame(record(m.files)); if (Object.keys(m.keep).length) storage.saveKeep(keep = { ...keep, ...m.keep }); },
    async onOver(m) {
      const real = playing?.playmode !== 'debug';      // debug games are for trying things: they leave nothing behind
      if (real) storage.saveKeep(keep = { ...(m.keep || {}) });
      session = null; dialogs.close(); const { steps, messages } = director.take(m.events); actors.play(steps); hud.status(); hud.say(messages);
      if (m.how === 'saved') { const ok = real && await storage.saveGame(record(m.files)); await title(ok ? 'Saved. See you soon.' : 'This browser would not store the save, so it could not be kept.'); return; }
      if (real) await storage.clearGame(); const won = /\bwhen you ascended\b/i.test((m.text || []).join(' ')); theEnd(m.text, won); sound.play(won ? 'clay_feat' : 'clay_end', 70); setTimeout(() => show('over'), won ? 2600 : 900);
    },
    onCrash(m) { session = null; fail('The dungeon fell in. You can carry on from a moment ago.', m); },
  });
  session.start({ options: { legacy: true, ...options }, choices: CHOICES, files: { ...keep, ...files }, said });
}

// NetHack draws its gravestone with punctuation. Lift the words off it and carve them into ours.
function theEnd(lines, won) {
  const h = $('overScreen').querySelector('h1'); h.className = won ? 'won' : 'sr'; h.textContent = won ? 'You ascended!' : 'The end';
  const words = lines.map((l) => /\|(.*)\|/.exec(l)?.[1].trim()).filter((t) => t && !/^[*\s]+$/.test(t)), grave = lines.findLastIndex((l) => /_\)?_*$|\/\\/.test(l));
  $('stone').hidden = !words.length; $('stone').replaceChildren(...['Rest in peace', ...words].map((t, i) => { const p = document.createElement(i ? 'p' : 'h2'); p.textContent = t; return p; }));
  $('endText').textContent = (words.length ? lines.slice(grave + 1) : lines).map((l) => l.trim()).filter(Boolean).join('\n');
}

async function title(note = '') { terrain.reset(); terrain.enter('main', ''); stage.mood([]); titleSet.show(); [saved, keep] = await Promise.all([storage.loadGame(), storage.loadKeep()]); $('scores').hidden = !readScores(keep['/record']).length; $('resume').hidden = !saved; $('savedAbout').textContent = saved?.about || ''; $('titleNote').textContent = note; $('play').textContent = saved ? 'New game' : 'Play'; show('title'); ($('resume').hidden ? $('play') : $('resume')).focus(); }

function press(k) {
  if (!session) return;
  if (dialogs.open) { dialogs.key(k); return; }
  if (!session.ask) { if (waiting.length < 6) waiting.push(k); return; }
  bag.asked = k; session.answer({ key: k });
}

addEventListener('keydown', (e) => {
  if (document.body.dataset.screen !== 'play' || $('settings').open) return;
  if (dialogs.open?.arrow?.(e.key)) { e.preventDefault(); return; }
  const k = gameKey(e); if (k === null) return;
  if (dialogs.open?.typing) { if (k === '\x1b') { e.preventDefault(); dialogs.key(k); } return; }
  if (e.target.closest?.('button') && (k === '\r' || k === ' ')) return;
  e.preventDefault();
  if (e.repeat) { const now = performance.now(); if (now - lastKey < 130 || !session?.ask) return; }
  lastKey = performance.now(); if (k === '\x0f' && !dialogs.open) openMap(); else press(k);
});
const click = (e, look) => {
  const at = stage.squareAt(e.clientX, e.clientY); if (!at || !session?.ask) return;
  if (dialogs.open) { dialogs.open.click?.(at); return; }
  if (at.x > 0 && at.x < 80 && at.y >= 0 && at.y < 21) session.answer(look ? { ...at, look } : at);
};
// Touch: tap to walk, hold to look, two fingers to come closer or step back.
const fingers = new Map(); let spread = 0, held = 0, ignore = false; const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
$('view').addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') { ignore = false; return; } if (!fingers.size) ignore = false; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearTimeout(held);
  if (fingers.size === 2) { spread = gap(); ignore = true; } else held = setTimeout(() => { if (fingers.size === 1) { ignore = true; click(e, true); } }, 550);
});
$('view').addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > 8) clearTimeout(held); if (fingers.size < 2) return; f.x = e.clientX; f.y = e.clientY; const now = gap(); if (spread) stage.zoomBy(spread / now); spread = now; });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('view').addEventListener(t, (e) => { fingers.delete(e.pointerId); spread = 0; clearTimeout(held); });
$('view').addEventListener('click', (e) => { if (!ignore) click(e, false); ignore = false; });
$('view').addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') click(e, true); });
$('view').addEventListener('wheel', (e) => { e.preventDefault(); stage.zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
for (const b of document.querySelectorAll('[data-key]')) b.onclick = () => { press(dialogs.open?.bag ? '\x1b' : b.closest('#pad') ? walk(b.dataset.key) : b.dataset.key === 'ctrl-d' ? '\x04' : b.dataset.key); $('view').focus({ preventScroll: true }); };
$('map').onclick = $('mapButton').onclick = openMap;
$('save').onclick = () => { if (!session?.save()) hud.say(['Answer the question first, then save.']); };
$('play').onclick = () => { if (saved) $('sure').showModal(); else choose(); };
$('sure').onclose = () => { if ($('sure').returnValue === 'yes') choose(); $('sure').returnValue = ''; };
$('resume').onclick = () => begin(saved.options || {}, saved);
$('again').onclick = () => choose(); $('scores').onclick = () => scores(); for (const b of document.querySelectorAll('.home')) b.onclick = () => title();
for (const e of ['pointerdown', 'keydown']) addEventListener(e, sound.wake, { capture: true });
addEventListener('visibilitychange', () => { if (document.hidden) check(true); });

// Who to be, then in.
const beside = () => (innerWidth >= 900 ? Math.min(560, innerWidth * 0.5) : 0);
const chooser = new Chooser($('heroScreen'), { onPlay: (o) => { storage.clearGame(); begin(o); }, onBack: () => title(), onLook: (model) => { titleSet.choose(model); frame(); } });
// Keep the hero clear of the form, beside it or above it, also when a phone is turned.
const frame = () => { stage.aside(beside()); stage.look(stage.goal.x, beside() ? 0.1 : 1.9, true); };
addEventListener('resize', () => { if (document.body.dataset.screen === 'hero') frame(); });
function choose() { show('hero'); chooser.open(); }
function scores() {
  const list = readScores(keep['/record']), t = $('scoreList'); show('scores');
  t.replaceChildren(...list.slice(0, 20).map((s, i) => { const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('p'), n = document.createElement('span'); n.textContent = i + 1; b.textContent = `${s.name}, ${s.points.toLocaleString()} points`; p.textContent = `${s.align} ${s.gender} ${s.race} ${s.role}: ${s.how}, deepest level ${s.deepest}, ${s.when}`; li.append(n, b, p); return li; }));
}
// Settings that belong to this browser.
const arrows = () => { document.body.dataset.arrows = arrowsOn(); $('arrows').checked = arrowsOn(); };
const corner = () => { $('showMap').checked = settings.get('map'); document.body.dataset.map = settings.get('map'); map.settle(); };
$('showMap').onchange = (e) => { settings.set('map', e.target.checked); corner(); }; corner();
$('volume').value = settings.get('volume'); $('volume').oninput = (e) => { settings.set('volume', +e.target.value); sound.volume(); }; $('volume').onchange = () => sound.play('canine_yip'); $('arrows').onchange = (e) => { settings.set('arrows', e.target.checked); arrows(); }; arrows();
for (const b of document.querySelectorAll('.settings')) b.onclick = () => $('settings').showModal();
$('settings').addEventListener('click', (e) => { if (e.target === $('settings') || e.target.closest('.close')) $('settings').close(); });
$('settings').addEventListener('close', () => { if (document.body.dataset.screen === 'play') $('view').focus({ preventScroll: true }); });

// For tests and tinkering.
window.clayhack = { begin, sound, get session() { return session; }, get state() { return director.state; }, get dialogs() { return dialogs; }, get atlas() { return atlas; }, map, openMap, bag, stage, actors, terrain, shelf, press, titleSet, HERO };

if (stage) {
  // Sculpt what every game needs while the title is up.
  for (const [name, letter, color] of [['valkyrie', '@', 15], ['kitten', 'f', 15]]) shelf.get({ kind: 'creature', name, letter, color });
  shelf.get({ kind: 'object', name: 'clay', cls: 'rock', color: 7 }); for (const sym of ['S_room', 'S_vwall', 'S_corr']) for (let variant = 0; variant < 3; variant++) shelf.get({ kind: 'terrain', sym, color: 7, variant });
  title();
}
