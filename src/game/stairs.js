// Notices when the hero has taken some stairs, so that the page can show it (view/journey.js). NetHack does not say so: they
// stood on stairs, and now they stand on stairs on another level. A fall, or magic, ends anywhere. No three.js here.
import { KINDS } from './atlas.js';
import { COLS } from '../protocol.js';

const STAIRS = /^(branch )?(up|down)$/;
export class Stairs {
  constructor() { this.last = null; }
  // Each time NetHack wants a command. Notes the level down in the atlas, and returns { from, to, was, first } or null:
  // the two levels, the square the hero left by, and whether they had never been where they are now.
  step(state, atlas) {
    const { here, cursor } = state; if (!here || here.hidden || !cursor) { atlas.note(state); return null; } const first = !atlas.get(here.level); atlas.note(state);
    const kind = KINDS[atlas.get(here.level)?.squares[cursor.y * COLS + cursor.x]] || 'none', was = this.last, now = this.last = { level: here.level, x: cursor.x, y: cursor.y, kind };
    return was && was.level !== now.level && STAIRS.test(was.kind) && STAIRS.test(kind) ? { from: was.level, to: now.level, was, first } : null;
  }
}
