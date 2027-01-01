// Puts the pieces together: engine session -> state and director -> view and UI, and answers back again.
import './style.css';
import { sheets } from './ui/clay.js';
import { Vector2 } from 'three';
import { HERO } from './protocol.js';
import { Atlas, kindOf } from './game/atlas.js';
import { hourOf } from './game/clock.js';
import { Director } from './game/director.js';
import { Session } from './game/session.js';
import { Stairs } from './game/stairs.js';
import { State } from './game/state.js';
import { lessons } from './game/tutorial.js';
import { earned } from './game/earned.js';
import * as shelf from './models/shelf.js';
import { feat } from './game/feats.js';
import { Loot } from './game/loot.js';
import { among, settle } from './game/extras.js';
import { Wiring } from './game/wiring.js';
import { Pile } from './game/pile.js';
import { ROLES, kinOf, roleOf } from './game/roles.js';
import { readScores } from './game/scores.js';
import { Belt } from './game/belt.js';
import { Satchel, signOf as bagSign } from './game/satchel.js';
import { Spells, signOf } from './game/spells.js';
import { settings, teaching, touch } from './settings.js';
import * as sound from './sound/player.js';
import * as storage from './storage.js';
import { gameOf, grown } from './game/progress.js';
import * as venue from './game/venue.js';
import { comesFrom, fresh, only } from './view/keeps.js';
import { latest } from './view/whoops.js';
import { Bag } from './ui/bag.js';
import { Box } from './ui/box.js';
import { hides, roomy } from './ui/carry.js';
import { Cast, Chooser } from './ui/chooser.js';
import { Drawers } from './ui/drawer.js';
import { Dialogs } from './ui/dialogs.js';
import { graphics } from './ui/graphics.js';
import * as kneading from './ui/kneading.js';
import { dies, fateful, lives } from './ui/bench/asking.js';
import { Hud } from './ui/hud.js';
import { TextMap } from './ui/textmap.js';
import { BeltPanel } from './ui/belt.js';
import { CounterPanel } from './ui/counter.js';
import { readingsIn } from './game/reading.js';
import { PilePanel } from './ui/pile.js';
import { Pouch } from './ui/pouch.js';
import { Reading } from './ui/reading.js';
import { SpellBook } from './ui/spellbook.js';
import { Clipboard, canClip } from './ui/clipboard.js';
import { HOLE_AT, Strings } from './ui/string.js';
import { longAt } from './view/hand.js';
import { SettingsCard } from './ui/settings-card.js';
import { inWords, tour } from './ui/trophy.js';
import { digitsOn, useDigits, walk } from './ui/input.js';
import { share } from './ui/share.js';
import { Keyboard } from './ui/controls/keyboard.js';
import { Pointer } from './ui/controls/pointer.js';
import { Fingers } from './ui/controls/fingers.js';
import { Thumb } from './ui/controls/thumb.js';
import { bend, stops, watch } from './game/footing.js';
import { LOOT } from './ui/prompts.js';
import { Quick } from './ui/quick.js';
import { Gamepad } from './ui/controls/gamepad.js';
import { move, reachable } from './ui/focus.js';
import { Wheel } from './ui/wheel.js';
import { DELTA, RING, ahead, asksWay, begins, sector, stepKey, wayKeys, waysIn } from './ui/controls/schemes.js';
import { TowerMap } from './ui/tower.js';
import { picture } from './view/icons.js';
import { Actors } from './view/actors.js';
import { Ending } from './view/ending.js';
import { Setting } from './view/setting.js';
import { PileView } from './view/pile.js';
import { Passage } from './view/passage.js';
import { furnish } from './view/shop.js';
import { Stage } from './view/stage.js';
import { Terrain } from './view/terrain.js';
import { hired } from './view/sculptor.js';
import { sculptsAt } from './view/shed.js';
import { TitleSet } from './view/title.js';

const held = graphics('Play anyway'); if (held) await held;      // only when there is something to say, as ui/bench comes after this and counts on it
const $ = (id) => document.getElementById(id), show = (screen) => { document.body.dataset.screen = screen; view(); };
let stage, terrain, actors, titleSet, finale, setting, heap = null, session = null, director = new Director(), saved = null, keep = {}, playing = null, waiting = [], half = false, moves = 0, checked = 0, atlas = new Atlas(), going = null, stairs = new Stairs(), trip = null, ended = null, place = null, next = null, moved = null;      // ended: the last game, for its link. place: where the sculptor works (game/venue.js). next: the same after the last game, until they get there, and moved: once that is kept
const SMALL = matchMedia('(max-width: 899px), (max-height: 600px)'), small = () => SMALL.matches;
const hud = new Hud(director.state);
const textMap = new TextMap($('text'), (sq, right) => at(sq, right));
const kin = () => kinOf(director.state, atlas.begun || (playing?.role && playing)), hero = () => director.state.hero && { ...director.state.hero, level: +director.state.status.level || 1, kin: kin(), wears: director.state.gear?.worn };
const bag = new Bag({ hero, health: () => +director.state.status.hp, aside: (px) => stage?.aside(px), menus: () => settings.get('controls') === 'clayhack', dock: $('sack'), satchel: new Satchel(), bench: benchBox,
  send: soon, then: (f) => { later = f; } }), { satchel } = bag;
const box = new Box({ hero, bag, act: (what) => session?.answer(loot.do(what)), refuses: (item, now) => loot.refuses(item, now), about: aboutThing, menus: bag.menus }), loot = new Loot({ can: () => box.warm() });
// What lies at the hero's feet, on a copy of the tile. Not for a hero who cannot see it, or is somewhere else than on the map.
const pile = new Pile({ can: () => !!heap?.warm() && !settings.get('text') && !!director.state.hero && !director.state.here?.hidden && !director.state.gear?.flags.includes('blind') });
const spread = new PilePanel({ view: () => heap, at: () => director.state.hero, room: () => ({ ...clear(), hud: touch.matches ? innerHeight - 8 : $('hud').getBoundingClientRect().top }), send: (f) => dialogs.answer(f(pile)), then: (f) => { later = f; } });
const map = new TowerMap({ hero, walk: (x, y) => { going = { x, y }; } });
// The spell book. What the player does while NetHack asks for a spell, other than picking one, happens `later`: as soon as that menu is out of the way.
let later = null; const spells = new Spells(), book = new SpellBook({ dock: $('spells'), spells, power: () => +director.state.status.power || 0, press, then: (f) => { later = f; }, room: clear, opened: () => { if (tight()) reading.close(); if (belt.open && tight() && !placed()) panel.close(); }, bench: benchBox, cast: (name) => soon(() => spells.cast(name)) });
// The belt, which works the same way.
const belt = new Belt(), panel = new BeltPanel({ dock: $('belt'), belt, shots: () => director.state.shots, then: (f) => { later = f; }, room: beltRoom, opened: () => { if (tight()) reading.close(); if (spells.open && tight() && !placed()) book.close(); }, bench: benchBox, send: soon });
// Everything else there is to throw, in the pouch at the end of the belt. It opens where the belt is, and borrows the picture of an open box.
const pouch = new Pouch({ belt, view: () => (box.warm() ? box.view : null), room: beltRoom, tossed: () => panel.view?.cheer('else') });
// Where the book may go: at the right, between the top of the window and the buttons. A list of what the hero carries that is always open is in the way
// there. Then the book goes beside it, or, where that would hide the hero in the middle of the window, at the left, between the messages and the hero's card.
let bench = null;      // how far up the bench comes, in a window of that size. On a phone it is out of sight while something is asked, and what is open must not take its place for that
function clear() {
  const box = (id) => { const e = $(id), r = e.getBoundingClientRect(); return e.hidden || !r.width ? null : r; }, tools = box('kit') || box('tools'), pack = box('pack'), small = innerWidth <= 700, beside = (r) => (r ? innerWidth - r.left + 10 : 0);
  // On a touch screen the hero's card is a strip at the top, and at the bottom are only the corners.
  const kit = touch.matches && box('kit'), size = `${innerWidth} ${innerHeight}`, high = kit ? innerHeight - kit.top : small && innerHeight > innerWidth && bench?.size === size ? bench.high : 0; if (kit) bench = { size, high };
  if (touch.matches) return { top: Math.max($('hud').classList.contains('open') ? 0 : box('hud')?.bottom ?? 0, small ? pack?.bottom ?? 0 : 0) + 8, right: Math.max(8, small ? 0 : beside(pack)), bottom: high + 10 };
  if (pack && !small && innerWidth / 2 - beside(pack) < 350) return { left: 14, top: 176, bottom: innerHeight - (box('hud')?.top ?? innerHeight) + 12 };
  return { top: (small ? pack?.bottom ?? 0 : 0) + 12, right: Math.max(small ? 8 : 14, small ? 0 : beside(pack)), bottom: innerHeight - (tools?.top ?? innerHeight) + 12 };
}
// What is picked from any of them is told to NetHack when it waits for a command. Another of them that is asking something is put off for it.
function soon(make) { const go = () => session.answer(make()); if (session?.ask?.kind === 'command') go(); else if (dialogs.open?.keeps?.dock) dialogs.open.keeps.leave(go); else if (!session?.ask) later = go; }
// The player has said where at least one of them goes, so they need not make room for each other. And the bench, which they are carried back to.
function placed() { return !!(book.carry.spot || panel.carry.spot); }
function benchBox() { const r = $('kit').getBoundingClientRect(); return r.width ? r : null; }
// The belt goes there too, but it is wide, and must not hide the hero in the middle. With the book open it goes to the other side, unless there is no
// room for both: then the one opened last is there. On a phone it is one row that slides, below the hero, or on an upright one above them (over: how far down that begins).
const tight = () => innerWidth <= 1000 || !$('pack').hidden;
function beltRoom() {
  const r = clear(), half = innerWidth / 2, low = touch.matches ? r.bottom : innerHeight - $('hud').getBoundingClientRect().top + 12, booked = spells.open && book.home;      // booked: also when it has been carried off since, or the belt would change sides under the player's hand
  if (panel.carry.spot) { const b = $('belt').getBoundingClientRect(), far = b.left + b.width / 2 > half; return { ...(far ? { right: Math.max(14, innerWidth - b.right) } : { left: Math.max(14, b.left) }), top: 12, bottom: low, width: half - 84 }; }
  if (innerWidth <= 700) return { left: 8, top: innerHeight / 2 + 34, bottom: r.bottom, width: innerWidth - 8, slides: true, over: innerHeight > innerWidth ? r.top : null };
  if (innerHeight <= 500) return booked || r.left != null ? { left: 14, top: 60, bottom: low, width: half - 70, slides: true, fades: true } : { left: half + 56, top: r.top, bottom: r.bottom, width: half - 56, slides: true };
  if (booked || r.left != null) return { left: 14, top: 176, bottom: low, width: half - 84 }; return { ...r, width: half - r.right - 70 };
}
{ const round = new ResizeObserver(() => { if (document.body.dataset.asks) return; book.settle(); panel.settle(); bag.settle(); spread.settle(); }); for (const id of ['tools', 'kit', 'corner', 'pack', 'hud', 'spells']) round.observe($(id)); }      // a question has the bench out of sight for a moment, and that makes no room
const dialogs = new Dialogs($('dialog'), (a) => session?.answer(loot.chosen(settle(a, extras))), bag, map, book, panel); dialogs.picture = picture; const reading = dialogs.reading = new Reading($('game'), { tile: () => { const h = director.state.hero; return h && terrain?.tile(h.x, h.y); } }); let turning = false; dialogs.pouch = pouch; dialogs.counter = new CounterPanel({ gold: () => +director.state.status.gold || 0 });
// A right-click on a thing while a container is open. What the hero has gets NetHack's own list, which takes a trip to the inventory.
function aboutThing(item, side, near) {
  if (side === 'sack') { dialogs.near = near; box.go({ menu: item }); return; } const ask = loot.inside(item), n = +box.count;
  dialogs.about(box, ask, near, (a) => { dialogs.container(box, loot.now); const p = a.picks?.[0]; if (p) box.go({ count: p.count > 0 ? p.count : n, ...ask.items[p.index].what }); });
}

try { stage = new Stage($('view')); terrain = new Terrain(stage); actors = new Actors(stage, terrain); actors.kin = kin; titleSet = new TitleSet(stage); finale = new Ending(stage); setting = new Setting(stage, titleSet, actors); map.passage = new Passage(stage, terrain, actors); map.game = stage; stage.lead = (dt) => map.drive(dt); map.onBack = () => { stage.goes(false); settings.set('view', 'third'); }; heap = new PileView($('dialog'), terrain); terrain.written = (x, y) => atlas.carvings.get(terrain.memory.place ?? director.state.here?.level, x, y); terrain.crew.book = () => atlas.builtOn(terrain.memory.place ?? director.state.here?.level); terrain.crew.game = () => atlas.seed; terrain.crew.claim = () => atlas.claim; terrain.crew.paused = () => !!map.box || stage.stands; terrain.crew.onChange = () => map.grow(); map.grown = (l) => terrain.crew.standing(atlas.built.get(l.level)); stage.hidden = () => !!trip || map.passage.waiting; } catch (e) { fail('This game needs WebGL, and this browser could not start it.', e); }

// What each cue sounds like. A cue that is hurried past makes no noise, but good news is never lost.
if (actors) actors.onCue = (c, hurry) => {
  const news = c.do === 'achievement' && feat(c); if (news) hud.banner(news);
  if (hurry && !news) return;
  switch (c.do) {
    case 'sound': sound.play(c.name, c.volume); break; case 'tune': sound.playTune(c.instrument, c.notes, c.volume); break; case 'bell': sound.play('clay_bell', 40); break;
    case 'achievement': if (news) sound.play(c.id ? 'clay_feat' : 'clay_stronger', 70); else if (c.moment === 5) sound.play('clay_weaker', 70); break;
    case 'move': if (c.key === HERO && !c.far) sound.play('clay_step', 50); break; case 'attack': setTimeout(sound.play, 210, c.hit ? 'clay_hit' : 'clay_miss', 60); break;
    case 'thrown': sound.play('swoosh', c.shot ? 45 : 28); break; case 'broken': sound.play(c.shell === 'glass' ? 'potion_crash_and_break' : 'egg_splatting', 75); break;
    case 'landed': if (c.on === 'body') sound.play('clay_hit', 60); else if (c.heft >= 10 && c.spin !== 'point') sound.play('thud', c.heft >= 60 ? 95 : 70); else sound.play('clay_step', 70); break;
    case 'plucked': sound.play('clay_pluck', 50); break; case 'pocketed': sound.play('clay_pocket', 60); break;
    case 'hurt': sound.play('clay_hurt', 60); break; case 'die': sound.play('clay_die', 60); break; default:
  }
};

function fail(text, e) { console.error(e); $('troubleText').textContent = text; $('troubleMore').textContent = String(e?.message || e?.error || e || ''); show('trouble'); }

// What a new player starts with. NetHack has no questions at the end of a game: it tells everything, and all of it goes in the treasure room.
const CHOICES = { disclose: '+i +a +v +g +c +o', bones: true };
const aboutNow = () => { const s = director.state.status; return `${s.title}, ${director.state.place.replace('Dlvl:', 'level ')}, turn ${s.time}`; };
const record = (files, extra) => ({ files, places: [...bag.places], atlas: atlas.save(), options: playing, about: aboutNow(), said: director.state.messages.slice(-40), ...extra });
// NetHack lays the hero's own things aside for the length of its tutorial, and no file of its has them: whoever went on from the middle of it would come out
// without them. So a tutorial that was left starts over instead, with the same hero. Nothing is lost by it but a few steps.
const learning = (about) => /, Tutorial:\d+, turn /.test(about || ''), inTutorial = () => /^Tutorial/.test(director.state.place); let taught = false;      // taught: the hero is in the tutorial
async function leaveTutorial() { session.stop(); session = trip = null; dialogs.close(); book.close(); panel.close(); bag.away(); map.clear(); await storage.saveGame(record({})); await title(); }
// Every so often, and whenever the page is hidden, keep the game so far. It is one game, not a way to undo it.
function check(now) {
  if (playing?.playmode === 'debug' || session?.ask?.kind !== 'command') return; if (taught !== inTutorial()) { now = true; taught = !taught; if (taught) settings.set('tutorial', false); }      // it is for the first game only, unless it is switched on again: kept at once, so that this game can be gone on with in its tutorial. And out of it there is something to lose
  if (!now && (++moves < 12 || performance.now() - checked < 8000)) return; moves = 0; checked = performance.now(); session.checkpoint();
}

// The whole dungeon: NetHack's #overview, asked for as a menu.
function openMap() { if (dialogs.open?.keeps) { dialogs.open.keeps.leave(openMap); return; } if (session?.ask?.kind !== 'command' || dialogs.open) { if (!dialogs.open) hud.say(['Answer the question first, then look at the map.']); return; } press('m'); press('\x0f'); }
// On the way to some stairs, by NetHack's own travel command. Anything else it asks puts an end to that.
function onward(ask) {
  if (!going) return false; const to = going;
  if (ask.kind === 'command' && !to.asked) { to.asked = true; session.answer({ key: '_' }); return true; }
  if (ask.kind === 'menu' && ask.how === 'none' && to.asked && /^Tip:/.test(ask.items[0]?.text)) { session.answer({ picks: null }); return true; }      // NetHack explains, once, how to point at a square
  going = null; if (ask.kind !== 'position') return false; session.answer({ x: to.x, y: to.y }); return true;
}
// The hero has taken some stairs. Ask for the list of levels, which takes no time in the game, and show the way they went. Not
// when keys are waiting: whoever types ahead is in a hurry.
function climb(ask) {
  if (!trip) return false; if (!trip.asked) { trip.asked = 1; session.answer({ key: 'm' }); return true; } if (trip.asked === 1 && !ask.tower) { trip.asked = 2; session.answer({ key: '\x0f' }); return true; }
  const t = trip; trip = null; if (!ask.tower) { map.clear(); return false; } if (waiting.length) map.clear(); else map.travel(ask, t, $('game'), sound.play, view); session.answer({ picks: null }); return true;
}

// The hands in a game belong to whoever made that hero. An old save may not say who that was.
hired(() => { const role = atlas.begun?.role || playing?.role; return role ? roleOf(role).model : null; });
// From the title: the hero that was chosen is taken out of their box and set down in the dungeon (view/setting.js).
const enter = (options, kept = {}) => begin(options, { ...kept, who: options.role ? ROLES.indexOf(roleOf(options.role)) : -1 });
function begin(options, { files = {}, places = [], atlas: maps, said = [], who = -1 } = {}) {
  shelf.busier(false);
  rouse(); finale.close(); playing = options; moves = 0; half = false; useDigits(false);
  const acts = who >= 0 && settings.get('stairs'), soon = (f, ms) => setTimeout(f, ms + (acts ? 3500 : 0)); let held = null, asks = null, lands = false;      // what can wait is made once the hero stands there. held: the first turn, until they are out of their box. asks: what the game wants to know then
  bag.places = new Map(places); soon(() => bag.warm(), 1500); soon(() => furnish(hourOf(atlas)), 2500); soon(() => heap?.warm(), 3000); soon(() => box.warm(), 4000); soon(() => map.prepare(), 4500); loot.stop(); box.close(); pile.stop(); heap?.end(); spells.stop(); book.close(); belt.stop(); panel.close(); bag.away(); satchel.stop(); later = null; soon(() => book.warm(), 5000); soon(() => panel.warm(), 5500); soon(() => finale.warm(), 6000); atlas = new Atlas(maps); stage.tell(hourOf(atlas), true); going = trip = null; taught = false; stairs = new Stairs(); map.start(atlas); map.noting = false; if (settings.get('stairs')) soon(() => map.passage?.warm(), 3500);
  director = new Director(new State(), atlas); hud.setState(director.state); dialogs.close(); reading.close(); terrain.memory.forget(); terrain.enter('main', ''); terrain.dressUp(); stage.mood([]); actors.finish(); actors.gear = null; actors.play([[{ do: 'reset' }]]); waiting = [];
  const away = () => { titleSet.hide(); if (shown() === 'setting') show('loading'); const f = held; held = null; f?.(); }; setting.stop(); delete document.body.dataset.setting;
  if (acts && setting.lift(who, { sound: sound.play, up: away })) { document.body.dataset.setting = true; show('setting'); } else { show('loading'); titleSet.hide(); }
  const on = {
    onAnswer: (ask, a) => { if (lives(ask, a)) { delete document.body.dataset.dead; actors.rise(FOG); wake(false); sound.play('squelch', 60); } if (!turning) reading.close(); loot.sent(ask, a); satchel.sent(ask); atlas.carvings.sent(ask, a); },      // what the player does next puts away what was read, but not what the game asks by itself
    onTurn(m) { if (shown() === 'setting') { held = () => on.onTurn(m); return; } turning = true; try { on.turn(m); } finally { turning = false; } },
    turn(m) {
      if (fateful(m.ask)) waiting = [];      // a key that was meant for the fight does not answer this
      if (document.body.dataset.screen === 'loading') show('play');
      for (const e of m.events) if (e.t === 'numberpad') useDigits(e.on); else if (e.t === 'pack') hud.pack(e.items, picture); else if (e.t === 'packfocus') $('pack').focus();
      if (wires.game === session) { const said = (e) => e.t === 'message'; actors.play(director.take(m.events.filter((e) => !said(e))).steps); hud.status(); textMap.draw(director.state, null); wires.hear(m.ask, m.events.filter(said).map((e) => e.text)); return; }      // somebody is at the options, in the box on the kiln
      const { steps, messages: all } = director.take(m.events); if (walked && m.ask.kind === 'command') { const why = stops(walked, director.state); walked = null; if (why) thumb.halt(why); }
      const messages = atlas.carvings.looking ? all.filter((t) => t !== 'You see no objects here.') : all;      // nobody asked about objects
      if (said.length) { hud.recall(said.slice(-8)); director.state.messages.unshift(...said); said = []; }
      // Some stairs: what is on the stage now has to stay there, to be put away.
      if (m.ask.kind === 'command' && !trip) { const t = stairs.step(director.state, atlas); if (t && settings.get('stairs') && !waiting.length && !document.hidden && !stage.calm) { trip = t; map.clear(); map.passage.leave(); } }
      actors.play(steps); hud.status(); textMap.draw(director.state, m.ask.kind === 'position' ? director.state.cursor : null); if (messages.length) hud.say(messages);
      const read = readingsIn(messages); for (const sq of atlas.carvings.note(director.state, read)) terrain?.recut(sq); if (read.length && !waiting.length && !settings.get('text')) reading.heard(read);
      if (m.ask.kind === 'command') { if (map.warm() && director.state.here) map.note(atlas.get(director.state.here.level)); stage.tell(hourOf(atlas)); check(false); }
      if (climb(m.ask) || onward(m.ask)) return;
      const p = pile.step(m.ask, { hp: +director.state.status.hp, messages, idle: !half && !waiting.length && !later && !dialogs.again && !map.noting && !atlas.carvings.looking }); if (p?.said) { hud.say(p.said); director.state.messages.push(...p.said); } if (p?.answer) { session.answer(p.answer); return; }
      const e = atlas.carvings.step(m.ask, director.state, { idle: !half && !waiting.length && !later && !pile.on && !dialogs.again && !map.noting }); if (e) { session.answer(e.answer); return; }
      const b = belt.step(m.ask, director.state.shots); if (b) { session.answer(b.answer); return; }
      const c = spells.step(m.ask, { sign: signOf(director.state), messages, idle: !belt.job && !half && !waiting.length && !later && !loot.on && !dialogs.again && !map.noting }); if (c) { session.answer(c.answer); return; }
      const k = satchel.step(m.ask, { sign: bagSign(director.state), messages, idle: !belt.job && !half && !waiting.length && !later && !loot.on && !pile.on && !dialogs.again && !map.noting }); if (k) { session.answer(k.answer); return; }
      const l = loot.step(m.ask, { hp: +director.state.status.hp, messages }); if (l?.answer) { session.answer(l.answer); return; }
      const own = window.clayBench?.asked(m.ask); if (own) { session.answer(own.answer); return; }
      const put = () => { if (!loot.on) box.close(); const open = p?.hold ? dialogs.spread(spread, pile.now) : l?.hold ? dialogs.container(box, loot.now) : dialogs.show(l?.show || among(m.ask, extras)); if (loot.on && !l?.hold && box.el) { $('dialog').prepend(box.behind()); $('dialog').classList.add('open'); } view(); actors.mark(m.ask.kind === 'position' ? director.state.cursor : null); for (const p of [book, panel, bag]) p.turn(dialogs.open?.keeps?.dock && dialogs.open.keeps !== p ? { kind: 'command' } : m.ask); handy(); if (open && thumb.mode === 'walk') thumb.halt('danger'); if (!open || dialogs.open?.through || (dialogs.open?.tablet && !document.body.dataset.pad)) $('view').focus({ preventScroll: true }); else if (document.body.dataset.pad && !card.open) move(top(), [0, 1]); };
      // The hero is dead. That is seen first: they sink down, and the light that was only imagined goes out. Then comes the question.
      if (dies(m.ask)) { later = null; falls = m.ask; document.body.dataset.dead = true; const shown = () => { if (falls !== m.ask) return; falls = null; if (session?.ask === m.ask) put(); }; actors.slump(shown, () => { wake(true); sound.play('clay_die', 70); }); let seen = -1, rounds = 0; const clock = () => { if (falls !== m.ask) return; if (stage.time === seen || !actors.death || ++rounds > 4) shown(); else { seen = stage.time; setTimeout(clock, 4000); } }; clock(); return; }      // the clock is for a page where nothing is drawn, because nobody sees it, or should anything else keep the hero from getting there
      asks = () => {
      put();
      const again = m.ask.kind === 'command' && dialogs.again;
      const f = later; later = null; if (f && m.ask.kind === 'command') f();
      else if (waiting.length) press(waiting.shift());
      else if (m.ask.kind === 'command' && map.noting) { map.noting = false; openMap(); }      // back to the floor the note is on
      else if (again) { const hp = +director.state.status.hp; if (again === 'back' || hp >= bag.hp) press('i'); else dialogs.again = null; }      // back to the sack, unless something bit
      };
      asks.ask = m.ask; if (!setting.on) { asks(); return; }
      if (!lands) { lands = true; if (!director.state.hero) setting.stop(); setting.put(() => { delete document.body.dataset.setting; if (session?.ask === asks.ask) asks(); }); }
    },
    onKept(kept) { if (playing?.playmode !== 'debug') storage.saveKeep(keep = storage.carry(keep, kept)); },
    onCheckpoint(m) { storage.saveGame(record(m.files)); if (Object.keys(m.keep).length) storage.saveKeep(keep = storage.carry(keep, m.keep)); },
    async onOver(m) {
      falls = null; const id = pieceId();
      const real = playing?.playmode !== 'debug';      // debug games are for trying things: they leave nothing behind
      if (real) storage.saveKeep(keep = { ...(m.keep || {}) });
      session = null; dialogs.close(); book.close(); panel.close(); bag.away(); const { steps, messages } = director.take(m.events); actors.play(steps); hud.status(); hud.say(messages);
      if (m.how === 'saved') { const ok = real && await storage.saveGame(record(m.files)); await title(ok ? 'Saved. See you soon.' : 'This browser would not store the save, so it could not be kept.'); return; }
      if (real || venue.tried) moved = movesOn(m, id).then((p) => { next = p; }); if (real) await storage.clearGame(); trip = null; map.clear(); farewell(m, real || venue.tried ? (piece) => shelve(id, piece, real && !venue.tried) : null);
    },
    onCrash(m) { setting.stop(); delete document.body.dataset.setting; titleSet.hide(); rouse(); if (wires.game === session) { wires.drop(); wires.game = null; card.card.close(); } session = trip = null; dialogs.close(); book.close(); panel.close(); bag.away(); map.clear(); finale.close(); fail(m.lost === 'empty' ? 'This game cannot be picked up again. ClayHack did not keep it properly, which was our mistake and has been put right. Sorry.' : m.lost ? 'This game would not open. It is still kept here, just as it was.' : 'The dungeon fell in. You can carry on from a moment ago.', m); },
  };
  session = new Session(on);
  const { lessons: ours, ...rest } = options; session.start({ options: { legacy: true, ...rest }, pages: ours && lessons({ touch: touch.matches }), choices: CHOICES, files: { ...keep, ...files }, said, number: atlas.seed, ghosts: settings.get('ghosts') }, { taught: !!options.tutorial && !Object.keys(files).length });
}

// Awake, the dungeon is only clay on a table. From the hero on the dream blows away, or comes back to them (view/waking.js).
const FOG = 0.95;      // when it gets to the hero, in seconds: then they rise, and are up when it is gone (INWARD, RISES)
let falls = null;      // falls: the question that waits until the hero is down. Until then nothing answers it, and until they are back nobody plays on
const wake = (on) => { if (stage) { stage.spent = on; const at = on && actors.all.get(HERO)?.group.position; if (at) stage.heart.copy(at); stage.dirty = true; } };
const rouse = () => { falls = null; delete document.body.dataset.dead; stage?.dreaming(true); actors?.revive(); };      // nobody is dead any more, whatever comes next
// What the game that is over did for the sculptor (game/venue.js). It shows when the class does again, at the title or for the next hero (arrive): until then all is as it was when the piece was made. Nothing that goes wrong with it may keep a game from ending.
async function movesOn(m, id) {
  let game; try { game = gameOf({ m, atlas }); if (game.piece) game.piece.id = id; } catch (e) { console.warn('What this game did could not be told:', e); return null; } const was = place, on = (kept) => grown(kept || was, game);
  return venue.tried ? on(null) : (await storage.movePlace(on)) || on(null);
}
// The finished piece goes on the shelf (view/whoops.js): what is left to keep of it (view/keepsake.js) is there while the kiln is still on. real: whether it is to last, or only as long as the page does.
comesFrom(storage.loadPiece); const pieceId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
async function shelve(id, piece, real) { await moved; if (!next?.pieces.some((p) => p.id === id)) return; fresh(id, piece); next = (real && (await storage.savePiece(id, piece))) || { ...next, pieces: next.pieces.map((p) => (p.id === id ? { ...p, size: piece.size } : p)) }; }
// Have what is new there sculpted while the finished piece is looked at, so that nobody waits for it afterwards.
const moveIn = () => { if (next) for (const spec of sculptsAt(venue.venueOf(next.step), innerWidth / innerHeight, next.pieces)) shelf.get(spec); };
const arrive = (kept = null) => { place = (!venue.tried && kept) || next || place || venue.tried || venue.placeFrom(keep, kept); next = null; venue.settle(place); only([latest(place.pieces)?.id]); };      // kept: as the browser has it, where another tab may have been at it too
// The end: a hand takes the hero out of the dungeon, and what they were made of shows in the kiln. Then all of the dungeon is put together (view/ending.js).
async function farewell(m, shelved = null) {
  reading.close();
  const spec = hero(), it = actors.all.get(HERO), at = it?.to.clone() || new Vector2(stage.goal.x, stage.goal.z), scores = readScores((m.keep || keep)['/record']); const limp = !!actors.death?.body; let me = actors.model(); me ||= spec && (await shelf.want({ kind: 'creature', name: spec.name, letter: spec.letter, color: spec.color, level: spec.level, kin: spec.kin })).clone();
  if (!limp) await new Promise((ok) => setTimeout(ok, 650)); if (session) return;      // long enough to see what did it, with the moment that the ending needs to lay everything out. Whoever lies there has been seen for long enough
  actors.finish(); const state = director.state, here = state.hero && state.cell(state.hero.x, state.hero.y)?.terrain, who = hero() && { ...hero(), kind: here ? kindOf(here.sym) : 'floor' }; atlas.note(state); ended = { m, who, atlas, place: place?.step }; inWords(earned({ ...ended, scores }).treasures); const gone = actors.lift(HERO); const stood = { x: 0, y: 0, z: 0, turn: 0 }; if (gone) { const p = gone.group.position; Object.assign(stood, { x: p.x - at.x, y: terrain.height(at.x, at.y), z: p.z - at.y, turn: gone.yaw }); } stage.mood([]); $('overScreen').dataset.acting = true; show('over'); $('overScreen').focus({ preventScroll: true });
  finale.play({ ...ended, scores }, { hero: me, limp, at: { x: at.x, z: at.y }, stood, sound: sound.play, clear: emptied, keep: shelved, done: () => { delete $('overScreen').dataset.acting; moved?.then(moveIn); }, failed: (e) => fail('The clay dungeon could not be put together.', e) });
}
const emptied = () => { stage?.dreaming(true); actors.play([[{ do: 'reset' }]]); terrain.enter('main', ''); stage.mood([]); };

const tellSaved = () => { $('savedAbout').textContent = !learning(saved?.about) ? saved?.about || '' : 'The tutorial, from the beginning'; }; settings.onChange((k) => { if (k === 'tutorial') $('showTutorial').checked = settings.get('tutorial'); });
async function title(note = '', first = false) {
  await moved; if (finale?.kept) await Promise.race([finale.kept, new Promise((ok) => setTimeout(ok, 600))]); let kept; [saved, keep, kept] = await storage.all(); arrive(kept);      // first of all, as the title shows the place they are in
  shelf.busier(true); reading.close(); trip = null; map.clear(); rouse(); finale.close(); stage?.home(true); view(); terrain.reset(); terrain.enter('main', ''); stage.mood([]); titleSet.show(); $('resume').hidden = !saved; tellSaved(); $('titleNote').textContent = note; setting?.warm(); $('play').textContent = saved ? 'New game' : 'Play'; show('title'); hang(); frame(); start(first);
}
// Whoever presses Enter now plays. quiet: the page has just been opened, and nobody has touched a key yet, so there is no ring round it. What is out of sight cannot be given that, so it is done once more when the title is there.
const start = (quiet = true) => ($('resume').hidden ? $('play') : $('resume')).focus(quiet ? { focusVisible: false } : {});

function press(k) {
  if (!session || falls || stage?.returns) return; if (map.away) { map.skip(); return; }
  if (dialogs.open) { dialogs.key(k); return; }
  if (!session.ask) { if (waiting.length < 6) waiting.push(k); return; }
  if (session.ask.kind === 'command') half = k !== '\x1b' && begins(k); bag.asked = k; session.answer({ key: k });
}

// Every way of playing (keys, mouse, touch) ends in one of these. See ui/controls/schemes.js for what they are.
function act(a) {
  if (map.away) { map.skip(); return; }
  const o = dialogs.open; if (o?.walks) { if (o.own?.(a)) return; if (o.book && a.key === '\x1b') book.close(); else o.keeps.leave(() => act(a)); return; }
  switch (a.do) {
    case 'key': if (a.key === '\x0f' && !dialogs.open) openMap(); else press(a.key); break; case 'walk': press(stepKey(a.step, a.run, stage.facing)); break; case 'go': press(walk(RING[a.way])); break; case 'bag': press('i'); break; case 'view': settings.set('view', stage.following ? 'third' : 'follow'); break;
    case 'here': if (session?.ask?.kind === 'command') at(director.state.cursor, true); break; case 'settings': if (card.open) card.card.close(); else if (!document.querySelector('dialog[open]')) { card.show(); view(); } break; default:
  }
}
// A square was chosen. `right` is the right mouse button, or a long touch: what can be done there, or in the classic scheme a look.
function at(sq, right) {
  const ask = session?.ask; if (!ask || falls || stage?.returns) return; if (asksWay(ask)) { const k = right ? '\x1b' : wayTo(sq); if (k) press(k); return; }
  if (dialogs.open?.keeps) { dialogs.open.keeps.leave(() => at(sq, right)); return; }
  if (dialogs.open?.through && ask.kind === 'pause') { dialogs.open.click(); return; } if (!sq) return; if (dialogs.open) { dialogs.open.click?.(sq); return; }
  if (!(sq.x > 0 && sq.x < 80 && sq.y >= 0 && sq.y < 21)) return; const { x, y } = sq, menu = right && settings.get('controls') === 'clayhack';
  half = false; dialogs.near = menu ? stage.pointOf(x, y) : null; session.answer(menu ? { x, y, menu } : right ? { x, y, look: true } : { x, y });
}
const keyboard = new Keyboard({
  now: () => (document.body.dataset.screen !== 'play' || document.body.dataset.setting || card.open || (wires.game && wires.game === session) ? null : { scheme: settings.get('controls'), kind: dialogs.open?.walks ? 'command' : session?.ask?.kind, way: asksWay(session?.ask), facing: stage.facing, open: !!dialogs.open && !dialogs.open.walks, half, typing: dialogs.open?.typing, ready: !!session?.ask }),
  act, arrow: (k, e) => dialogs.open?.arrow?.(k, e),
});
// The wheel, two fingers or the stick. Pushed past the near end it goes along right behind the hero, past the far end up to the map, and from there back again (view/zoom.js).
function zoomed(f) {
  if (!stage || document.body.dataset.screen !== 'play' || document.body.dataset.setting || map.away || map.box) return; const go = stage.zoomBy(f, session?.ask?.kind === 'command' && !dialogs.open && !half && !trip && !card.open);
  if (go === 'map') openMap(); else if (go) settings.set('view', go);
}
// A thumb that walks. Where it points is bent a little, along walls and through doorways, and it stops by itself when something happens (game/footing.js).
let walked = null; const playable = () => !!session && document.body.dataset.screen === 'play' && !document.body.dataset.setting && !map.away && !trip && !card.open;
const thumb = new Thumb({
  now: () => { const ask = session?.ask; return { ready: !!ask, bearing: stage.bearing, does: !playable() || !ask ? null : asksWay(ask) ? 'aim' : ask.kind === 'position' ? 'spot' : dialogs.open ? (dialogs.open.walks ? 'walk' : null) : ask.kind === 'command' ? 'walk' : null }; },
  go(way, lean) { const ask = session?.ask; if (!ask) return; const walks = !asksWay(ask) && ask.kind !== 'position', to = walks ? bend(director.state, way, lean) : way; walked = walks ? watch(director.state, to) : null; act({ do: 'go', way: to }); if (walks && !settings.get('walked')) { settings.set('walked', true); handy(); } },
  aim: (way) => actors.point(way, 0),
  show(at) { const e = $('thumb'); e.hidden = !at; if (!at) return; e.dataset.state = at.state; e.style.translate = `${at.x}px ${at.y}px`; e.firstChild.style.translate = `${at.dx}px ${at.dy}px`; },
});
// A finger is wider than a creature: one that comes down right beside somebody, or on their head, means them.
function touched(x, y) {
  const sq = squareAt(x, y), { state } = director; if ((sq && state.creatureAt(sq.x, sq.y)) || !state.hero) return sq; const { x: hx, y: hy } = state.hero, a = stage.pointOf(hx, hy), wide = (x, y) => { const b = stage.pointOf(x, y); return Math.hypot(a.x - b.x, a.y - b.y); }, size = Math.max(wide(hx + 1, hy), wide(hx, hy + 1)) * 0.55; let best = sq, most = size;
  for (const c of state.creatures.values()) { if (state.creatureAt(c.x, c.y) !== c) continue; const p = stage.pointOf(c.x, c.y), d = Math.hypot(p.x - x, p.y - y); if (d < most) { most = d; best = { x: c.x, y: c.y }; } } return best;
}
const tray = (on) => { document.body.dataset.tray = on; $('trayButton').setAttribute('aria-expanded', on); }, trayed = () => document.body.dataset.tray === 'true'; $('trayButton').onclick = () => tray(!trayed()); $('tools').addEventListener('click', () => tray(false));
const fingers = new Fingers({
  thumb, walks: () => { tray(false); return playable(); }, zoom: zoomed, grip: (on) => stage?.dial.grip(on), twist: (a) => looked(a, 0),
  look: (dx, dy) => looked(dx, dy), tap: (e) => { if (map.away) map.skip(); else if (trayed()) tray(false); else at(actors.ways.square(e.clientX, e.clientY) || touched(e.clientX, e.clientY)); }, hold: (e) => { document.body.dataset.pressing = true; if (map.away) map.skip(); else at(touched(e.clientX, e.clientY), true); },
});
const quick = new Quick({ dock: $('quick'), press: (k) => { if (session?.ask?.kind !== 'command' || dialogs.open) return; if (k === LOOT) session.answer(pile.reach()); else press(k); }, here: () => { if (session?.ask?.kind === 'command') at(director.state.cursor); }, rest: () => { if (session?.ask?.kind === 'command' && !dialogs.open) for (const k of [...(digitsOn() ? 'n10s' : '10s')]) press(k); }, picture });
// Or Safari would go back a page.
document.addEventListener('touchstart', (e) => { const { clientX: x } = e.changedTouches[0]; if (e.cancelable && (x < 28 || x > innerWidth - 28 || e.touches.length > 1) && !e.target.closest('button, input, a, .card, dialog') && e.target.closest('#view, .floors, #cast')) e.preventDefault(); }, { passive: false });
// What is under the thumb follows where the hero stands.
const handy = () => { if (!touch.matches) return; quick.tell(director.state); $('coach').hidden = settings.get('walked') || (playing?.lessons && inTutorial()) || session?.ask?.kind !== 'command' || !!dialogs.open; };
// What the title does without waits until it is there: the page has enough to do before that, and so have the sculptors.
// Until all of it is there, a lump of clay covers it (ui/kneading.js). On a phone on its side the title is written on sheets of the page, so those have to be there too.
let written = !(small() && innerWidth > innerHeight);
if (titleSet) { Object.assign(titleSet, { also: () => written && document.fonts?.status !== 'loading', cover: kneading.again, part: kneading.to, bare: async () => { await kneading.done(); if (shown() === 'title' && document.activeElement === document.body) start(); } }); }
const afterwards = (f) => { if (titleSet) titleSet.up.then(f); else f(); };
(!written ? sheets().catch(console.warn).then(() => { written = true; }) : afterwards(() => shelf.ahead(sheets).catch(console.warn)));      // elsewhere it is on cards in the room (hang)
afterwards(() => { if (stage) picture($('corner').querySelector('img'), { kind: 'object', name: 'sack', cls: 'tool', color: 3 }); });
const looked = (dx, dy) => { if (playable()) stage.swing(dx, dy); };
const pointer = new Pointer($('view'), {
  act: (e, right) => { if (map.away) map.skip(); else at(actors.ways.square(e.clientX, e.clientY) || squareAt(e.clientX, e.clientY), right); }, zoom: zoomed, look: looked, fingers,
});
// What a point of the window shows. From behind the hero everybody is so big that their heads are over other squares, so there a click on somebody means them.
function squareAt(x, y) { return (stage.following && stage.bodyAt(x, y, (i, j) => actors.tall(i, j))) || stage.squareAt(x, y); }
// "In what direction?" The arrows round the hero (view/ways.js), and the one under the mouse.
if (actors) actors.ways.asked = () => { const ask = session?.ask; return playable() && asksWay(ask) ? { ways: waysIn(ask.query).ways, keys: touch.matches || document.body.dataset.pad ? null : wayKeys(settings.get('controls')) } : null; };
// What lies over the dungeon then: they keep clear of it.
if (actors) actors.ways.covers = (hero) => { const v = $('view').getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left - v.left, top: r.top - v.top, right: r.right - v.left, bottom: r.bottom - v.top }; }; if (hero) for (const e of $('beside').children) e.toggleAttribute('data-under', !e.hidden && hides(box(e), hero)); return [...document.querySelectorAll('#words, #kit button, #hp, #pw, #moods, #pack, #spells, #belt, #sack')].filter((e) => !e.hasAttribute('data-under') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(box).filter((r) => r.right > r.left && r.bottom > r.top); };
$('view').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && actors) $('view').style.cursor = actors.ways.on && actors.ways.hover(e.clientX, e.clientY) ? 'pointer' : ''; });
// Towards the square that was clicked.
function wayTo(sq) {
  const me = director.state.cursor; if (!sq || !me) return null; const dx = sq.x - me.x, dy = sq.y - me.y;
  return dx || dy ? stepKey(sector(dx, dy), false) : '.';
}
// Which view it is now. Choosing a spot on the map is done from above, and so is everything outside a game.
function view() {
  // A game that ends is not cut off from where it was seen: the camera goes up from there (view/ending.js).
  const { screen } = document.body.dataset, ends = screen === 'play' || screen === 'over'; if (!stage || !session) { stage?.follow(false, !ends); return; } const playing = screen === 'play', on = settings.get('view') === 'follow' && playing && session.ask?.kind !== 'position';
  const now = !ends || !!trip || map.away; if (now && map.leaving) map.finish(); stage.follow(on, now);
}
// The gamepad. What it can press is whatever is on top: a card, a screen outside the game, or a dialog.
let skipping = null;      // the ring that fills while something is held, to skip the end (ui/hold.js)
const top = () => document.querySelector('dialog[open]') || (document.body.dataset.screen === 'play' ? dialogs.open?.keeps?.dock || dialogs.open?.dock || $('dialog') : ((e) => e?.closest('#choosing') || e)([...document.querySelectorAll('.screen')].find((e) => e.getClientRects().length)));
const gamepad = new Gamepad({
  mode() {
    if (document.querySelector('dialog[open]')) return 'dialog'; if (document.body.dataset.screen === 'over' && finale?.playing) return 'skip'; if (document.body.dataset.screen !== 'play') return top() ? 'dialog' : null;
    const ask = session?.ask; if (!ask) return gamepad.held; return ask.kind === 'command' && !dialogs.open ? 'play' : asksWay(ask) ? 'way' : ask.kind === 'position' ? 'spot' : 'dialog';
  },
  ready: () => !!session?.ask || document.body.dataset.screen !== 'play', act, pair: keyboard.pair, wheel: new Wheel($('game')), point: (s) => actors.point(s),
  menu(step) { const me = director.state.cursor; if (!me) return; const [dx, dy] = step === null ? [0, 0] : DELTA[ahead(step, stage.facing)]; at({ x: me.x + dx, y: me.y + dy }, true); },
  look: (x, y) => { if (Math.abs(x) > Math.abs(y)) stage.swing(x * 0.0032, 0); else zoomed(Math.exp(y * 0.0015)); },
  move: (way) => { const t = top(); if (t) move(t, way); },
  press() { const ask = session?.ask, t = top(); if (dialogs.open?.through && !card.open) { if (ask?.kind === 'position') press('.'); else dialogs.open.click(); return; } const e = document.activeElement; if (t?.contains(e) && e !== t && reachable(t).includes(e)) e.click(); else if (t) move(t, [0, 1]); },
  cancel() { const d = document.querySelector('dialog[open]'); if (d) d.close(); else if (document.body.dataset.screen === 'play') press('\x1b'); else top()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); },
  used: () => { document.body.dataset.pad = true; }, hold: (on) => { if (on) setting?.skip(); if (on) skipping?.press('pad'); else skipping?.release('pad'); },
}); gamepad.start();
for (const t of ['keydown', 'pointerdown', 'mousemove']) addEventListener(t, (e) => { if (e.isTrusted) delete document.body.dataset.pad; }, true);
for (const b of document.querySelectorAll('[data-key]')) b.onclick = () => { if (b.dataset.key === 'i' && bag.lies && !bag.box) { bag.away(); return; } if (b.dataset.key === 'Z' && spells.open) { book.close(); return; } if (b.dataset.key === 'f' && belt.open) { if (pouch.el) pouch.leave(); else panel.close(); return; } if (dialogs.open?.keeps) { dialogs.open.keeps.leave(() => b.click()); return; } if (b.dataset.key === 'f' && !half && !dialogs.open && session?.ask?.kind === 'command' && panel.warm()) { panel.show(); return; } if (b.dataset.key === 'i' && !half && !dialogs.open && session?.ask?.kind === 'command' && bag.warm() && bag.open()) return; press(dialogs.open?.bag ? '\x1b' : b.dataset.key === 'ctrl-d' ? '\x04' : b.dataset.key); $('view').focus({ preventScroll: true }); };
$('save').onclick = $('saveStop').onclick = () => { card.card.close(); if (dialogs.open?.keeps) { dialogs.open.keeps.leave(() => $('save').click()); return; } if (session && inTutorial() && playing?.playmode !== 'debug') leaveTutorial(); else if (!session?.save()) hud.say(['Answer the question first, then save.']); };
$('mapButton').onclick = openMap;
// The view as it was to begin with: from above, from the south, and from the usual distance. The button is faint while it is that already.
$('cameraButton').onclick = () => { if (!stage || map.away || map.box || trip) return; stage.home(); settings.set('view', 'third'); };
let strayed = null; stage?.onPose.push(() => { if (stage.astray !== strayed) $('cameraButton').dataset.astray = strayed = stage.astray; }); afterwards(() => { if (stage) picture($('cameraButton').firstChild, { kind: 'prop', name: 'camera' }); });
// Whoever has a game going is asked once whether it may be lost: at New game, or, for whoever only touched somebody on the shelf to see who that is, not before they really go into the dungeon with them.
let then = null, warning = null; const ask = (go) => { if (!saved) { go(); return; } then = go; const about = document.activeElement?.closest?.('.btn'), tag = $('sure').querySelector('.hangtag'), from = about?.getBoundingClientRect(); $('sure').showModal(); warning ||= new Strings(tag); if (!from?.width) { warning.draw([]); return; }
  // It is tied to what was pressed, above it, or wherever there is room for it.
  const w = tag.offsetWidth, h = tag.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, from.left + from.width * 0.6)), y = Math.max(8, from.top - h - 34); Object.assign(tag.style, { left: `${x}px`, top: `${y}px`, translate: 'none' }); warning.draw([[from.left + from.width / 2, from.top + 9, x + HOLE_AT, y + HOLE_AT]]); }; $('play').onclick = () => ask(() => choose());
// The finished pieces (view/store.js): High scores goes to the stand with the newest, and from there one goes on, by pressing something, with a stroke to the side or with the arrow keys. Without any there is only the list.
const homeward = () => { titleSet.show(); frame(); }, lead = (to) => { if (to === undefined) return; if (to === 'scores') scores(); else if (to) titleSet.visit(to); else homeward(); }, along = (by) => lead(titleSet.beyond(by)), back = () => { const id = /^piece:(.*)/.exec(titleSet.seat)?.[1]; lead(id ? titleSet.homeOf(id) : null); };
let stroke = null; $('titleScreen').addEventListener('pointerdown', (e) => { stroke = [e.clientX, e.clientY]; }); $('titleScreen').addEventListener('pointerup', (e) => { const by = stroke ? e.clientX - stroke[0] : 0, far = stroke && Math.abs(by) > 48 && Math.abs(by) > 2 * Math.abs(e.clientY - stroke[1]); stroke = far ? 'aside' : null; if (far && !titleSet.trip) along(by < 0 ? 1 : -1); });
$('titleScreen').onclick = (e) => {
  if (stroke === 'aside') { stroke = null; return; } if (e.target !== $('titleScreen') || titleSet.trip) return; const { clientX: x, clientY: y } = e, to = titleSet.leads(x, y); if (titleSet.among) { lead(to); return; }
  const n = small() ? titleSet.who(x, y) : null; if (n !== null) choose(n, true); else lead(to);
};
$('titleScreen').addEventListener('pointermove', (e) => { const on = e.pointerType === 'mouse' && e.target === $('titleScreen') && titleSet?.goesTo(e.clientX, e.clientY); $('titleScreen').style.cursor = on && on !== titleSet.seat ? 'pointer' : ''; });
$('sure').onclick = (e) => { if (e.target === $('sure')) $('sure').close('no'); }; $('sure').onclose = () => { const go = then; then = null; if ($('sure').returnValue === 'yes') go?.(); $('sure').returnValue = ''; };
$('resume').onclick = () => (learning(saved.about) ? enter({ ...saved.options, ...teaching(true) }) : enter(saved.options || {}, saved));
let signup = null;      // the clipboard with the best games on it
$('again').onclick = () => choose(); $('scores').onclick = () => { if (!titleSet?.visit(titleSet.newest)) scores(); }; for (const b of document.querySelectorAll('.home')) b.onclick = () => { signup?.stop(); if (shown() === 'scores' && titleSet?.among) { show('title'); frame(); } else title(); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, sound.wake, { capture: true });
// The game does not wait for the camera, and the camera hurries when somebody plays on.
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (stage?.dial.moving && !map.box) stage.dial.hurry = true; }, { capture: true });
// Whatever is pressed while the hero is set down hurries that, and does nothing else.
const hurried = (e) => { if (!document.body.dataset.setting) return; e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); if (!e.repeat) setting.skip(); }; for (const e of ['keydown', 'pointerdown']) addEventListener(e, hurried, { capture: true });
// Any key at all puts an end to what is shown on the stairs, and does nothing else.
addEventListener('keydown', (e) => { if (!map.away) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) map.skip(); }, { capture: true });
if (finale) skipping = tour(finale);
$('share').onclick = () => { if (ended) share(ended, (facts) => finale?.photo(facts)); };
addEventListener('visibilitychange', () => { if (document.hidden) check(true); });

// Who to be, then in.
// SMALL: a phone, also one that is unfolded, or a window as small as that. Upright, what there is to choose is at the bottom, and on its side it is at the right. style.css has the same words.
const chooser = new Chooser($('heroScreen'), { onPlay: (o) => { const go = () => { storage.clearGame(); enter(o); }; if (looking) ask(go); else go(); }, onBack: () => title(), onLook: (model, who) => { frame(); titleSet.choose(model, who); }, onCast: () => { frame(); titleSet.cast(); }, onPet: (v) => cast.mark(v), small });
const shown = () => document.body.dataset.screen, cast = new Cast($('cast'), { spot: (n) => (titleSet.trip || titleSet.seat !== 'cast' ? null : titleSet.spot(n)), pick: (n) => chooser.pick(n), swipe: (by, x, y) => { if (titleSet.seat === 'cast') return; if (by) chooser.next(by); else { const n = titleSet.who(x, y); if (n !== null && n !== titleSet.seat) chooser.pick(n); } }, pet: (v) => chooser.want(v) });
// Keep the rack, and whoever stands close by, clear of the buttons and of the form: beside them or above them, also when a phone is turned.
function frame() {
  const on = shown(); if ((on !== 'title' && on !== 'hero') || card.open) return; const e = on === 'title' ? $('titleScreen').querySelector('.choices') : $('heroScreen'), box = { left: e.offsetLeft, top: e.offsetTop }, side = small() ? innerWidth > innerHeight : on === 'hero' && e.dataset.step !== 'cast', px = side ? Math.round(innerWidth - box.left) : 0;
  Object.assign(titleSet, { small: small(), beside: px / innerWidth, under: side ? 0 : Math.max(0, Math.min(0.8, (innerHeight - box.top) / innerHeight)) }); stage.aside(px);
}
titleSet.scores = () => readScores(keep['/record']); titleSet.placed = () => { hang(); if (titleSet.seat === 'kiln') { if (!titleSet.trip) card.box.there(); } else if (shown() === 'hero') { requestAnimationFrame(() => cast.lay()); } };
for (const b of document.querySelectorAll('#titleScreen .btn')) for (const [t, on] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) b.addEventListener(t, () => titleSet.near(on ? [...document.querySelectorAll('#titleScreen .btn')].filter((e) => !e.hidden).indexOf(b) : -1));
document.fonts?.ready.then(() => { if (titleSet?.on) stage.dirty = true; });
// What there is to choose on the title is on cards, like the others on the rack: the first hangs from the last board with heroes on it, and the rest from the one below. On a phone on its side they lie at the right. The page
// says where they are without that, so that the camera can keep clear of them (frame).
function hang() {
  $('scores').hidden = !titleSet.has('hall0') && !readScores(keep['/record']).length;      // NetHack does not list a game without points, which still leaves a piece
  const on = shown() === 'title', page = $('titleScreen'); if (!on) return; page.dataset.away = titleSet.seat !== null || !!titleSet.trip; page.dataset.among = titleSet.among;
  const side = small() && innerWidth > innerHeight, first = $('resume').hidden ? $('play') : $('resume'), choices = page.querySelector('.choices'), all = [...choices.querySelectorAll('.btn')].filter((b) => !b.hidden); choices.dataset.rest = all.length - 1;
  for (const b of all) { b.classList.toggle('first', b === first); const row = b === first || (!small() && b === $('play')) ? 0 : 1, to = side || !titleSet.now ? '' : `0px ${Math.round(Math.min(titleSet.edge(row), innerHeight - b.offsetHeight - 6) - b.offsetTop)}px`; if (b.style.translate !== to) b.style.translate = to; }
  // They are real cards in the room, and the buttons of the page lie unseen on top. Beside the rack, on a phone on its side, there is nothing to hang them on.
  const real = !side && !!titleSet.now; page.dataset.real = real; titleSet.now && titleSet.cards(!real ? [] : all.map((b) => {
    const css = getComputedStyle(b), small = b.querySelector('small'), words = small ? [b.querySelector('span'), small].filter((e) => e.textContent) : [b], [, down = 0] = b.style.translate.split(' ').map(parseFloat), H = b.offsetHeight;
    return { x: b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + H / 2 + down, w: b.offsetWidth - 6, h: H - 6, tilt: (-parseFloat(css.rotate) * Math.PI) / 180 || 0, paper: b.classList.contains('settings') ? '#a9d8ea' : '#f7f1e0', lines: words.map((e, i) => { const size = parseFloat(getComputedStyle(e).fontSize), text = e === small ? e.textContent : e.textContent.toUpperCase(); return { text, size, bold: e !== small, long: Math.min(longAt(text, size), b.offsetWidth - 34), y: words.length < 2 ? 0 : i ? H * 0.22 : -H * 0.14 }; }) };
  }));
}
new ResizeObserver(() => frame()).observe($('heroScreen')); addEventListener('resize', () => frame());
addEventListener('resize', () => { if (spells.open && belt.open && tight() && !placed()) (panel.choice ? book : panel).close(); });      // in a window that has become small there is room for one of them, as when they are opened
// Whatever comes up for fingers can be pulled away again. For most of it that is what Escape does; a number that was begun, or something being typed, goes first then, so it may take two.
const leave = () => { document.activeElement?.blur?.(); const o = dialogs.open; if (!o) return; dialogs.key('\x1b'); if (dialogs.open === o) dialogs.key('\x1b'); };
const lower = () => (roomy() ? null : 'down');      // where there is room these are carried about instead, and back to the bench (ui/carry.js)
new Drawers([
  { on: 'dialog.card', shut: (d) => d.close() },
  { on: '#heroScreen', way: () => (!small() ? null : innerWidth > innerHeight ? 'right' : 'down'), shut: () => chooser.shut(), again: true },
  { on: '.towerbox.folded .floorcard', way: () => 'up', stays: true, shut: () => map.fold(false) }, { on: '.towerbox:not(.beside) .floorcard', shut: () => map.fold(true), again: true },
  { on: '#dialog > :is(.made, .card:not(.near))', shut: leave }, { on: '#dialog > .bag:not(.back)', way: (e) => (roomy() && e.dataset.whole === 'true' ? null : 'down'), but: '.thing:not(.pouch .thing, .counter .thing)', shut: leave }, { on: '#dialog > .box', but: '.thing', shut: leave },
  { on: '#dialog > .pile', parts: (e) => [e, ...document.querySelectorAll('.pileview')], shut: () => { leave(); heap?.end(); } },
  { on: '#spells', way: lower, shut: () => book.close() }, { on: '#belt', way: lower, shut: () => panel.close() }, { on: '#tools', way: () => (trayed() ? 'down' : null), parts: () => [...$('tools').children].filter((b) => b.id !== 'cameraButton'), shut: () => tray(false) },
  { on: '#hud.open', way: () => (touch.matches ? 'up' : null), shut: (e) => e.classList.remove('open') },
], { calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches });
// A keyboard on the screen covers what is at the bottom of it, and the phone slides the page up as well, to show what is typed. A drawer stands on what is really to be seen, and is no higher than that.
const pane = globalThis.visualViewport, stand = () => { const all = innerHeight, typing = pane.scale < 1.05 && all - pane.height > 120, { style, dataset } = document.body; dataset.typing = typing; style.setProperty('--keys', `${typing ? Math.max(0, Math.round(all - pane.height - pane.pageTop)) : 0}px`); style.setProperty('--seen', typing ? `${Math.round(pane.height)}px` : '100dvh'); };
for (const t of ['resize', 'scroll']) pane?.addEventListener(t, stand);
let looking = false; function choose(n = null, look = false) { looking = look; finale.close(); if (next) arrive(); show('hero'); chooser.open(n); }
function scores() {
  const list = readScores(keep['/record']), t = $('scoreList'); show('scores'); if (canClip()) { signup ||= new Clipboard({ box: $('signup'), page: $('signup').querySelector('.page'), shut: $('signup').querySelector('.shut'), wide: 640, high: 760, pencil: true }); signup.high = Math.min(760, 260 + Math.min(20, list.length) * (innerWidth < 560 ? 94 : 54)); signup.start(); } $('signup').querySelector('.shut').focus({ preventScroll: true });
  t.replaceChildren(...list.slice(0, 20).map((s, i) => { const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('p'), n = document.createElement('span'); n.textContent = i + 1; b.textContent = `${s.name}, ${s.points.toLocaleString()} points`; p.textContent = `${s.align} ${s.gender} ${s.race} ${s.role}: ${s.how}, deepest level ${s.deepest}, ${s.when}`; li.append(n, b, p); return li; }));
}
// Settings that belong to this browser.
const extras = [{ name: 'textmap', about: 'the map in letters', get on() { return !!settings.get('text'); }, flip() { settings.set('text', !settings.get('text')); letters(); } }];      // ours, among NetHack's options (extras.js)
const letters = () => { const on = !!settings.get('text'); textMap.show(on); if (session) textMap.draw(director.state, session.ask?.kind === 'position' ? director.state.cursor : null); }; letters();
$('showTutorial').checked = settings.get('tutorial'); $('showTutorial').onchange = (e) => settings.set('tutorial', e.target.checked);
$('showStairs').checked = settings.get('stairs'); $('showStairs').onchange = (e) => settings.set('stairs', e.target.checked);
$('showGhosts').checked = settings.get('ghosts'); $('showGhosts').onchange = (e) => { settings.set('ghosts', e.target.checked); session?.haunt(e.target.checked); };
// The settings are on the kiln, in the class. From the rack the camera goes over there; from a dungeon one is simply there, and back again afterwards.
// NetHack's own options, inside that box (ui/wiring.js). Only a game can say what they are and change them: the one that is being played, or, on the title, one that is begun for it, which nobody sees and which is not kept. What was changed is for the next games too.
const wires = new Wiring(); wires.game = null;
function rewire() {
  if (session) { if (session.ask?.kind !== 'command' || dialogs.open || half) return 'Answer the question in the game first. Then come back here.'; const s = wires.game = session; wires.open((a) => s.answer(a), extras); return ''; }
  const rc = keep['/.nethackrc'], s = wires.game = new Session({ onTurn(m) { if (wires.on) wires.hear(m.ask, m.events.filter((e) => e.t === 'message').map((e) => e.text)); else if (m.ask.kind === 'command') wires.open((a) => s.answer(a), extras); else s.answer({ menu: { picks: null }, line: { text: null }, extended: { name: null }, text: {}, pause: {} }[m.ask.kind] || { key: '\x1b' }); }, onOver() { wires.drop(); }, onCrash(m) { console.warn(m.error); wires.drop(); card.box.inside.fill([{ plain: 'The options would not open. Try again in a moment.' }], 'More options'); }, onKept(kept) { if (kept['/.nethackrc']) storage.saveKeep(keep = { ...keep, '/.nethackrc': kept['/.nethackrc'] }); s.stop(); } });
  s.start({ options: { legacy: false }, choices: CHOICES, files: rc ? { '/.nethackrc': rc } : {} }); return '';
}
async function unwired(over) { const s = wires.game, kept = await over; if (!s || wires.game !== s) return; wires.game = null; if (kept) s.keep(); else if (s !== session) s.stop(); }
let cut = false; const card = new SettingsCard({ wiring: { wires, enter: rewire, left: unwired }, go() { if (!stage) return; boxUp(); if (!titleSet.on) cut = true; titleSet.kiln(); stage.aside(0); }, back() { if (!stage || !titleSet.on || titleSet.seat !== 'kiln') return; if (cut) titleSet.hide(); else { titleSet.show(); frame(); } cut = false; }, onClose: () => { view(); if (document.body.dataset.screen === 'play') $('view').focus({ preventScroll: true }); } });
settings.onChange((k) => { if (k === 'view') view(); });
card.box.inside.note = () => (!session && saved ? 'These are for new games. To change the one you have going, open this while you play it.' : '');
let boxed = false; function boxUp() { if (boxed || !stage) return; boxed = true; shelf.ahead(() => card.box.on(titleSet.face)); } afterwards(boxUp);      // or as soon as somebody wants to see it
addEventListener('keydown', (e) => { if (e.key === 'Escape' && shown() === 'scores' && !document.querySelector('dialog[open]')) { e.preventDefault(); $('signup').querySelector('.shut').click(); return; } if (document.body.dataset.screen !== 'title' || document.body.dataset.kneading || document.querySelector('dialog[open]')) return; const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') { e.preventDefault(); if (titleSet.among) back(); else card.show(); } else if (by && titleSet && !titleSet.trip) { e.preventDefault(); along(by); } });
// For tests and tinkering.
window.clayhack = { begin, enter, setting, settings, keyboard, thumb, fingers, quick, gamepad, sound, get session() { return session; }, get playing() { return playing; }, get state() { return director.state; }, get dialogs() { return dialogs; }, get atlas() { return atlas; }, map, openMap, textMap, bag, satchel, box, loot, reading, pile, spread, heap, spells, book, belt, panel, pouch, stage, actors, terrain, shelf, press, titleSet, finale, end(m) { const id = pieceId(); session?.stop(); session = null; dialogs.close(); if (venue.tried) moved = movesOn(m, id).then((p) => { next = p; }); farewell(m, venue.tried && ((piece) => shelve(id, piece, false))); }, HERO };

if (stage) {
  title('', true);
  if (import.meta.env.DEV && /[?&]shelf\b/.test(location.search)) afterwards(() => import(/* @vite-ignore */ `${location.origin}/test/browser-shelf.js`).then((s) => s.fill()));      // see agents 41.02
  // Sculpt what every game needs while the title is up.
  afterwards(() => {
    for (const [name, letter, color] of [['valkyrie', '@', 15], ['kitten', 'f', 15]]) shelf.get({ kind: 'creature', name, letter, color });
    shelf.get({ kind: 'object', name: 'clay', cls: 'rock', color: 7 }); for (const [sym, ...forms] of [['S_room', 'flag'], ['S_vwall', 'loaf/s/head', 'loaf/s/foot'], ['S_corr', undefined]]) for (const form of forms) for (let variant = 0; variant < 3; variant++) shelf.get({ kind: 'terrain', sym, color: 7, variant, form });
  });
}
