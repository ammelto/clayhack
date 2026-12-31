// A page that is only to be read is on a clipboard: a sheet of paper under a clip, with a pencil for whoever has to put their name on it. The words are words of the page (clay.css), and scroll on the paper; the rest is drawn.
import { ObjectView } from '../view/object.js';

const touch = matchMedia('(pointer: coarse)');
export const canClip = () => ObjectView.can;
export class Clipboard {
  // box: what is as big as it. page: what is written on the paper, and scrolls. shut: the button that puts it away. wide, high: in pixels, how big it would like to be.
  constructor({ box, page, shut, wide = 640, high = 800, pencil = false }) { Object.assign(this, { box, page, shut, wide, high, pencil }); this.v = new ObjectView({ room: 1 }); box.classList.add('clipboard'); box.prepend(this.v.canvas); this.again = () => this.showing && this.lay(); addEventListener('resize', this.again); }
  start() { this.showing = true; this.lay(); this.v.start(); } stop() { this.showing = false; this.v.stop(); } gone() { this.stop(); removeEventListener('resize', this.again); this.v.clear(); }
  lay() {
    const unit = 34, W = Math.min(this.wide, innerWidth - 14), H = Math.min(this.high, innerHeight - (touch.matches ? 46 : 60)), w = W / unit, h = H / unit, { v } = this; v.lay(w, h, unit); Object.assign(this.box.style, { width: `${W}px`, height: `${H}px` }); v.put({ kind: 'prop', name: 'ware-clipboard', cols: Math.round(w * 4) / 4, rows: Math.round(h * 4) / 4 }, { x: w / 2, y: h / 2 }); v.put('ware-clip', { x: w / 2, y: 0.35, z: 0.12 });
    v.put('spellbook-shut', { x: w - 0.3, y: 0.3, z: 0.3, s: 1.3 }); v.over(this.shut, w - 0.95, -0.35, 1.3, 1.3); v.over(this.page, 0.95, 1.25, w - 2, h - 2.15); if (this.pencil) v.put('ware-pencil', { x: w - 0.3, y: h * 0.62, z: 0.3, turn: 1.52, s: 1.15 });
  }
}
