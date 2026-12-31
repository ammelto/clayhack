// Something to read, as a picture of the clay it is carved into. It is drawn once: words on a stone do not move.
import * as THREE from 'three';
import { FACE, LOOKS, RIM, STEP, opened, paragraphs, tabletShape } from '../game/reading.js';
import * as shelf from '../models/shelf.js';
import { still } from './icons.js';
import { inscribe } from './inscribe.js';
import { plaque, wipe } from './plaque.js';
import { wideOf } from './strokes.js';

const UNIT = 150, CAP = 0.7, LINE = 1.3;      // pixels to a square, and what plaque.js makes of a line's size
// Break a paragraph where the clay ends. room: how wide it is, in sizes of a letter.
function lines(text, room) { const out = []; let line = ''; for (const word of text.split(/\s+/)) { const more = line ? `${line} ${word}` : word; if (line && wideOf(more) * CAP > room) { out.push(line); line = word; } else line = more; } if (line) out.push(line); return out; }
// How it is laid out in a window with this much width for it. A few words are cut large, a long story small.
export function layout({ on, words }, wide) {
  const look = LOOKS[on], all = look.middle ? words.map((w) => w.trim()).filter(Boolean) : paragraphs(words), many = all.join(' ').length, size = (many < 40 ? 34 : many < 160 ? 26 : many < 500 ? 22 : 19) / UNIT, room = Math.min(wide / UNIT, look.wide ?? 9) - look.side * 2;
  const text = all.flatMap((p, i) => [...(i && !look.middle ? [''] : []), ...lines(p, room / size)]), widest = Math.max(...text.map((t) => wideOf(t) * CAP * size)) + 0.04, cols = Math.max(4, Math.ceil(Math.min(room, widest) / STEP)), rows = Math.max(1, Math.ceil((text.length * LINE * size + 0.03) / STEP));
  return { on, size, text, cols, rows, ...tabletShape(on, cols, rows) };
}
const picture = (g, w, h) => still(g, w, h, Math.round(w * UNIT), Math.round(h * UNIT));
const blank = async (l, rows) => new THREE.Group().add((await shelf.want({ kind: 'prop', name: `tablet-${l.on}`, cols: l.cols, rows })).clone());
const cutIn = (l) => { const look = LOOKS[l.on]; return plaque(l.text.map((text) => ({ text })), l.words.w, l.words.h, { size: l.size, align: look.middle ? 'center' : 'left', middle: true, bold: l.size > 0.2, ...(look.ink && { ink: look.ink }) }); };
// ready(canvas) once it has been sculpted, or null if it cannot be drawn. The canvas is `wide` pixels of the page wide at most.
export async function carve(reading, wide, ready) {
  const l = layout(reading, wide), g = await blank(l, l.rows), p = cutIn(l); p.position.set(0, l.y, FACE + 0.012); g.add(p); const canvas = picture(g, l.w + RIM * 2, l.h + RIM * 2); wipe(p); ready(canvas);
}
// The same in two pictures, for a page that may be longer than the window: { sheet, words, at, w, h }. The sheet is no higher than `high` pixels, and the words go over it at `at` (opened() in game/reading.js).
export async function unroll(reading, wide, high) {
  const l = layout(reading, wide), o = opened(l.on, l.cols, l.rows, high / UNIT), g = await blank(l, o.rows), w = o.w + RIM * 2, h = o.h + RIM * 2, sheet = picture(g, w, h), p = cutIn(l), words = sheet && picture(new THREE.Group().add(p), l.words.w, l.words.h); wipe(p);
  return words ? { sheet, words, at: o.at, w, h } : null;
}
const LAMP = new THREE.Color(1.14, 0.98, 0.76);      // the dungeon is lit by torches, and the light for pictures is whiter
// A tile of the floor, broken out of it: that very tile, with its joints, its pattern and its colour, and the words in it if there are any. It is where
// it was on the map. tile: from terrain.js. userData.done() gives back what it took up, but for the words: see wipe().
export function pieceOf({ geometry, material, own, color }, carving) {
  const one = new THREE.InstancedMesh(geometry, material, 1), piece = new THREE.Group(); one.setMatrixAt(0, own); one.setColorAt(0, color.clone().multiply(LAMP)); one.frustumCulled = false; one.castShadow = one.receiveShadow = true;
  piece.add(one); if (carving) piece.add(inscribe(geometry, own, carving, { fine: 800 })); piece.userData.done = () => one.dispose(); return piece;
}
// Words on the floor: the tile they are on, held up to be read. It leans back a little, so that it can be seen to be a piece of something.
export function breakout(tile, carving, wide) {
  const [x, , z] = tile.own.elements.slice(12), piece = pieceOf(tile, carving), g = new THREE.Group(), all = new THREE.Group(), w = 1.1, h = 1.1; piece.position.set(-x, 0.1, -z); g.add(piece); g.rotation.x = Math.PI / 2 - 0.3; all.add(g);
  const canvas = still(all, w, h, wide, Math.round((wide * h) / w)); wipe(piece); piece.userData.done(); return canvas;
}
