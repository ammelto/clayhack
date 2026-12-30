// The page behind scripts/card-art.mjs that photographs the title for public/title.jpg, which chats show for a link to the game itself. It is the rack of the title (src/view/title.js) with
// the name of the game on it, but the heroes stand together under it as for a class photograph, seven in front and six on a step behind them, so that one can tell who they are in a small
// picture. ?keep only shows it, and does not send it.
import { ROLES } from '../src/game/roles.js';
import * as shelf from '../src/models/shelf.js';
import { RACK, classOf } from '../src/view/classroom.js';
import { Stage } from '../src/view/stage.js';
import { TitleSet } from '../src/view/title.js';

const WIDE = 1200, HIGH = 630, FINE = 2, FLOOR = 4.3, NAME = 9, PLY = 0.24, STEP = 7 * PLY, SIZE = 2.12, APART = 2.08, note = document.getElementById('note');
// Who stands where, and how far to the right and to the front of the middle of their place, so that nobody's sword or shield goes through a neighbour.
const FRONT = [['cave dweller', -0.06, 0.24], ['ranger', 0.04, -0.2], ['knight', 0, -0.2], ['valkyrie', 0.08, 0.26], ['wizard', 0.04, -0.16], ['samurai', 0, 0.16], ['barbarian', 0, -0.1]], BACK = [['archeologist', -0.2, 0.06], ['healer', 0.04, -0.08], ['cleric', 0, 0], ['tourist', 0.06, 0], ['monk', 0.02, 0], ['rogue', 0, 0]];
const VIEW = { x: 0, y: 7.93, z: RACK.z, yaw: 0, tilt: 0.05, far: 29, lens: Math.tan((15 * Math.PI) / 180) * 0.53 };
// The class, with nothing on the rack but them.
function posed() {
  const room = classOf(), onRack = (t) => t.z >= RACK.z - 0.3 && t.z < 3.1 && Math.abs(t.x) < RACK.w / 2 && t.make !== 'rack', seat = (row, i, z) => ({ x: (i - (row.length - 1) / 2) * APART + row[i][1], z: z + row[i][2], turn: -(i - (row.length - 1) / 2) * 0.06, size: SIZE });
  const heroes = room.things.filter((t) => t.hero !== undefined).map((t) => { const name = ROLES[t.hero].model, f = FRONT.findIndex((h) => h[0] === name), b = BACK.findIndex((h) => h[0] === name); if (f < 0 && b < 0) throw new Error(`Nowhere for ${name}`); return f >= 0 ? { ...t, ...seat(FRONT, f, RACK.z + 0.56), y: FLOOR } : { ...t, ...seat(BACK, b, RACK.z - 0.8), y: FLOOR + STEP }; });
  const rack = room.things.find((t) => t.make === 'rack' && t.x === 0), rest = room.things.filter((t) => (t.make === 'rack' ? t.x !== 0 : !onRack(t)) && t.name !== 'shop-apron');      // half of the hat that hangs with it would show at the edge
  return { ...room, things: [{ ...rack, boards: [1.6, FLOOR, NAME, 13] }, ...heroes, ...Array.from({ length: Math.round(STEP / PLY) }, (_, i) => ({ make: 'board', turn: 0, size: 1, x: (i % 2) * 0.06, y: FLOOR + i * PLY, z: RACK.z - 0.94, w: 13.4, d: 0.88, walls: ['back'] })), ...rest] };
}
// The board with the name on it keeps the lamps off whoever is under it, so here they have more light from the front.
class Portrait extends TitleSet { view() { return VIEW; } light() { super.light(); const { torch, set } = this.stage; set.fill.intensity = 1.75; torch.position.y = VIEW.y - 1.4; torch.position.z = RACK.z + 9; torch.distance = 30; torch.intensity = 46; } }
const stage = new Stage(document.getElementById('view')), title = new Portrait(stage); stage.calm = true; title.furnish(posed(), NAME); title.show(); stage.lens.set({ focus: 0.5, band: 0.9, blur: 0.3, vignette: 0.12 });
Object.assign(window, { stage, title, shelf });
// Nothing is changing any more: every figure is there, and it has been drawn since.
async function still() { for (let same = 0, was = -1; same < 12; ) { await new Promise((r) => setTimeout(r, 250)); let n = 0; title.root.traverse((o) => { if (o.isMesh) n++; }); same = n === was && title.heroes.every((h) => h.o) ? same + 1 : 0; was = n; } }
await still(); stage.renderer.setPixelRatio(FINE); stage.renderer.setSize(WIDE, HIGH, false); stage.camera.aspect = WIDE / HIGH; stage.lens.setSize(); stage.stale = true; stage.tick(0.1);
const big = stage.still(), c = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, WIDE, HIGH); const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
document.body.append(c); window.made = c; note.textContent = `${Math.round(blob.size / 1000)} KB`; if (!new URLSearchParams(location.search).has('keep')) { await fetch('/card-art/title.jpg', { method: 'POST', body: blob }); await fetch('/card-art/done', { method: 'POST' }); } document.title = 'Done';
