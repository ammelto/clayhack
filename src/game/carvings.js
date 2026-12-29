// The words on the floor of the dungeon, as the hero last read them, and on which square of which level they are. NetHack shows that something is
// engraved on a square, but what it says only when the hero reads it. Until then it is a scrawl, and if it has been scuffed since, the player learns
// of that the next time they read it, as the hero does. Kept with a saved game. No three.js and no page, so the tests can run it.
//
//   Carving { on, text }     on: as in reading.js, but only what is on a floor
import { COLS } from '../protocol.js';

const WRITE = /^What do you want to .+ the .+ here\?$/, FLOOR = /room$|corr$|^S_ice$/;
export const ON_FLOOR = new Set(['dust', 'frost', 'stone', 'burnt', 'paint', 'blood']);

export class Carvings {
  constructor(saved = []) { this.levels = new Map(saved.map(([level, list]) => [level, new Map(list)])); this.stop(); }
  save() { return [...this.levels].filter(([, l]) => l.size).map(([level, l]) => [level, [...l]]); }
  stop() { this.wrote = this.looking = false; }
  get(level, x, y) { return this.levels.get(level)?.get(y * COLS + x) || null; }

  // After every turn, with what there was to read in it (reading.js). Returns the squares that have changed.
  note(state, readings) {
    const { here, hero } = state; if (!here || here.hidden || !hero) return []; if (!this.levels.has(here.level)) this.levels.set(here.level, new Map());
    const on = this.levels.get(here.level), at = hero.y * COLS + hero.x, out = [], read = readings.findLast((r) => ON_FLOOR.has(r.on));
    if (read) { const text = read.words.join(' ').trim(), was = on.get(at); if (was?.text !== text || was.on !== read.on) { on.set(at, { on: read.on, text }); out.push(at); } } else if (this.wrote && on.delete(at)) out.push(at);
    // A bare floor that is seen to have nothing on it: it has been rubbed out. Whoever or whatever is on a square hides that.
    for (const sq of on.keys()) { const x = sq % COLS, y = (sq - x) / COLS, c = state.cell(x, y); if (c && !c.thing && !c.stood && !state.creatureAt(x, y) && !c.terrain.guess && !c.terrain.unknown && !/engr/.test(c.terrain.sym)) { on.delete(sq); out.push(sq); } }
    return out;
  }
  // The hero has written something. NetHack may have let them slip, and does not say so, so they have a look at it: that takes no time in the game.
  // Never when they are blind: then they would feel about on the floor instead, which takes a turn, and can be the death of them if a cockatrice lies there.
  sent(ask, a) { if (ask?.kind === 'line' && WRITE.test(ask.query || '') && a?.text?.trim()) this.wrote = true; }
  step(ask, state, { idle = true } = {}) { if (ask.kind !== 'command') return null; this.looking = false; if (!this.wrote) return null; this.wrote = false; if (!idle || !state.gear || state.gear.flags.includes('blind')) return null; this.looking = true; return { answer: { key: ':' } }; }
}
export const takesWords = (sym) => FLOOR.test(sym);
