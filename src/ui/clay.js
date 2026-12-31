// What makes a page of clay: the letters of the sculptor as a font (view/hand.js), and a picture of each kind of slab, pat, card and tag (models/props/sheets.js), stretched behind whatever is written on it. A list, a button or a
// line to type on stays what it is, to be scrolled, pressed and read aloud; clay.css says which is made of what. Until the clay is ready, or where there is nothing to draw it with, they have its colours.
import './clay.css';
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { handFont } from '../view/hand.js';
import { still } from '../view/icons.js';

const UNIT = 34, ROOM = 0.12;      // pixels to a square of a sheet, and how much room there is round it in the picture, for an edge that is not straight
// How big a piece is rolled out, and how much of it stays as it is at each edge; what is between is stretched, unless it has none. as: whose shape it has. over: paper is one colour, and shows less of what clay does. name: what is no sheet, which is small, and so is drawn finer.
export const SHEETS = { slab: { cols: 12, rows: 9, edge: 1 }, pat: { cols: 5, rows: 1.4, edge: 0.6 }, main: { cols: 5, rows: 1.4, edge: 0.6 }, card: { cols: 7, rows: 3, edge: 0.7, over: 'rgb(245 233 208 / .66)' }, tag: { cols: 8, rows: 7, edge: [1.2, 0.4, 0.4, 1.2], over: 'rgb(222 184 126 / .3)' }, note: { as: 'card', cols: 5, rows: 1.6, edge: 0.4, over: 'rgb(162 210 230 / .72)' }, medal: { cols: 2.2, rows: 2.4 }, crack: { cols: 12, rows: 8 }, shard: { cols: 6.4, rows: 4.2 }, label: { as: 'tag', cols: 5.2, rows: 1.75, over: 'rgb(245 233 208 / .5)' }, pebble: { name: 'spellbook-shut', cols: 0.72, rows: 0.7, room: 0.02, fine: 4 }, 'lump-0': { cols: 3.4, rows: 2.4 }, 'lump-1': { cols: 3.4, rows: 2.4 }, 'lump-2': { cols: 3.4, rows: 2.4 }, 'lump-3': { cols: 3.4, rows: 2.4 } };

export function letters() {
  if (!globalThis.FontFace) return; const add = (family, o, weight) => { const f = new FontFace(family, handFont(o).buffer, { weight }); document.fonts.add(f); f.load().catch((e) => console.warn('The letters could not be made.', e)); };
  add('Clay Hand', { tool: 0.08 }, '100 500'); add('Clay Hand', { tool: 0.108, weight: 700 }, '600 900'); add('Clay Hand Even', { tool: 0.076, fixed: true, name: 'Clay Hand Even' }, '100 900');
}
export async function sheets() {
  const root = document.documentElement; await Promise.all(Object.entries(SHEETS).map(async ([key, { as = key, name = `sheet-${as}`, cols, rows, edge, over, room = ROOM, fine: more = 1 }]) => {
    const model = await shelf.want({ kind: 'prop', name, cols, rows }), g = new THREE.Group(), w = cols + room * 2, h = rows + room * 2; g.add(model.clone()); const c = still(g, w, h, Math.round(w * UNIT * more), Math.round(h * UNIT * more)); if (!c) return;
    if (over) { const x = c.getContext('2d'); Object.assign(x, { globalCompositeOperation: 'source-atop', fillStyle: over }); x.fillRect(0, 0, c.width, c.height); }
    const blob = await new Promise((ok) => c.toBlob(ok)), fine = c.width / w, sides = edge && [].concat(edge).map((e) => Math.round((e + room) * fine)), url = `url(${URL.createObjectURL(blob)})`; root.style.setProperty(`--${key}`, sides ? `${url} ${sides.join(' ')} fill` : url);
  })); root.dataset.clay = 'ready';
}
letters();
