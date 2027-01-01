// What the hero can fire or throw, for the belt that can stay open (ui/belt.js). NetHack has no menu for it, so the engine tells what there is with
// every command (`shots` in protocol.js). Firing is done by NetHack's own commands: #fire for what is readied, #quiver before that for what is not, and
// #throw for what is in the hero's hands. No three.js and no page, so the tests can run it.
//
//   step(ask)         null: nothing to do with the belt, or the player is to choose. { answer }: say this
//   fire(shot)        the answer that begins it, for when NetHack waits for a command. step() does the rest, up to "In what direction?"
//   other()           the same, for everything else, which can be thrown too. NetHack is asked to list all of it, and `wants` is then that list, for the pouch
//                     (ui/pouch.js) to show and answer
import { slotOf } from './pack.js';
import { clearOf } from './spells.js';
const WHICH = { quiver: /^What do you want to ready\?/, throw: /^What do you want to throw\?/ }, ASKS = /^What do you want to fire\?/, ALL = '*';      // ALL: NetHack's key for a list of everything, not only of what it thinks best

// "24 +0 arrows (in quiver pouch)" -> "24 +0 arrows". What is said of its price stays.
export const plain = (text) => text.replace(/ \((?:in quiver(?: pouch)?|at the ready|(?:alternate )?weapon[^)]*|wielded[^)]*|tethered[^)]*)\)/g, '');
export const isChoice = (ask) => ask.kind === 'key' && ASKS.test(ask.query || '');
// What is in the pouch at the end of the belt: all that NetHack lists, but for what hangs on the belt already, and what the hero wears, which has to come off first.
export const inPouch = (items, list) => items.filter((i) => i.pick && i.key !== ALL && !list.some((s) => s.key === i.key) && [null, 'weapon', 'alt', 'quiver'].includes(slotOf(i)));
// How wide: on a phone narrow, or wide if it is held sideways.
export const pouchCols = (squares, small, sideways) => (small ? (sideways ? 10 : 6) : squares <= 24 ? 6 : squares <= 40 ? 8 : 10);
const launcherOf = ({ thing }) => (/bolt/.test(thing.name) ? 'crossbow' : thing.cls === 'gem' || thing.cls === 'rock' ? 'sling' : 'bow');
// Nothing the hero has shoots it. It can still be thrown by hand, badly, so a click still asks NetHack.
export const useless = (s) => s.ammo && !s.launcher && (!s.fetches || s.waits);
// How it goes, in a few words. #fire takes a turn to change weapons, and that is worth knowing first.
export function about(s) {
  const how = s.wielded ? 'In your hand' : !s.ammo ? 'Thrown by hand' : s.launcher ? `For the ${launcherOf(s)} in hand` : s.fetches ? (s.waits ? `Wield your ${launcherOf(s)} to shoot it` : `Takes out your ${launcherOf(s)} first`) : `No ${launcherOf(s)} to shoot it`;
  return s.readied ? `Readied. ${how}` : how;
}

export class Belt {
  constructor() { this.stop(); }
  stop() { this.open = false; this.list = []; this.job = this.wants = null; }
  get readied() { return this.list.find((s) => s.readied) || null; }
  get rest() { return this.list.filter((s) => !s.readied); }

  begin(name, key) { this.job = { name, key, asked: false }; return { key: '#' }; }
  // What is in hand is thrown from there: readying it would mean putting it away first, and NetHack asks about that. So it is with the other weapon.
  // And with something in hand that comes back, #fire throws that and leaves ammunition alone, but a click is for what was clicked.
  fire(s) { return s.wielded || s.other || s.waits ? this.begin('throw', s.key) : this.begin(s.readied ? 'fire' : 'quiver', s.key); }
  other() { const a = this.begin('throw', null); this.job.all = true; return a; }

  // list: what there is to fire now.
  step(ask, list = this.list) {
    this.list = list; const j = this.job; if (!j) return null;
    if (ask.kind === 'extended' && !j.asked) { j.asked = true; return { answer: { name: j.name } }; }
    if (j.all && ask.kind === 'key' && WHICH.throw.test(ask.query || '')) { if (j.listed) { this.job = null; return null; } j.listed = true; return { answer: { key: ALL } }; }
    // With menus for everything it lists the best of them first, and the rest is behind one more choice.
    if (j.all && ask.kind === 'menu' && ask.bag) { const more = !j.more && ask.items.find((i) => i.pick && i.key === ALL); if (more) { j.more = true; return { answer: { picks: [{ index: more.index, count: -1 }] } }; } this.job = null; this.wants = ask; return null; }
    if (j.key && ask.kind === 'key' && WHICH[j.name]?.test(ask.query || '')) { const { key } = j; if (j.name === 'throw') this.job = null; else j.key = null, j.wanted = key; return { answer: { key } }; }
    // With menus for everything it lists them instead, and the letters are the same.
    if (j.key && ask.kind === 'menu' && ask.bag) { const { key } = j, it = ask.items.find((i) => i.pick && i.key === key); if (j.name === 'throw' || !it) this.job = null; else j.key = null, j.wanted = key; return { answer: { picks: it ? [{ index: it.index, count: -1 }] : null } }; }
    if (ask.kind !== 'command') { if (j.name !== 'quiver') this.job = null; return null; }      // a question of NetHack's own, for the player
    this.job = null; const s = this.readied; return j.wanted && s?.key === j.wanted ? { answer: this.begin('fire', null) } : null;      // it is in the quiver now, or NetHack would not have it
  }
}

// The belt in squares. The quiver hangs on the left; the rest hang in rows on straps, `cols` to a row, with a sign for words under the last. The top of
// the first strap is about y = 0, and y goes down. The last place is for everything else that can be thrown.
export const LOOP = 1.22, ROW = 3.05, FIRST = 3.45, LEAST = 4;
export function beltShape(cols, rows) {
  const strap = FIRST + (cols - 0.5) * LOOP + 0.95, middle = FIRST + ((cols - 1) * LOOP) / 2; return { cols, rows, long: cols, strap, middle, left: 0.55, top: 1.85, width: strap + 0.7, height: 1.85 + (rows - 1) * ROW + 4.3 };
}
// Rolled up there is only the quiver, on a short end of the strap, with the buckle that rolls it out again: what one wants to see all the time. SHORT makes a strap as long as that.
const SHORT = -0.7;
export function rolledUp(room, most) { const { strap } = beltShape(SHORT, 1), s = { cols: 1, rows: 1, long: SHORT, strap, middle: strap / 2, left: 0.55, top: 1.85, width: strap + 0.85, height: 6.1, rolled: true }; return { ...s, unit: Math.min(most, room.width / s.width, room.height / s.height) }; }
export const sag = (strap, x) => -0.03 * strap * Math.sin((Math.PI * Math.min(strap, Math.max(0, x))) / strap);
export const placeOf = (i, cols) => ({ x: FIRST + (i % cols) * LOOP, row: Math.floor(i / cols) });
// How many to a row: whatever lets the squares be biggest in the room there is, and then whatever covers least.
export function fit(n, room, most) {
  let best = null;
  for (let cols = LEAST; cols <= 9; cols++) { const rows = Math.max(1, Math.ceil(n / cols)), s = beltShape(cols, rows), unit = Math.min(most, room.width / s.width, room.height / s.height); if (!best || unit > best.unit + 0.01 || (unit > best.unit - 0.01 && s.width * s.height < best.width * best.height)) best = { ...s, unit }; }
  return best;
}
// On a phone it is always one row, so that it covers no more however much is carried. When that is too long for the screen the strap runs off its right
// edge, and what hangs on it slides along under a finger and goes behind the quiver. Half of a thing shows at the edge, to say that there is more.
// room.width is up to the edge of the screen, `margin` is what to leave there when everything fits; FINGER is the least a square may be, in pixels.
export const FINGER = 28;
// strict: it may not be higher than the room, even if that leaves no half of a thing at the edge.
export function fitRow(n, room, most, margin = 8, strict = false) {
  const all = beltShape(Math.max(LEAST, n), 1), best = Math.max(FINGER, Math.min(most, room.height / all.height)), snug = Math.min(best, (room.width - margin) / all.width); if (snug >= FINGER) return { ...all, unit: snug };
  const top = strict ? Math.max(FINGER, room.height / all.height) : Infinity; let unit = 0; for (let k = 2; k < 30; k++) { const u = room.width / (all.left + FIRST + k * LOOP); if (u >= FINGER && u <= top && Math.abs(u - best) < Math.abs(unit - best)) unit = u; } unit ||= FINGER;
  const width = room.width / unit, edge = width - all.left; let long = LEAST; while (beltShape(long, 1).strap < edge + 0.3) long++;
  return { ...all, cols: n, long, strap: beltShape(long, 1).strap, middle: (2.6 + edge) / 2, width, unit, slides: true };
}
// On an upright phone the row goes below the hero, or else above, as the book does (clearOf). Which of the two does not depend on how much is carried, or it would change sides when the last arrow is gone.
export function clearRow(n, { tall, width, over, bottom }, most) { const at = clearOf(beltShape(LEAST, 1).height * most, { tall, top: over, bottom }); return { ...fitRow(n, { width, height: at.high }, most, 8, true), over: at.top ?? null }; }
// How far it slides, in squares, and from where a thing is out of sight behind the quiver.
export const slideOf = (n, s) => (s.slides ? Math.max(0, FIRST + (n - 1) * LOOP + 0.9 - (s.width - s.left)) : 0), BEHIND = 1.2;
