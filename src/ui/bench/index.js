// The bench along the bottom of the window: how the hero is, what they can take up, and beside it the tablet with what the game says and the line that commands are written on.
// The buttons are still the game's own buttons, lying unseen on top of the clay, so that a click, a key and a screen reader do what they did.
import './bench.css';
import { CONDITION } from '../hud.js';
import { COMMON } from '../dialogs.js';
import { graphics } from '../graphics.js';
import { quick } from '../prompts.js';
import { bandOf } from '../../game/deeds.js';
import { plain } from '../../game/belt.js';
import * as shelf from '../../models/shelf.js';
import { STAGES } from '../../models/props/bench.js';
import { heavy } from '../../models/props/carried.js';
import { bootsOf } from '../../models/props/feet.js';
import { kindOf } from '../../models/props/quiver.js';
import { settings } from '../../settings.js';
import { KEYS, find as findIn, shelve, tidy } from './commands.js';
import { KIT, NAMES, OPEN, bench } from './places.js';
import { Questions } from './questions.js';
import { BenchView } from './view.js';
import { WordsView, lines, roomOf, short } from './words.js';

const held = graphics(); if (held) await held;      // main.js waits for it too, and goes first
const game = window.clayhack, dock = document.getElementById('kit'), touch = matchMedia('(pointer: coarse)'), $ = (id) => document.getElementById(id), MOST = 40;      // MOST: pixels to a square
const FROM = { bag: '#tools [data-key=i]', fire: '#tools [data-key=f]', cast: '#tools [data-key=Z]', search: '#tools [data-key=s]', kick: '#tools [data-key=ctrl-d]', map: '#mapButton', settings: '#tools .settings', camera: '#cameraButton' };
const find = Object.fromEntries(Object.entries(FROM).map(([id, s]) => [id, document.querySelector(s)])), make = (id) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.part = id; return b; }, here = make('here'), kit = make('kit'); Object.assign(find, { health: make('health'), power: make('power') }); for (const [id, b] of Object.entries(find)) b.dataset.part = id;
const view = new BenchView(); let open = false, drawn = '', pointed = null, doing = null;

const ready = () => document.body.dataset.screen === 'play' && game.session?.ask?.kind === 'command' && !game.dialogs.open;
// What can be done on the hero's own square, if anything can.
const now = () => { const [a] = game.state.cursor ? quick(game.state) : []; return a && a.key !== 's' ? a : null; };
// What each thing on the bench says when it is pointed at.
const LINES = {
  health: (s) => [`Health ${s.hp} of ${s.hpmax}`, s.hd ? `Hit dice ${s.hd}` : `Level ${s.level}`, `Armour ${s.ac}`, `Gold ${s.gold}`, s.time && `Turn ${s.time}`], power: (s) => [`Power ${s.power} of ${s.powermax}`, ...[['St', 'str'], ['Dx', 'dex'], ['Co', 'con'], ['In', 'int'], ['Wi', 'wis'], ['Ch', 'cha']].map(([k, f]) => s[f] && `${k} ${s[f]}`)], 
  fire: () => ['Fire', readied() && plain(readied().text)], map: () => [`Map of ${(game.state.place || 'this place').replace('Dlvl:', 'level ')}`] };
const readied = () => game.state.shots?.find((s) => s.readied), names = (id) => (LINES[id] ? LINES[id](game.state.status).filter(Boolean).join('   ') : NAMES[id]);

for (const b of [...Object.values(find), here, kit]) {
  const id = b.dataset.part, point = () => { pointed = id; view.point(id, names(id)); }; b.addEventListener('pointerenter', point); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) point(); });
  for (const t of ['pointerleave', 'blur']) b.addEventListener(t, () => { if (pointed !== id) return; pointed = null; view.point(null); view.push(null); });
  b.addEventListener('pointerdown', () => view.push(id)); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => view.push(null));
  b.addEventListener('click', () => { if (touch.matches && open && !['kit', 'here', 'health', 'power'].includes(id)) { open = false; draw(); } });
}
here.onclick = () => { if (ready() && doing) { if (doing.key) game.quick.press(doing.key); else game.quick.here(); } $('view').focus({ preventScroll: true }); };
// A finger on either pulls the tablet up, which has all the rest, and what has been said.
for (const id of ['health', 'power']) find[id].onclick = () => { if (touch.matches && !game.dialogs.open) pull(true); $('view').focus({ preventScroll: true }); };
kit.onclick = () => { open = !open; draw(true); $('view').focus({ preventScroll: true }); };

// Whether the quiver is out on a phone: while there is something in it, and while its belt is open.
let armed = false; const out = () => !!readied() || game.belt.open;
// How big, and where: at the bottom right, and on a phone above the tablet, from side to side, as big as the shorter side of the window allows.
function draw(fresh = false) {
  const small = touch.matches, mini = settings.get('bar') === 'small', room = small ? innerWidth - 12 : innerWidth - Math.max(300, innerWidth * 0.3), most = small ? Math.min(MOST * 0.94, room / KIT, Math.min(innerWidth, innerHeight) / 16) : MOST * (mini ? 0.75 : 1), p = bench({ small, open, mini, armed: armed = out(), wide: room / most }), unit = Math.min(most, room / p.w), w = p.w * unit, h = p.h * unit; view.lay(p, unit, fresh);
  Object.assign(dock.style, { width: `${w}px`, height: `${h}px`, right: small ? '6px' : '0', bottom: small ? `${PHONE.high}px` : '0' }); tray = { wide: w, high: p.high * unit }; document.body.style.setProperty('--tray-top', `${(small ? PHONE.high : 0) + tray.high}px`); document.body.style.setProperty('--bench-w', `${w}px`); document.body.style.setProperty('--bench-h', `${h}px`);
  const all = [], set = (b, x, y, w, h) => { Object.assign(b.style, { left: `${(p.left + x) * unit}px`, top: `${(p.top - y) * unit}px`, width: `${w * unit}px`, height: `${h * unit}px` }); all.push(b); };
  for (const q of p.parts) { const b = q.id === 'kit' ? kit : find[q.id], [x, y, w, h] = q.hit; set(b, q.x + x, q.y - y, w, h); if (q.id === 'kit') b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', names(q.id)); }
  const { compass: c, sign: s } = p, [x, y, sw, sh] = s.hit || [-s.w / 2, -0.55, s.w, 1.1]; set(find.camera, c.x - 0.55 * c.s, c.y + 0.55 * c.s, 1.1 * c.s, 1.1 * c.s); find.camera.setAttribute('aria-label', NAMES.camera); set(here, s.x + x, s.y - y, sw, sh); dock.replaceChildren(view.canvas, ...all); follow(true);
}
// It follows the game: what lies at the hero's feet, how they are, and whether the camera has been turned. On a phone whatever is open lies over it.
function follow(force) {
  const a = ready() ? now() : doing, sign = JSON.stringify(a); dock.hidden = document.body.dataset.screen !== 'play' || (touch.matches && !!game.dialogs.open && !game.dialogs.open.walks); if (sign !== drawn || force) { drawn = sign; doing = a; here.hidden = !a; here.setAttribute('aria-label', a?.what || ''); view.say(a?.what || ''); }
  for (const [id, on] of [['bag', !!game.bag.box || game.bag.lies], ['fire', game.belt.open], ['cast', game.spells.open]]) { view.opens(id, on); if (find[id].getAttribute('aria-expanded') !== String(on)) find[id].setAttribute('aria-expanded', on); }
  tally(); load(); view.shows('kick', { by: bootsOf(game.state.gear?.worn.boots) }); view.shows('bag', { stage: heavy(game.state.status.burden) }); const off = !!game.stage?.astray; if (off !== view.off || force) view.astray(off); find.camera.hidden = !off;
}
// How the hero is: how much of the heart and of the star is left, and what ails them. A heart that is nearly gone beats once with every turn.
const BAD = /weak|faint|starv|strain|overtax|overload|stone|slime|chok|poison|ill|lava/i; let ails = '', turn = null;
// What is readied sticks out of the quiver, and how many there are is cut into it.
let loaded = null;
function load() {
  const s = readied(), key = s ? `${s.key} ${s.text}` : ''; if (key !== loaded) { loaded = key; view.holds('fire', s ? { by: kindOf(s.thing), count: s.count } : null); } else if (armed === out()) return; if (touch.matches && !open && armed !== out()) { draw(); return; } armed = out();
  const line = names('fire'); find.fire.setAttribute('aria-label', line); if (pointed === 'fire') { view.hover = null; view.point('fire', line); }
}
// Of nothing there is only the hollow, without a number.
function tally() {
  const s = game.state.status; if (!+s.hpmax) return; for (const [id, now, most] of [['health', +s.hp || 0, +s.hpmax], ['power', +s.power || 0, +s.powermax || 1]]) { view.tellOf(id, { stage: now > 0 ? Math.max(1, Math.min(STAGES, Math.ceil((now / most) * STAGES - 1e-6))) : 0, text: now > 0 ? String(now) : '' }); const line = names(id); if (find[id].getAttribute('aria-label') !== line) { find[id].setAttribute('aria-label', line); if (pointed === id) { view.hover = null; view.point(id, line); } } }
  if (s.time !== turn) { if (turn !== null && +s.hp > 0 && bandOf(+s.hp, +s.hpmax) === 'low') view.beat('health'); turn = s.time; }
  const list = [...[s.hunger, s.burden], ...game.state.conditions.map((c) => CONDITION[c] ?? c)].filter((x) => x?.trim()).map((text) => ({ text: text.trim()[0].toUpperCase() + text.trim().slice(1), bad: BAD.test(text) })).sort((a, b) => b.bad - a.bad), key = JSON.stringify(list); if (key !== ails) { ails = key; view.ail(list); }
}

// ---- what the game says, and what it is told ----
// The words are taken from #log, which stays as it is for whoever has it read aloud. What was said at one time is one paragraph, as in a terminal. The line under it is written on: / or a click begins, and while something is
// written the lines above are the commands that it may mean. On a phone the tablet has only the newest message, and a touch pulls it up, with what was said before and the line to write on.
const el = (tag, name, more = {}) => Object.assign(document.createElement(tag), name && { className: name }, more), log = $('log'), slab = el('div', '', { id: 'words' }), whole = el('button', 'whole', { type: 'button' }), line = el('input', '', { type: 'text', id: 'command', autocomplete: 'off', spellcheck: false, maxLength: 60, enterKeyHint: 'go' }), picks = el('div', 'picks', { id: 'commands' });
for (const [k, v] of Object.entries({ autocapitalize: 'none', autocorrect: 'off', role: 'combobox', 'aria-label': 'Write a command', 'aria-controls': 'commands', 'aria-expanded': 'false', 'aria-autocomplete': 'list' })) line.setAttribute(k, v); picks.setAttribute('role', 'listbox'); picks.setAttribute('aria-label', 'Commands');
const HINT = '/ for a command', OWN = [{ name: 'map', about: 'the whole dungeon so far', own: true, run: () => find.map.click() }, { name: 'settings', about: 'sound, controls and how big the bar is', own: true, run: () => find.settings.click() }];
const words = new WordsView(); let bunch = 0, since = '', stale = false, back = 0, shelfOf = null, hits = null, chosen = 0, wanted = null, asking = false, hinted = false, lately = [], recall = -1;
const questions = new Questions({ slab, words, fit });
const deed = () => JSON.stringify([game.state.status.time, game.state.cursor]), typing = () => document.activeElement === line, up = () => !!words.up;
function hear() { const fresh = [...log.querySelectorAll('.new')]; if (fresh.length) { bunch++; for (const p of fresh) p.dataset.bunch = bunch; } back = 0; since = deed(); stale = false; tellAll(); }
// Every line there is, from the oldest. What has been said since the hero last did something is new.
function spoken() {
  const all = [...log.children], groups = []; for (const p of touch.matches && !up() ? all.slice(-1) : all) { const id = p.dataset.bunch || `p${groups.length}`, g = groups.at(-1); if (g?.id === id) { g.text += `  ${p.textContent}`; g.fresh ||= p.classList.contains('new'); } else groups.push({ id, text: p.textContent, fresh: p.classList.contains('new') }); }
  return groups.flatMap((g) => lines(g.text, words.room).map((text, i) => ({ key: `${g.id}:${i}`, text, old: stale || !g.fresh })));
}
// On a phone the hero's numbers are cut into the top of the tablet when it is pulled up, over what was said. And until somebody has walked, how to walk is on it: once.
const coach = $('coach'), hint = () => touch.matches && !up() && !coach.hidden; new MutationObserver(() => tellAll()).observe(coach, { attributes: true, attributeFilter: ['hidden'] });
function numbers() {
  if (!touch.matches || !up() || !+game.state.status.hpmax) return []; const s = game.state.status, more = [s.exp && `Exp ${s.exp}`, s.align].filter(Boolean), text = (l) => l.filter(Boolean).join(', '), place = (game.state.place || '').replace('Dlvl:', 'dungeon level ');
  return [text([s.title, place]), text(LINES.health(s).slice(1)), text([...LINES.power(s).slice(1), ...more])].filter(Boolean).flatMap((t, n) => lines(t, words.room).map((l, i) => ({ key: `n${n}:${i}`, text: l }))).concat({ key: 'n-', text: '' });
}
const rows = () => Math.max(1, words.count - numbers().length);
function tellAll(now = false) {
  if (!words.rows.length) return; if (questions.q) { questions.lay(); return; } words.pace = hits && touch.matches ? 2 : 1;
  if (hits) { const n = words.count, first = Math.max(0, Math.min(chosen - (n > 3 ? n - 2 : 1), hits.length - n)); words.show(hits.length ? hits.slice(first, first + n).map((c, i) => ({ key: `/${c.name}`, text: short(`/${c.name}  ${c.about}`, words.room), old: first + i !== chosen })) : [{ key: '/', text: 'No command like that', old: true }], { now: true }); seatPicks(first, n); return; }
  picks.replaceChildren(); if (hint()) { words.show(lines(coach.textContent.replace(/([.?!])(?=\S)/g, '$1 '), words.room).map((text, i) => ({ key: `h${i}`, text })), { now, middle: true }); return; }
  const all = spoken(), end = all.length - back, top = numbers(), n = rows(); let some;
  if (touch.matches && !up()) { some = all.slice(0, n); if (all.length > n) some[n - 1] = { ...some[n - 1], text: `${some[n - 1].text.replace(/\W+$/, '')}...` }; }
  else { some = all.slice(Math.max(0, end - n), end); const cut = all[end - n - 1]; if (!back && some[0] && cut && !cut.old && !some[0].old) some[0] = { ...some[0], text: `... ${some[0].text}` }; }      // there is more of it above
  if (top.length) some = [...top, ...Array.from({ length: Math.max(0, n - some.length) }, (_, i) => ({ key: `-${i}`, text: '' })), ...some];
  words.show(some, { now, middle: touch.matches && !up() });
}
function writeOn() { if (!words.rows.length) return; if (questions.q) { questions.write(); return; } const on = typing(), t = tidy(line.value), gone = line.value.length - line.value.replace(/^[\s/#]+/, '').length; if (on) words.type(`/${t}`, 1 + Math.max(0, (line.selectionStart ?? line.value.length) - gone), false); else words.type(hinted ? HINT : '/', null, true); }
function seatPicks(first, n) {
  const u = words.unit, h = words.line * u * words.pace; line.setAttribute('aria-expanded', 'true'); picks.replaceChildren(...hits.slice(first, first + n).map((c, i) => { const b = el('button', '', { type: 'button', tabIndex: -1, id: `command${first + i}` }); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', first + i === chosen); b.setAttribute('aria-label', `${c.name}: ${c.about}`); Object.assign(b.style, { bottom: `${words.spot(i + Math.max(0, n - hits.length)) * u - h / 2}px`, height: `${h}px` }); b.onpointerdown = (e) => e.preventDefault(); b.onpointermove = (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && chosen !== first + i) { chosen = first + i; tellAll(); } }; b.onclick = () => run(c); return b; }));
  if (hits[chosen]) line.setAttribute('aria-activedescendant', `command${chosen}`);
}
function search() { hits = line.value.trim() ? findIn(shelve([...OWN, ...(shelfOf || [])], COMMON), line.value) : null; chosen = 0; if (!hits) quiet(); tellAll(true); writeOn(); }
function quiet() { hits = null; line.setAttribute('aria-expanded', 'false'); line.removeAttribute('aria-activedescendant'); }
// NetHack is asked what commands there are as soon as a game waits for its first one, before anybody can want to know: the game takes the keys back with every answer. It is told "none of them" at once (asked, below).
function learn() { if (!shelfOf && !asking && !typing() && ready()) { asking = true; game.press('#'); } }
function begin(text = '') { if (!ready() || (touch.matches && !up())) return false; line.value = text; recall = -1; line.focus({ preventScroll: true }); search(); return true; }
function done() { line.value = ''; quiet(); back = 0; if (typing()) line.blur(); if (up()) pull(false); $('view').focus({ preventScroll: true }); tellAll(true); writeOn(); }
function run(c) { lately = [c.name, ...lately.filter((n) => n !== c.name)].slice(0, 20); done(); if (c.run) c.run(); else if (ready()) { if (KEYS[c.name]) game.press(KEYS[c.name]); else { wanted = c.name; game.press('#'); } } }
// main.js asks here before it shows a question. Whoever comes to NetHack's own list of commands, from wherever, comes to the tablet instead.
function asked(ask) {
  if (ask.kind !== 'extended') { if (ask.kind === 'command') wanted = null; return null; } shelfOf = ask.commands; if (wanted) { const name = wanted; wanted = null; return { answer: { name } }; }
  if (asking) asking = false; else setTimeout(() => { if (touch.matches) pull(true); begin('/'); }, 60); return { answer: { name: null } };
}
function pull(to) { if (words.up === to || !touch.matches) return; back = 0; words.pull(to); slab.classList.toggle('up', to); settle(); tellAll(true); writeOn(); }
line.addEventListener('input', search); for (const t of ['focus', 'blur', 'keyup', 'click']) line.addEventListener(t, writeOn);
line.addEventListener('blur', () => { if (!line.value && !hits) return; line.value = ''; quiet(); tellAll(true); writeOn(); });
line.addEventListener('keydown', (e) => {
  e.stopPropagation(); if (e.isComposing) return; const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -words.count, PageDown: words.count }[e.key];
  if (e.key === 'Escape') { e.preventDefault(); done(); } else if (e.key === 'Enter') { e.preventDefault(); if (hits?.[chosen]) run(hits[chosen]); else if (!hits) done(); } else if (e.key === 'Tab') { e.preventDefault(); if (hits?.[chosen]) { line.value = `/${hits[chosen].name}`; search(); } }
  else if (step && hits && recall < 0) { e.preventDefault(); chosen = Math.max(0, Math.min(hits.length - 1, chosen + step)); tellAll(); } else if (step && lately.length) { e.preventDefault(); recall = Math.max(-1, Math.min(lately.length - 1, recall - Math.sign(step))); line.value = recall < 0 ? '' : `/${lately[recall]}`; search(); } else recall = -1;
});
// In NetHack's own controls / still asks what a letter on the map is.
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || typing() || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]') || !(e.key === '#' || (e.key === '/' && settings.get('controls') === 'clayhack')) || !ready()) return; if (touch.matches) pull(true); if (begin('/')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// Looking back: the wheel, or a finger. Pulled down when there is nothing older, or by the line it is written on, it goes back to where it lies.
const slide = (by) => { if (questions.q) return false; if (hits) { const to = Math.max(0, Math.min(hits.length - 1, chosen - by)); if (to !== chosen) { chosen = to; tellAll(); } return true; } const most = Math.max(0, spoken().length - rows()), to = Math.max(0, Math.min(most, back + by)); if (to === back) return false; back = to; tellAll(true); return true; }; let rolled = 0, grip = null;
slab.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); rolled -= e.deltaY * (e.deltaMode ? 20 : 1); const by = Math.trunc(rolled / 24); if (by) { rolled -= by * 24; slide(by); } }, { passive: false });
slab.addEventListener('pointerdown', (e) => { grip = { y: e.clientY, from: e.clientY, low: e.target === line, moved: false }; }); addEventListener('pointermove', (e) => { if (!grip || !up()) return; const h = words.line * words.unit, by = Math.trunc((e.clientY - grip.y) / h); if (Math.abs(e.clientY - grip.from) > 10) grip.moved = true; if (!by) return; grip.y += by * h; if ((grip.low || !slide(by)) && by > 0 && e.clientY - grip.from > 30) { grip = null; if (questions.q) questions.end(); else done(); } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (grip?.moved) setTimeout(() => { grip = null; }); else grip = null; });
whole.onclick = () => { if (grip?.moved) return; if (touch.matches) { if (!up() && !game.dialogs.open) pull(true); } else begin(); }; for (const [t, on] of [['pointerenter', true], ['pointerleave', false]]) slab.addEventListener(t, (e) => { if (e.pointerType !== 'mouse' || touch.matches) return; hinted = on; writeOn(); });
// A touch beside the tablet only puts it away. The click that comes of that touch would still walk there, so it is kept back too.
let spent = false; addEventListener('pointerdown', (e) => { spent = false; if (!questions.q && !slab.contains(e.target) && (up() || typing())) { spent = up() && $('game').contains(e.target); done(); if (spent) { e.preventDefault(); e.stopPropagation(); } } }, true);
addEventListener('click', (e) => { if (!spent || !e.detail) return; spent = false; e.preventDefault(); e.stopPropagation(); }, true);
slab.append(words.canvas, whole, picks, line); log.after(slab); new MutationObserver(hear).observe(log, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
// Where it is: at the left, and on under the end of the tray. On a phone what is written on goes above the letters that come up from below.
// A question on a phone pulls the tablet up as far as it needs, and lets go of it again.
function fit() { const on = !!questions.q, was = up(); if (touch.matches) { if (on) line.blur(); words.up = on; slab.classList.toggle('up', on); } settle(); if (touch.matches && on && !was) words.rise(); tellAll(true); writeOn(); }
const PHONE = { unit: 32, high: 54, line: 0.62 }; let tray = { wide: 0, high: 0 };
function settle() {
  let fit; const q = questions.q;
  if (touch.matches) { const v = window.visualViewport, under = up() && v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0, whole = q && questions.whole(innerWidth / PHONE.unit, 0, PHONE.line), most = whole ? 3 : q ? Math.max(1, questions.plan(roomOf(innerWidth / PHONE.unit), 0).rows - 1) : Math.max(3, Math.min(10, Math.floor(((innerHeight - under) * 0.72) / (PHONE.line * PHONE.unit)) - 1)), tall = whole ? Math.round(whole.high * PHONE.unit) : (most + 1) * PHONE.line * PHONE.unit + 14; slab.style.cssText = `left:0;bottom:${under}px;width:${innerWidth}px;height:${up() ? tall : PHONE.high}px`; fit = { wide: innerWidth, high: PHONE.high, tall, unit: PHONE.unit, rows: 2, most, prompt: false, line: PHONE.line }; }
  else { const high = Math.max(88, tray.high), wide = innerWidth - tray.wide; if (up()) { words.up = false; slab.classList.remove('up'); } slab.style.cssText = `left:0;bottom:0;width:${wide}px;height:${high}px`; fit = { wide: wide + 14, high, unit: Math.max(30, Math.min(36, high / 2.86)), rows: 3, prompt: true }; }
  document.body.style.setProperty('--tablet-w', `${fit.wide}px`); document.body.style.setProperty('--tablet-h', `${fit.high}px`); const anew = words.lay(fit), h = words.line * words.unit * 1.15; Object.assign(line.style, { bottom: `${words.spot(-1) * words.unit - h / 2}px`, height: `${h}px`, display: touch.matches && !up() ? 'none' : '' }); whole.setAttribute('aria-label', touch.matches ? 'What was said, and other commands' : 'Write a command'); Object.assign(questions.input.style, { bottom: line.style.bottom, height: line.style.height }); words.start(); if (anew) { tellAll(true); writeOn(); }
}
window.visualViewport?.addEventListener('resize', () => { if (up()) settle(); });

// How big it is, in the settings.

// main.js asks here before it shows a question.
window.clayBench = { asked, view, words, questions, own: OWN }; game.dialogs.tablet = questions;
for (const name of ['bench-health', 'bench-power']) shelf.get({ kind: 'prop', name, cols: STAGES }); for (const name of Object.values(OPEN)) shelf.get({ kind: 'prop', name, ...(name === OPEN.fire && { rows: 2 }) });
const again = () => { draw(); settle(); dispatchEvent(new Event('resize')); }; let was = `${innerWidth}x${innerHeight}${touch.matches}`; settings.onChange((k) => { if (k === 'bar') again(); });
addEventListener('resize', () => { const s = `${innerWidth}x${innerHeight}${touch.matches}`; if (s !== was) { was = s; draw(); settle(); } });
(game.titleSet?.up || Promise.resolve()).then(() => view.start()); again(); hear(); setInterval(() => { follow(); learn(); if (!stale && deed() !== since) { stale = true; tellAll(true); } }, 120);
