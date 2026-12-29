// A ring of common actions round the middle of the screen, for the gamepad. Clockwise from the top, as in controls/schemes.js.
const ITEMS = [['Up', '<'], ['Fire', 'f'], ['Kick', '\x04'], ['Throw', 't'], ['Down', '>'], ['More', '#'], ['Pick up', ','], ['Cast', 'Z']];
export class Wheel {
  constructor(root) {
    this.box = document.createElement('div'); this.box.id = 'wheel'; this.box.hidden = true; this.at = null; this.box.setAttribute('role', 'status');
    ITEMS.forEach(([name], i) => { const e = document.createElement('span'), a = i * Math.PI / 4; e.textContent = name; e.style.left = `${50 + 40 * Math.sin(a)}%`; e.style.top = `${50 - 40 * Math.cos(a)}%`; this.box.append(e); }); root.append(this.box);
  }
  get open() { return !this.box.hidden; }
  show() { this.box.hidden = false; this.point(null); }
  point(i) { if (i === null && this.at !== null) return; this.at = i; [...this.box.children].forEach((e, j) => e.classList.toggle('on', j === i)); }      // letting the stick go keeps the choice
  hide() { const key = this.at === null ? null : ITEMS[this.at][1]; this.box.hidden = true; this.at = null; return key; }
}
