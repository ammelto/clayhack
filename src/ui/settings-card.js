// The settings: how to play, and how loud. They are on the box on the side of the kiln (kilnbox.js). Escape opens it during a game.
import { settings, touch } from '../settings.js';
import * as sound from '../sound/player.js';
import { keysFor } from './controls/schemes.js';
import { hot } from './hot.js';
import { KilnBox } from './kilnbox.js';
import { CONTROLS, picker } from './picker.js';

const $ = (id) => document.getElementById(id);
const KEYS = { 'ctrl-d': '\x04', map: '\x0f', esc: '\x1b', save: 'S' };      // for the buttons that do not just press one

export class SettingsCard {
  // go(): the camera goes to the kiln. back(): and back to where it was.
  constructor({ onClose, go = () => {}, back = () => {}, wiring }) {
    const card = this.card = $('settings');
    this.controls = picker('Controls', CONTROLS, (v) => settings.set('controls', v)); this.bar = picker('Bar size', [['small', 'Small'], ['large', 'Large']], (v) => settings.set('bar', v)); $('choices').append(this.controls, this.bar);
    const loud = () => { settings.set('volume', +$('volume').value); sound.volume(); }; this.box = new KilnBox(card.querySelector('.kilnbox'), { turned: loud, wiring });
    $('volume').oninput = loud; $('volume').onchange = () => sound.play('canine_yip');
    for (const b of document.querySelectorAll('.settings')) b.onclick = () => this.show();
    card.addEventListener('click', (e) => { if (e.target.closest('#howPaper')) this.paper(false); else if (e.target.closest('#howTo')) this.paper(true); else if (e.target === card || e.target === this.box.root || e.target.closest('.close')) card.close(); }); this.go = go;
    // A browser may shut a dialog on Escape without asking first, so the key itself is what puts the paper back.
    card.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('howPaper').hidden) { e.preventDefault(); e.stopPropagation(); this.paper(false); } });
    card.addEventListener('cancel', (e) => { if (!$('howPaper').hidden) { e.preventDefault(); this.paper(false); } else if (this.box.inside.on) { e.preventDefault(); this.box.inside.out(); } }); card.addEventListener('close', () => { this.box.stop(); this.paper(false); document.body.dataset.kiln = false; back(); onClose(); });
    settings.onChange(() => this.tell()); this.tell();
  }
  get open() { return this.card.open; }
  show() { if (!this.open) { this.tell(); this.card.showModal(); document.body.dataset.kiln = true; this.box.start(); this.go(); this.card.querySelector('.close').focus({ preventScroll: true }); } }
  // The paper is taken from behind its clip to be read, and a press puts it back.
  paper(on) { const p = $('howPaper'), was = !p.hidden; p.hidden = !on; $('howTo').setAttribute('aria-expanded', on); if (on) { p.scrollTop = 0; p.focus({ preventScroll: true }); } else if (was) $('howTo').focus({ preventScroll: true }); }
  // Everything on the page that depends on a setting.
  tell() {
    const scheme = settings.get('controls'), view = settings.get('view'); this.controls.mark(scheme); this.bar.mark(settings.get('bar'));
    $('volume').value = settings.get('volume'); this.box.tell();
    $('keyList').replaceChildren(...keysFor(scheme, view, touch.matches).flatMap(([what, how]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = what; d.textContent = how; return [t, d]; }));
    document.body.dataset.hot = view === 'first' && !touch.matches;      // whether buttons say which key does the same (hot.js)
    for (const b of document.querySelectorAll('#tools button')) hot(b, KEYS[b.dataset.hot || b.dataset.key] ?? b.dataset.key, false);
    for (const b of document.querySelectorAll('#tools [data-key]')) { b.dataset.tip ||= b.title; b.title = scheme === 'clayhack' ? b.dataset.tip.replace('(i)', '(Tab)').replace('(s)', '(Space)') : b.dataset.tip; }
  }
}
