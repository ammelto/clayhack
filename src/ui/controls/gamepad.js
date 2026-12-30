// A gamepad, in either scheme. The left stick points at a square and A goes there, so that a slip of the thumb costs no turn.
import { sector } from './schemes.js';

const A = 0, B = 1, X = 2, Y = 3, LB = 4, LT = 6, START = 9, RS = 11, PAD = [[12, 0], [15, 2], [13, 4], [14, 6]], FIRST = 320, AGAIN = 130, DEAD = 0.2;
const WAYS = { 0: [0, -1], 2: [1, 0], 4: [0, 1], 6: [-1, 0] };

export class Gamepad {
  // mode(): 'play', 'way' (a direction is wanted), 'spot' (a place on the map is), 'dialog', or null while nothing can be done.
  // 'skip' is for something that goes by itself, until a button has been held long enough: hold(on) says when one is pressed, and when none is any more.
  // ready(): NetHack is waiting. pair: the keyboard's Pair, so that two D-pad buttons make a diagonal too.
  constructor({ mode, ready, act, menu, cancel, point, look, move, press, wheel, pair, first, used, hold = () => {}, pads = () => navigator.getGamepads?.() ?? [] }) {
    Object.assign(this, { mode, ready, act, menu, cancel, point, look, move, press, wheel, pair, first, used, hold, pads }); this.was = []; this.next = 0; this.held = null; this.pushed = null; this.last = 0; this.aim = null;
  }
  start() { let on = false; const loop = (t) => { if (![...this.pads()].some(Boolean)) { on = false; this.pair.clear(); this.hold(false); return; } this.poll(t); requestAnimationFrame(loop); }, go = () => { if (!on) { on = true; requestAnimationFrame(loop); } }; addEventListener('gamepadconnected', go); if ([...this.pads()].some(Boolean)) go(); }

  poll(t) {
    const g = [...this.pads()].find((p) => p?.connected); if (!g) return; const dt = Math.min(50, t - this.last); this.last = t;
    const down = Array.from(g.buttons, (b) => b.pressed || b.value > 0.5), hit = (i) => down[i] && !this.was[i], up = (i) => !down[i] && this.was[i], mode = this.mode(), run = !!down[LT];
    const [lx = 0, ly = 0, rx = 0, ry = 0] = g.axes, step = Math.hypot(lx, ly) > 0.5 ? sector(lx, ly) : null;
    if (down.some((d, i) => d && !this.was[i]) || step !== null || Math.hypot(rx, ry) > DEAD) this.used();
    if (mode !== this.held) { if (this.held === 'skip') this.hold(false); this.held = mode; this.pair.clear(); this.next = Infinity; this.pushed = step; if (mode !== 'play' && this.wheel.open) this.wheel.hide(); }      // what is held from before does not count
    const again = () => t >= this.next && this.ready(), later = (first) => { this.next = t + (first ? FIRST : AGAIN); };
    if (Math.hypot(rx, ry) > DEAD && (mode === 'play' || mode === 'way')) this.look(rx * Math.abs(rx) * dt, ry * Math.abs(ry) * dt);

    if (mode === 'skip') { const any = [A, B, X, Y]; if (any.some(hit)) this.hold(true); else if (!any.some((i) => down[i])) this.hold(false); }
    else if (mode === 'play' && this.wheel.open) {
      this.wheel.point(step); if (hit(B)) { this.wheel.hide(); } else if (up(LB) || hit(A)) { const key = this.wheel.hide(); if (key) this.act({ do: 'key', key }); }
    } else if (mode === 'play' || mode === 'way') {
      if (step !== this.aim) this.point(this.aim = step);
      for (const [i, s] of PAD) { if (hit(i)) { if (mode === 'way') this.act({ do: 'walk', step: s }); else this.pair.down(s, run); } if (up(i)) this.pair.up(s); }
      const to = step ?? (this.first() ? 0 : null);
      if (hit(A)) { if (to !== null) { this.act({ do: 'walk', step: to, run }); later(true); } else if (mode === 'play') this.act({ do: 'here' }); } else if (down[A] && to !== null && mode === 'play' && again()) { this.act({ do: 'walk', step: to, run }); later(false); }
      if (hit(B)) { if (mode === 'way') this.cancel(); else this.menu(to); }
      if (mode === 'play') { if (hit(X)) this.act({ do: 'key', key: 's' }); if (hit(Y)) this.act({ do: 'bag' }); if (hit(LB)) this.wheel.show(); if (hit(RS)) this.act({ do: 'view' }); }
    } else if (mode) {
      // A push of the stick or the D-pad goes one place; holding it goes on.
      const pad = PAD.find(([i]) => down[i])?.[1] ?? null, all = PAD.filter(([i]) => down[i]).length === 2 ? sector(...[0, 1].map((k) => PAD.filter(([i]) => down[i]).reduce((n, [, s]) => n + WAYS[s][k], 0))) : pad;
      const way = mode === 'spot' ? all ?? step : pad ?? (step === null ? null : Math.round(step / 2) % 4 * 2);
      if (way === null) this.pushed = null; else if (way !== this.pushed || again()) { const fresh = this.pushed === null; this.pushed = way; later(fresh); if (mode === 'spot') this.act({ do: 'walk', step: way, run }); else this.move(WAYS[way]); }
      if (hit(A)) this.press(); if (hit(B)) this.cancel();
    }
    if (hit(START)) this.act({ do: 'settings' });
    this.was = down;
  }
}
