// How near the camera is to the hero, and what follows from it. Near, it looks along the floor, at faces and lit walls; far off it looks down, as on a plan. Past the near end one is inside the hero's
// head, and past the far end is the map. Each end holds a little: it takes a push of its own to go past it, so that nobody lands there by accident.
export const IN = 0.6, OUT = 2.2, PUSH = 0.3, PAUSE = 700;      // the nearest and the furthest, as parts of the usual distance; how hard to push at an end; after so many milliseconds a push is forgotten
const LOW = 36, USUAL = 44, HIGH = 66, RAD = Math.PI / 180;      // how steeply the camera looks down: nearest, as usual, and furthest off, which is nearly as steep as on the map (ABOVE in tower.js)

// How steeply it looks down from there. Every turn of the wheel tilts it as much as the last.
export function tiltAt(zoom) { const k = zoom < 1 ? Math.log(zoom) / Math.log(IN) : Math.log(zoom) / Math.log(OUT); return (USUAL + ((zoom < 1 ? LOW : HIGH) - USUAL) * Math.min(1, k)) * RAD; }

export class Reach {
  constructor() { this.push = 0; this.last = -Infinity; }
  // f: how much further off (over 1) or closer (under 1). Returns how far off that is, and where it leads, if it goes past an end: 'first', 'map', or 'third', which is out of the hero's head again.
  // hold: how much a push counts for. A stick that is held pushes all the while.
  by(f, zoom, first, now, hold = 1) {
    if (now - this.last > PAUSE || Math.sign(this.push) !== Math.sign(Math.log(f))) this.push = 0; this.last = now;
    const want = first ? null : zoom * f, to = first ? zoom : Math.min(OUT, Math.max(IN, want)), past = first ? Math.max(0, Math.log(f)) : Math.log(want / to); this.push += past * hold;
    if (Math.abs(this.push) < PUSH) return { to, go: null }; const go = first ? 'third' : this.push < 0 ? 'first' : 'map'; this.push = 0; return { to: first ? IN : to, go };
  }
}
