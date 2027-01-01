// The page behind scripts/card-art.mjs that photographs the title for public/title.jpg, which chats show for a link to the game itself. It is the box of the title (src/view/title.js) as it is, from near enough to tell who
// is in it in a small picture. ?keep only shows it, and does not send it.
import * as shelf from '../src/models/shelf.js';
import { RACK, classOf } from '../src/view/classroom.js';
import { Stage } from '../src/view/stage.js';
import { TitleSet } from '../src/view/title.js';

const WIDE = 1200, HIGH = 630, FINE = 2, LENS = Math.tan((15 * Math.PI) / 180) * 0.53, note = document.getElementById('note');
const VIEW = { x: 0, y: 1.5, z: -0.3, yaw: 0, tilt: 0.45, far: (RACK.w + 1) / (2 * LENS * (WIDE / HIGH)), lens: LENS };
class Portrait extends TitleSet { view() { return VIEW; } }
const stage = new Stage(document.getElementById('view')), title = new Portrait(stage); stage.calm = true; title.furnish(classOf()); title.show(); stage.lens.set({ focus: 0.5, band: 0.9, blur: 0.3, vignette: 0.12 });
Object.assign(window, { stage, title, shelf });
// Nothing is changing any more: every figure is there, and it has been drawn since.
async function still() { for (let same = 0, was = -1; same < 12; ) { await new Promise((r) => setTimeout(r, 250)); let n = 0; title.root.traverse((o) => { if (o.isMesh) n++; }); same = n === was && title.heroes.every((h) => h.o) ? same + 1 : 0; was = n; } }
await still(); stage.renderer.setPixelRatio(FINE); stage.renderer.setSize(WIDE, HIGH, false); stage.camera.aspect = WIDE / HIGH; stage.lens.setSize(); stage.stale = true; stage.tick(0.1);
const big = stage.still(), c = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, WIDE, HIGH); const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
document.body.append(c); window.made = c; note.textContent = `${Math.round(blob.size / 1000)} KB`; if (!new URLSearchParams(location.search).has('keep')) { await fetch('/card-art/title.jpg', { method: 'POST', body: blob }); await fetch('/card-art/done', { method: 'POST' }); } document.title = 'Done';
