// What the hero did in the dungeon, and where: the marks a finished game's sculpture wears. No three.js and no page, so the tests can run it.
//   glaze    squares where a blow was struck, by the hero or at them, and where somebody fell to the hero
//   scars    where the hero's health fell into the yellow, or into the red, as the bar shows it
//   firsts   where the hero first slew one of a kind
//   taken    what they picked up off the floor, by its class
// It belongs to the atlas (atlas.js), which tells it everything that happens and which level is which, and is saved with it.
import { COLS, HERO } from '../protocol.js';

const SLEW = /^You (kill|destroy) /, BANDS = ['good', 'mid', 'low'], HOW = { mid: 'yellow', low: 'red' }, spot = (x, y) => y * COLS + x, at = (i) => [i % COLS, Math.floor(i / COLS)];
// The colour of the health bar, as ui/hud.js paints it.
export const bandOf = (hp, max) => { const p = hp / max; return p <= 0.33 ? 'low' : p <= 0.6 ? 'mid' : 'good'; };

export class Deeds {
  // `saved` is what save() gave.
  constructor(saved) {
    this.levels = new Map((saved?.levels || []).map(([level, l]) => [level, { glaze: new Set(l.glaze), scars: new Map(l.scars), firsts: l.firsts, taken: l.taken || [] }])); this.band = saved?.band || null;
    this.slain = new Set([...this.levels.values()].flatMap((l) => l.firsts.map((f) => f.name))); this.wait = []; this.unsure = this.moved = this.slew = false; this.foe = null;
  }
  save() { return { band: this.band, levels: [...this.levels].map(([level, l]) => [level, { glaze: [...l.glaze], scars: [...l.scars], firsts: l.firsts, taken: l.taken }]) }; }
  get(level) {
    const l = this.levels.get(level); if (!l) return null; const xy = (i) => { const [x, y] = at(i); return { x, y }; };
    return { glaze: [...l.glaze].map(at), scars: [...l.scars].map(([i, how]) => ({ ...xy(i), how })), firsts: l.firsts.map((f) => ({ ...f })), taken: l.taken.map((t) => ({ ...t })) };
  }
  // Marks a level: how a link puts them back (run2.js), and how they get there in the first place.
  mark(level, kind, x, y, more) {
    if (!this.levels.has(level)) this.levels.set(level, { glaze: new Set(), scars: new Map(), firsts: [], taken: [] }); const l = this.levels.get(level), i = spot(x, y);
    if (kind === 'glaze') l.glaze.add(i); else if (kind === 'scar') { if (l.scars.get(i) !== 'red') l.scars.set(i, more); }
    else if (kind === 'first') { l.firsts.push({ x, y, ...more }); this.slain.add(more.name); } else l.taken.push({ x, y, ...more });
  }

  // One event, before `state` knows of it.
  hear(e, state) {
    const { hero } = state, status = e.t === 'status' && /^hp(max)?$/.test(e.field); if (this.unsure && !status) this.health(state);
    switch (e.t) {
      case 'status': if (status) this.unsure = true; break;
      // The number of a new level only comes with the next command, so what happens until then has to wait for it.
      case 'clear': if (this.moved) this.wait = []; else this.settle(state.here?.level); this.moved = false; this.left = true; break;
      case 'level': this.moved = !!this.left; break;
      case 'here': this.settle(e.level); break;
      case 'message': this.slew = SLEW.test(e.text); break;
      case 'attack': {
        if (e.attacker !== HERO && e.target !== HERO) break; if (e.attacker === HERO) this.foe = e.target;
        const o = state.creatures.get(e.target) || hero; if (o) this.wait.push(['glaze', o.x, o.y]); break;
      }
      case 'death': {
        const o = state.creatures.get(e.id), mine = this.slew || this.foe === e.id; this.slew = false; if (this.foe === e.id) this.foe = null; if (!mine || !o) break; this.wait.push(['glaze', o.x, o.y]);
        // A hero who sees things does not know what it was.
        if (!this.slain.has(o.name) && !state.conditions.includes('hallu')) { this.slain.add(o.name); this.wait.push(['first', o.x, o.y, { name: o.name, letter: o.letter, color: o.color }]); } break;
      }
      default:
    }
  }
  pick(x, y, item) { this.wait.push(['taken', x, y, { item }]); }
  // Both numbers are in: has the bar changed its colour for the worse? The hero may not be on the map yet.
  health(state) {
    const { hp, hpmax } = state.status, me = state.hero; if (!hp || !+hpmax) { this.unsure = false; return; } const now = bandOf(+hp, +hpmax), was = this.band; if (was && BANDS.indexOf(now) > BANDS.indexOf(was) && !me) return;
    this.unsure = false; this.band = now; if (was && BANDS.indexOf(now) > BANDS.indexOf(was)) this.wait.push(['scar', me.x, me.y, HOW[now]]);
  }
  // The hero is on this level: everything that waited happened there.
  settle(level, state) { if (state && this.unsure) this.health(state); this.moved = this.left = false; if (level === undefined) return; for (const [kind, x, y, more] of this.wait.splice(0)) this.mark(level, kind, x, y, more); }
}
