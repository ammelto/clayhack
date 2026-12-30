// The trophy building of any class, however much was won, on its diorama: const r = await import('/test/browser-rooms.js'); await r.open('wizard', 4); await r.see('room').
import { dungeon } from './dungeon.js';
import { View } from '../src/view/sculpture/view.js';

export const DEEDS = ['You completed Sokoban.', 'You completed the Gnomish Mines.', 'You defeated Medusa.', 'You handled the Bell of Opening.', 'You entered Gehennom.', 'You handled the Candelabrum of Invocation.', 'You had the Book of the Dead.', 'You ascended!'];
const FOES = ['newt', 'jackal', 'gnome', 'dwarf', 'giant ant', 'soldier ant', 'cockatrice', 'troll', 'floating eye', 'giant beetle', 'owlbear', 'vampire', 'red dragon', 'minotaur', 'leprechaun', 'nymph', 'lizard', 'xorn'], nap = (ms) => new Promise((r) => setTimeout(r, ms));
let view = null;
// who: a class by its model's name. deeds: how many of the eight. more: { foes, gold, xl, how, seed, main, mines, sokoban, name }
export function game(who, deeds = 0, { foes = 2 + deeds * 2, gold = 50 + deeds * 1500, xl = 3 + deeds * 3, how = deeds === 8 ? 'ascended' : 'died', seed = 7, name = 'Clay', vows = [], ...more } = {}) {
  const g = dungeon({ main: 4 + deeds, mines: deeds ? 3 : 0, sokoban: deeds > 1 ? 4 : 0, seed, ...more }), thing = (n, cls) => ({ key: 'a', text: `a ${n}`, thing: { kind: 'object', name: n, cls, color: 7 } });
  g.m.text = [`Goodbye ${name} the Hero...`, '', `You went with ${900 + deeds * 9000} points,`, `and ${gold} pieces of gold, after ${900 + deeds * 3000} moves.`, `You were level ${xl} with a maximum of ${12 + xl * 6} hit points when you ${how}.`];
  g.m.pages.push({ items: [thing('long sword', 'weapon'), thing('lamp', 'tool'), thing('ruby', 'gem'), thing('scroll of light', 'scroll')] }, { lines: ['Voluntary challenges:', ...vows, '', 'Achievements:', ...DEEDS.slice(0, deeds).map((d) => ` ${d}`), ' You entered a shop.'] }, { lines: ['Vanquished creatures:', '', ...Array.from({ length: foes }, (_, i) => `  ${i + 2} ${FOES[i % FOES.length]}s`)], who: [null, null, ...Array.from({ length: foes }, (_, i) => ({ name: FOES[i % FOES.length], letter: 'x', color: 3 }))] });
  return { ...g, who: { name: who, letter: '@', color: 15 } };
}
export async function open(who, deeds, more) {
  try { view?.close(); } catch { /* it never opened */ } const st = window.clayhack.stage; for (const e of document.body.querySelectorAll('button, .hud, #hud, #touch, #screens, section, footer, header, main > *')) if (!e.contains(st.renderer.domElement)) e.style.visibility = 'hidden';
  const t = performance.now(); view = window.vv = new View(st); await view.open(game(who, deeds, more)); view.begin(); return Math.round(performance.now() - t);
}
// what: 'whole', 'room' or the key of a treasure. to: more for the camera, like { by: 0.6, tilt, turn }.
export async function see(what = 'whole', { by = 1, ...to } = {}, ms = 1500) {
  const i = view.stops.findIndex((s) => s.kind === what || s.key === what); view.visit(i, true); view.goal.far *= by; Object.assign(view.goal, to); view.at = { ...view.goal }; const st = window.clayhack.stage, on = () => { view.at = { ...view.goal }; st.dirty = true; st.tick(1 / 30); };
  for (const end = performance.now() + ms, last = end + 9000; performance.now() < end || (!view.trophy.fine && performance.now() < last); await nap(40)) on(); on(); return view.trophy.fine;
}
export function shot(name, w = 900) { const c = window.clayhack.stage.renderer.domElement, st = window.clayhack.stage, o = document.createElement('canvas'); o.width = w; o.height = Math.round((w * c.height) / c.width); st.dirty = true; st.tick(1 / 60); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return new Promise((ok) => o.toBlob(async (b) => { await fetch(`/shot/${name}.jpg`, { method: 'POST', body: b }); ok(name); }, 'image/jpeg', 0.88)); }
// views: 'room', 'whole', or [what, camera, name].
// One after the other, each from near and from far: await r.all([['wizard', 8], ...]) keeps pictures room-<who>-<deeds> and whole-<who>-<deeds>.
export async function all(list, { more = {}, name = '', views = ['room', 'whole'], w = 900 } = {}) { const said = []; for (const [who, n] of list) { try { const ms = await open(who, n, more), id = `${who.replace(' ', '-')}-${n}${name}`; for (const v of views) { const [what, to, as] = [v].flat(); await see(what, to); await shot(`${as || what}-${id}`, w); } said.push([who, n, ms]); } catch (e) { said.push([who, n, String(e.stack || e).slice(0, 400)]); } } return said; }
