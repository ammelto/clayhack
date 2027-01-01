// The engine's side of debug mode: src/engine/host.js, which also knows what debug/engine/claydebug.c can do. Only in debug builds.
//
// VIEW -> ENGINE: { type: 'debug', do, ... }, done as soon as NetHack waits for a command
//   on, off               off also brings the hero back from the test place first
//   go { floor }          into the test place: 1 the gear, 2 the creatures. 0: back to where the hero was
//   leap { x, y }         straight to a square of this level
//   clear { x, y }        whatever keeps the hero from walking there is gone: a lock, a boulder, a door or hallway being secret
//   say { text }          a line on the tablet
// ENGINE -> VIEW: among the events of a turn
//   debug { on, floor, squares }     floor: of the test place, 0 elsewhere. squares: the whole level as it is, or null if it is as it was, see square()
import { Host } from '../src/engine/host.js';
import * as glyphs from '../src/engine/glyphs.js';

const DO = { switch: 1, go: 2, leap: 3, clear: 4, tell: 5, where: 6 }, NOTHING = '\x1b';      // NOTHING: a key that takes no time. NetHack only notes what is asked while it sleeps, and does it once it has a key
const FLAGS = { locked: 1, shut: 2, boulder: 4, trap: 8, peaceful: 16, pet: 32, hidden: 64 };

export class DebugHost extends Host {
  constructor(...a) {
    super(...a); this.debugging = false; this.wants = []; this.squares = null; this.toldWas = '';
    globalThis.clayTold = (x, y, sym, way, more, obj, mon) => this.squares.push(this.square(x, y, sym, way, more, obj, mon));
  }
  // way: 0 cannot be walked on, 1 can, 2 a door, 3 water or lava
  square(x, y, sym, way, more, obj, mon) {
    const q = { x, y, sym: glyphs.symbolName(sym), way }; for (const [k, bit] of Object.entries(FLAGS)) if (more & bit) q[k] = true;
    if (obj >= 0) q.thing = { name: glyphs.objectName(obj), cls: glyphs.objectClass(obj) }; if (mon >= 0) { const { name, letter, color } = glyphs.monster(mon); q.who = { name, letter, color }; } return q;
  }
  debug(what, a = 0, b = 0) { return this.M._clay_debug_do(DO[what], a, b); }

  receive(msg) {
    if (msg.type !== 'debug') return super.receive(msg); this.wants.push(msg); const p = this.pending; if (p?.ask.kind !== 'command') return undefined;
    const key = this.grant(); if (key) { this.pending = null; p.resolve({ key }); return undefined; }
    this.report(); this.post({ type: 'turn', events: this.takeEvents(), ask: p.ask }); return undefined;      // the same question again, with what is new
  }
  ask(kind, data) { if (kind === 'command') { const key = this.grant(); if (key) return Promise.resolve({ key }); this.report(); } return super.ask(kind, data); }

  // Asks for the next thing. Returns the key NetHack needs to do it, or null if nothing is wanted.
  grant() {
    for (let w; (w = this.wants.shift());) {
      if (w.do === 'say') this.message(w.text);
      else if (w.do === 'on' && !this.debugging) { this.debugging = true; this.message('Debug mode is on. This game no longer counts, and it is not kept.'); this.debug('switch', 1); return NOTHING; }
      else if (w.do === 'off' && this.debugging) {
        if (this.debug('where')) { this.wants.unshift(w); this.debug('go', 0); return NOTHING; }
        this.debugging = false; this.message('Debug mode is off. The rules are as they were, but this game still does not count.'); this.debug('switch', 0); return NOTHING;
      } else if (this.debugging && ['go', 'leap', 'clear'].includes(w.do)) { if (w.do === 'go') this.debug('go', w.floor); else this.debug(w.do, w.x, w.y); return NOTHING; }
    }
    return null;
  }
  report() {
    const floor = this.debugging ? this.debug('where') : 0; this.squares = []; if (this.debugging) this.debug('tell');
    const now = JSON.stringify([this.debugging, floor, this.squares]); if (now === this.toldWas || (!this.debugging && !this.toldWas)) return; this.toldWas = now;
    this.emit('debug', { on: this.debugging, floor, squares: this.squares });
  }
}
