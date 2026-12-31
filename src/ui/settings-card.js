// The Settings card: how to play, and how loud. Escape opens it during a game.
import { settings, touch } from '../settings.js';
import * as sound from '../sound/player.js';
import { keysFor } from './controls/schemes.js';
import { hot } from './hot.js';
import { CONTROLS, picker } from './picker.js';

const $ = (id) => document.getElementById(id);
const KEYS = { 'ctrl-d': '\x04', map: '\x0f', esc: '\x1b', save: 'S' };      // for the buttons that do not just press one

export class SettingsCard {
  constructor({ onClose }) {
    const card = this.card = $('settings');
    this.controls = picker('Controls', CONTROLS, (v) => settings.set('controls', v)); this.about = document.createElement('p'); $('choices').append(this.controls, this.about);
    $('volume').oninput = (e) => { settings.set('volume', +e.target.value); sound.volume(); }; $('volume').onchange = () => sound.play('canine_yip');
    $('lookSpeed').oninput = (e) => settings.set('lookSpeed', +e.target.value); $('arrows').onchange = (e) => settings.set('arrows', e.target.checked);
    for (const b of document.querySelectorAll('.settings')) b.onclick = () => this.show();
    card.addEventListener('click', (e) => { if (e.target === card || e.target.closest('.close')) card.close(); }); card.addEventListener('close', onClose);
    settings.onChange(() => this.tell()); this.tell();
  }
  get open() { return this.card.open; }
  show() { if (!this.open) { this.tell(); this.card.showModal(); this.card.querySelector('.close').focus(); } }
  // Everything on the page that depends on a setting.
  tell() {
    const scheme = settings.get('controls'), view = settings.get('view'); this.controls.mark(scheme); this.about.textContent = scheme === 'classic' ? 'NetHack\'s own keys. Tutorial first, when you make a hero, teaches them.' : ''; this.about.hidden = scheme !== 'classic'; document.body.dataset.arrows = $('arrows').checked = !!settings.get('arrows');
    $('volume').value = settings.get('volume'); $('lookSpeed').value = settings.get('lookSpeed'); $('lookRow').hidden = view !== 'first';
    $('keyList').replaceChildren(...keysFor(scheme, view, touch.matches).flatMap(([what, how]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = what; d.textContent = how; return [t, d]; }));
    document.body.dataset.hot = view === 'first' && !touch.matches;      // whether buttons say which key does the same (hot.js)
    for (const b of document.querySelectorAll('#tools button')) hot(b, KEYS[b.dataset.hot || b.dataset.key] ?? b.dataset.key, false); hot(this.card.querySelector('.close'), '\x1b');
    for (const b of document.querySelectorAll('#tools [data-key]')) { b.dataset.tip ||= b.title; b.title = scheme === 'clayhack' ? b.dataset.tip.replace('(i)', '(Tab)').replace('(s)', '(Space)') : b.dataset.tip; }
  }
}
