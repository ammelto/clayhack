// Sets NetHack's own options, for the inside of the box on the kiln (ui/wiring.js). It asks a game for its whole list (#optionsfull), picks what is pressed, passes on what NetHack wants to know about it, and at the end has it write all of them down
// (#saveoptions), so that the next games have them too. No page and no three.js.
//
//   open(send, own)   from a game that waits for a command. send(answer): how to answer it. own: ClayHack's own options, as in extras.js
//   hear(ask, said)   what the game asks next, and the messages before it
//   now               what there is to show: { groups: [{ name, rows }] }, or { ask } for something NetHack wants to know, or null while there is nothing yet
//   set(row), reply(answer), leave()     leave() puts the game back to waiting for a command, and resolves once it does
import { homeOf, GROUPS } from './options.js';

const LIST = 'Set what options?', LINE = /^(\S.*?)\s*\[(.*)\]\s*$/, ON = /^(true|on|enabled|included)$/, SWITCH = /^(true|false|on|off|enabled|disabled)$/, ESC = '\x1b';
// NetHack's list as rows, in groups. What cannot be changed in a game is left out.
export function sorted(items, own = []) {
  const groups = new Map(Object.keys(GROUPS).map((g) => [g, []])); let switches = false;
  for (const i of items) {
    if (i.heading) { switches = /^Booleans/.test(i.text); continue; } const m = i.pick && LINE.exec(i.text.trim()); if (!m) continue; const [, name, value] = m, { group, about, n } = homeOf(name), flips = switches && SWITCH.test(value);
    groups.get(group).push({ name, about, n, index: i.index, flips, on: flips && ON.test(value), value: flips ? '' : value });
  }
  for (const o of own) groups.get('The map').push({ name: o.name, about: o.about, n: 50, own: o, flips: true, on: o.on, value: '' });
  return [...groups].map(([name, rows]) => ({ name, rows: rows.sort((a, b) => a.n - b.n || (a.name < b.name ? -1 : 1)) })).filter((g) => g.rows.length);
}
export class Wiring {
  constructor({ changed = () => {} } = {}) { this.changed = changed; this.now = null; this.on = false; }
  open(send, own = []) { this.send = send; this.own = own; this.on = true; this.now = null; this.dirty = false; this.about = null; this.said = []; this.want = 'list'; send({ key: '#' }); }
  hear(ask, said = []) {
    if (!this.on || !ask) return; const { want } = this;
    if (want === 'over') { if (ask.kind === 'command') { this.finish(); return; } this.send(NO[ask.kind] || {}); return; }
    if (want === 'keep') { if (ask.kind === 'command') { this.finish(true); return; } this.send(ask.kind === 'extended' ? { name: 'saveoptions' } : ask.kind === 'line' ? { text: /^Overwrite/.test(ask.query) ? 'yes' : null } : ask.kind === 'key' ? { key: /^Overwrite/.test(ask.query) ? 'y' : ESC } : NO[ask.kind] || {}); return; }
    this.said.push(...said.filter((t) => !/option (toggled|is now)|^'?\w+'? option/i.test(t)));
    if (ask.kind === 'command') { this.about = null; this.send({ key: '#' }); return; }
    if (ask.kind === 'extended') { this.send({ name: 'optionsfull' }); return; } if (ask.kind === 'pause') { this.send({}); return; }
    if (ask.kind === 'menu' && ask.title === LIST) { this.list = ask; this.about = null; this.now = { groups: sorted(ask.items, this.own), said: this.said }; this.said = []; this.changed(); return; }
    if (ask.kind === 'position') { this.send({ key: ESC }); return; } this.now = { ask, about: this.about, said: this.said }; this.said = []; this.changed();
  }
  // A switch is flipped, and the list comes again. Anything else NetHack asks about first.
  set(row) {
    if (!this.now?.groups) return; if (row.own) { row.own.flip(); this.now = { groups: sorted(this.list.items, this.own), said: [] }; this.changed(); return; }
    this.now = null; this.dirty = true; this.about = row; this.send({ picks: [{ index: row.index, count: -1 }] });
  }
  reply(answer) { if (!this.now?.ask) return; this.now = null; this.send(answer); }
  // Without an answer: back to the list.
  back() { if (this.now?.ask) this.reply(NO[this.now.ask.kind] || {}); }
  leave() { if (!this.on) return Promise.resolve(false); if (this.leaving) return this.leaving; this.leaving = new Promise((ok) => { this.done = ok; }); const { now } = this; this.want = 'over'; if (now) { this.now = null; this.send(now.groups ? { picks: null } : NO[now.ask.kind] || {}); } return this.leaving; }
  finish(kept = false) { if (!kept && this.dirty) { this.want = 'keep'; this.send({ key: '#' }); return; } const { done } = this; this.done = null; this.drop(); done?.(kept); }
  // The game is gone.
  drop() { const { done } = this; this.on = false; this.now = this.leaving = this.done = null; done?.(false); }
}
const NO = { menu: { picks: null }, line: { text: null }, key: { key: ESC }, position: { key: ESC }, extended: { name: null }, text: {}, pause: {} };
