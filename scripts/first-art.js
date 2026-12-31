// The page behind scripts/card-art.mjs that photographs the title for src/first.webp, which is there while the title itself is still being made (index.html). It is just what the title shows to begin with, without the cards and before anybody comes in.
// In a wide window the camera is always at the same place (view(null) in src/view/title.js), and a wider one only sees more at the sides: so one picture that is wide enough is right for all of them. ?keep only shows it, and does not send it.
import { Stage } from '../src/view/stage.js';
import { TitleSet } from '../src/view/title.js';

const WIDE = 2592, HIGH = 1080, note = document.getElementById('note');
class Empty extends TitleSet { pose() { this.shadows.show(0); } }
const stage = new Stage(document.getElementById('view')), title = new Empty(stage); stage.calm = true; title.show(); title.hung = title.root.clone(false); Object.assign(window, { stage, title });
while (!title.whole || title.veiled) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 600));
stage.renderer.setPixelRatio(1); stage.renderer.setSize(WIDE, HIGH, false); stage.camera.aspect = WIDE / HIGH; stage.lens.setSize(); stage.stale = true; stage.tick(0.1);
const c = stage.still(), blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.8)); document.body.append(c); note.textContent = `${Math.round(blob.size / 1000)} KB`;
if (!new URLSearchParams(location.search).has('keep')) { await fetch('/card-art/first.webp', { method: 'POST', body: blob }); await fetch('/card-art/done', { method: 'POST' }); } document.title = 'Done';
