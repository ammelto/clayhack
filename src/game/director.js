// Turns a turn's events into cues the view can act out, in order. No three.js here, so it can be tested alone.
//
// Cue kinds: { do: 'cell', cell }  { do: 'enter', who }  { do: 'move', key, from, to, far, who }  { do: 'change', who }  { do: 'exit', key }
//   { do: 'gear', gear }  { do: 'sound', name, volume }  { do: 'tune', ... }  { do: 'bell' }  { do: 'achievement', id, moment, again }
//   { do: 'pickup', key, x, y, thing }  { do: 'throw', ... }: something in the air, all the way to where it ends (throws.js)
//   { do: 'die', key }  { do: 'attack', key, target, hit }  { do: 'hurt', key }  { do: 'beat' }  { do: 'reset', place }
// A cell cue has fly: { dx, dy } when its object is in the air: thrown, shot or kicked, and landed: { dx, dy } where it comes down after that.
// Whoever is something else now than they were has a cause, on their move or change cue: 'growth' if NetHack says that they grew up, 'mind' if the hero only imagines it, and 'magic' for all the rest.
// A level cue after a reset has the style of its walls too.
// Cues come in steps: everything inside one step happens together, and steps follow one another.
import { HERO } from '../protocol.js';
import { State } from './state.js';
import { flights, passing } from './throws.js';

// The first turn of a game, before anything of it has been seen: NetHack may have built a level, and sent the hero on from there to its tutorial. All of that is one turn, so only the place where they end up is shown, as if it
// had been the only one, and nobody sees another flicker by. What is no picture, such as what the hero wears, is kept.
const DRAWN = /^(cell|enter|move|change|exit|reset|level|beat|pickup|throw|missile|attack|hurt|die)$/;
const arrived = (steps) => {
  const at = steps.findLastIndex((s) => s.some((c) => c.do === 'reset')); if (at < 1) return steps; const before = steps.slice(0, at), names = before.flat().filter((c) => c.do === 'level'), name = names.findLast((c) => c.name)?.name, style = names.findLast((c) => c.style)?.style;
  const [reset] = steps[at].filter((c) => c.do === 'reset'), level = { ...(style && { style }), ...(name && { name }), ...steps[at].find((c) => c.do === 'level'), do: 'level' };
  return [...before.map((s) => s.filter((c) => !DRAWN.test(c.do))).filter((s) => s.length), [reset, ...(level.name || level.style ? [level] : []), ...steps[at].filter((c) => c.do !== 'reset' && c.do !== 'level')], ...steps.slice(at + 1)];
};

export class Director {
  // atlas: hears of everything too, if there is one.
  constructor(state = new State(), atlas = null) { this.state = state; this.atlas = atlas; this.dying = new Set(); this.air = new Map(); }

  // Returns { steps: [[cue]], messages: [string] }
  take(events) {
    const S = this.state, steps = [], opens = !S.gear; let step = [], missing = new Set(), hp = +S.status.hp || 0, level = +S.status.level || 0, creed = S.status.align;
    const messages = [];
    // The hero is never seen without what they wear: when it is told for the first time, it comes first.
    const dressed = !S.gear && events.find((e) => e.t === 'gear'); if (dressed) { const { t, ...rest } = dressed; steps.push([{ do: t, ...rest }]); }
    const grown = S.status.level === undefined && events.find((e) => e.t === 'status' && e.field === 'level'); if (grown) steps.push([{ do: 'grow', level: +grown.value }]);      // and so does how far they have come
    const close = () => {
      for (const id of missing) { step.push({ do: this.dying.has(id) ? 'die' : 'exit', key: id }); this.dying.delete(id); S.forget(id); }
      missing = new Set(); if (step.length) steps.push(step); step = [];
    };
    const grows = events.filter((e) => e.t === 'message' && /\bgrows? up into\b/.test(e.text)).map((e) => e.text), cause = ({ was }, who) => (was === undefined ? {} : { cause: S.gear?.flags?.includes('hallucinating') ? 'mind' : grows.some((t) => t.includes(who.name)) ? 'growth' : 'magic' });
    const over = passing(events, (x, y) => S.creatureAt(x, y) || events.some((e) => e.t === 'cell' && e.who && e.x === x && e.y === y));
    for (const [at, e] of events.entries()) {
      this.atlas?.hear(e, S);
      // Something flies over somebody, who stays where they are.
      if (over.has(at) && S.creatureAt(e.x, e.y)) { step.push({ do: 'cell', cell: { ...S.cell(e.x, e.y), thing: e.thing }, fly: { dx: 0, dy: 1 }, over: true }); continue; }
      const change = S.apply(e);
      switch (e.t) {
        case 'message': messages.push(e.text); break;
        case 'clear': step = step.filter((c) => c.do !== 'cell'); missing = new Set(); close(); const rest = events.slice(at + 1), until = rest.findIndex((n) => n.t === 'clear'), to = rest.slice(0, until < 0 ? undefined : until).find((n) => n.t === 'level'), place = e.level ?? rest.find((n) => n.t === 'here')?.level ?? S.here?.level; steps.push([{ do: 'reset', ...(place !== undefined && { place }) }, ...(to || e.style ? [{ do: 'level', ...(to && { name: to.name }), ...(e.style && { style: e.style }) }] : [])]); break;      // dress the new level before it is drawn
        case 'cell': {
          step.push({ do: 'cell', cell: change.cell });
          for (const id of change.left || []) missing.add(id);
          const m = change.moved;
          if (m) {
            const id = m.who.key; missing.delete(id);
            const far = Math.max(Math.abs(m.from.x - m.who.x), Math.abs(m.from.y - m.who.y)) > 2;
            step.push({ do: 'move', key: id, from: m.from, to: { x: m.who.x, y: m.who.y }, far, who: m.who, ...cause(change, m.who) });
          } else if (change.came) { missing.delete(change.came.key); step.push({ do: 'enter', who: change.came }); }
          else if (change.changed) { missing.delete(change.changed.key); step.push({ do: 'change', who: change.changed, ...cause(change, change.changed) }); }
          break;
        }
        case 'underfoot': case 'atfeet': if (change.cell) step.push({ do: 'cell', cell: change.cell }); break;
        case 'cursor': {      // An invisible or blind hero is not drawn, but the player should still see who they are.
          const g = S.gear, me = S.hero; if (!e.hero || !g?.shape || (me && S.creatureAt(e.x, e.y) === me)) break;
          const c = S.cell(e.x, e.y); if (c?.thing?.kind === 'effect') break;
          const seen = S.apply({ x: e.x, y: e.y, t: 'cell', terrain: null, thing: c?.thing || null, who: { ...g.shape, id: HERO, hero: true, steed: g.steed || undefined } });
          missing.delete(HERO); step.push({ do: 'cell', cell: seen.cell }); const m = seen.moved;
          step.push(m ? { do: 'move', key: HERO, from: m.from, to: { x: e.x, y: e.y }, far: Math.max(Math.abs(m.from.x - e.x), Math.abs(m.from.y - e.y)) > 2, who: m.who } : { do: 'enter', who: seen.came || seen.changed }); break;
        }
        case 'pickup': step.push({ do: 'pickup', key: HERO, x: e.x, y: e.y, thing: e.thing }); break;
        case 'throw': close(); steps.push([{ do: 'throw', by: e.id, shot: e.shot }]); break;
        case 'missile': { close(); const { t, ...rest } = e; if (e.broke && e.thing) this.air.delete(e.thing.name); steps.push([{ do: 'missile', ...rest }]); break; }
        case 'attack': close(); steps.push([{ do: 'attack', key: e.attacker, target: e.target, hit: e.hit }]); break;
        case 'death': this.dying.add(e.id); break;
        case 'gear': case 'level': case 'sound': case 'tune': case 'bell': case 'achievement': { const { t, ...rest } = e; step.push({ do: t, ...rest }); break; }
        case 'beat': close(); steps.push([{ do: 'beat' }]); break;
        case 'status': if (e.field === 'hp') { const now = +e.value; if (now < hp) step.push({ do: 'hurt', key: HERO, by: hp - now }); hp = now; } else if (e.field === 'level') { if (level && +e.value !== level) step.push({ do: 'grow', level: +e.value }); level = +e.value; } else if (e.field === 'align') { if (creed && e.value !== creed) step.push({ do: 'grow', level: level || 1 }); creed = e.value; } break;
        default:
      }
    }
    for (const cell of S.settle()) step.push({ do: 'cell', cell });
    close(); this.dying.clear(); this.flights(steps); flights(steps, (x, y) => S.cell(x, y), (key) => S.creatures.get(key));
    return { steps: opens ? arrived(steps) : steps, messages };
  }

  // An object that shows on a square for only a beat is on its way somewhere.
  flights(steps) {
    const shown = new Map(); let beats = 0, last = null;
    for (const step of steps) for (const c of step) {
      if (c.do === 'beat') beats++; if (c.do !== 'cell') continue;
      const sq = `${c.cell.x},${c.cell.y}`, was = shown.get(sq), t = c.cell.thing;
      if (was && was.beats < beats && beats - was.beats < 3 && (t?.name !== was.c.cell.thing.name)) { was.c.fly = { dx: 0, dy: 1 }; }
      if (c.over) continue; if (t?.kind === 'object' && !c.cell.stood) shown.set(sq, { c, beats }); else shown.delete(sq);
    }
    // Point each one the way it is going.
    for (const step of steps) for (const c of step) if (c.fly) { if (last && last.cell.thing.name === c.cell.thing.name) { const dx = Math.sign(c.cell.x - last.cell.x), dy = Math.sign(c.cell.y - last.cell.y); if (dx || dy) { c.fly = { dx, dy }; if (!last.aimed) last.fly = c.fly; c.aimed = true; } } last = c; }
    // It has come down where it next shows and stays, there or a square further on, also if somebody stands on it.
    // What fell behind somebody only shows once they have moved off, so the last few flights are remembered for a while.
    for (const [name, a] of this.air) if (--a.left < 0) this.air.delete(name);
    for (const step of steps) for (const c of step) {
      if (c.do === 'reset') this.air.clear(); const t = c.do === 'cell' && c.cell.thing; if (t?.kind !== 'object') continue; if (c.fly) { if (!c.over) this.air.set(t.name, { x: c.cell.x, y: c.cell.y, fly: c.fly, left: 20 }); continue; }
      const from = this.air.get(t.name); if (from && Math.max(Math.abs(c.cell.x - from.x), Math.abs(c.cell.y - from.y)) <= 1) { c.landed = from.fly; this.air.delete(t.name); }
    }
  }
}
