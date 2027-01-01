// The hero's bag while it lies open beside the game (ui/bag.js). NetHack shows the inventory only when it is asked, so it is asked again, by its own `i`, which takes no time, whenever something may have changed; and
// whatever is picked from the bag is picked from that menu. So the bag never knows or does more than NetHack says. No three.js and no page, so the tests can run it.
//
//   step(ask, news)     null: nothing to do with the bag. { answer }: say this. `list` is what the hero has, as of the last look
//   pick(key, count)    the answer that begins it, for when NetHack waits for a command. step() does the rest, up to its list of what can be done with that thing
//   sent(ask)           something was answered. Whatever is not a command may have been about a thing
const LATER = 10, GOT = /(^|\s)[a-zA-Z$#] - /;      // LATER: turns after which it is time to look again in any case: candles burn down without a word. GOT: how NetHack says what has come into the pack
export const signOf = ({ gear, shots, status }) => JSON.stringify([gear?.worn, shots?.map((s) => [s.key, s.text]), status.gold, Math.floor((+status.time || 0) / LATER)]);

export class Satchel {
  constructor() { this.stop(); }
  stop() { this.open = false; this.list = []; this.job = null; this.sign = null; this.stale = true; }      // open: the bag is, so it has to stay true

  look() { this.job = { key: null }; return { key: 'i' }; }
  pick(key, count = -1) { this.job = { key, count }; return { key: 'i' }; }
  sent(ask) { if (ask.kind !== 'command' && !this.job) this.stale = true; }

  // sign: what else it shows by that something has changed. idle: nobody is waiting to do something else, so there is time for a look.
  step(ask, { sign = '', messages = [], idle = true } = {}) {
    const j = this.job;
    if (j && ask.kind === 'menu' && ask.bag) {
      this.list = ask.items; this.sign = sign; this.stale = false; if (j.key === null) { j.seen = true; return { answer: { picks: null } }; }
      this.job = null; this.stale = true; const it = ask.items.find((i) => i.pick && i.key === j.key); return { answer: { picks: it ? [{ index: it.index, count: j.count }] : null } };
    }
    if (ask.kind !== 'command') return null; this.job = null;
    if (j) { if (!j.seen) { this.list = []; this.sign = sign; this.stale = false; } return null; }      // without a menu there is nothing in it
    if (messages.length && (this.list.length || messages.some((t) => GOT.test(t)))) this.stale = true;
    if (!this.open || !idle || !(this.stale || this.sign !== sign) || (!this.list.length && this.sign !== null && !messages.some((t) => GOT.test(t)))) return null;      // NetHack says so each time if there is nothing in it
    return { answer: this.look() };
  }
}
