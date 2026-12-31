// What one most likely wants to do just here, at the corner of a touch screen under the thumb: pick up what lies there, go down the stairs, and otherwise search. It changes with the square the hero stands on, so one or two buttons
// do for what would take a row of them. Hold Search to go on for ten turns; NetHack stops by itself when something happens. ui/prompts.js knows what there is.
import { quick } from './prompts.js';

const HOLD = 480;
export class Quick {
  // press(key) sends NetHack a key; here() does the obvious thing with the hero's own square; rest() searches for a while; picture(img, thing) draws one.
  constructor({ dock, press, here, rest, picture }) { Object.assign(this, { dock, press, here, rest, picture }); this.drawn = ''; }
  tell(state) {
    const list = quick(state), sign = JSON.stringify(list); if (sign === this.drawn) return; this.drawn = sign;
    this.dock.replaceChildren(...list.map(({ key, what, thing }, i) => {
      const b = document.createElement('button'); b.type = 'button'; if (!i) b.className = 'main'; if (thing && this.picture) { const img = document.createElement('img'); img.alt = ''; b.append(this.picture(img, thing)); } b.append(what); let held = 0, done = false;
      if (key === 's') { b.title = 'Hold to go on for ten turns'; b.onpointerdown = () => { done = false; held = setTimeout(() => { done = true; this.rest(); }, HOLD); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => clearTimeout(held); b.oncontextmenu = (e) => e.preventDefault(); }
      b.onclick = () => { if (done) { done = false; return; } if (key) this.press(key); else this.here(); }; return b;
    }));
  }
}
