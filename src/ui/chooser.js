// Choosing who to be. The model on the stand is the same one that will walk the dungeon.
// There are two steps. First the shelf itself is what one picks from: every hero on it is a button (Cast), and so are the cat and the dog. Then that hero is close by, with a tag to fill in, as there is on whatever is made in the class, on which what is chosen has a ring
// drawn round it, and a swipe leads to the next. On a small screen (`small`) what few ever change is on the back of it.
import { ROLES, alignsFor, anyone, gendersFor, roleOf, settle } from '../game/roles.js';
import { settings } from '../settings.js';
import { picker } from './picker.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const nameOf = (r) => (r.role === 'Caveman' ? 'Cave dweller' : r.role);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The heroes on the shelf as buttons, each over the one it is for. Nothing says so, for they are there to be found: a light falls on whoever is touched, and their name is only seen once they are picked. spot(n) is where hero n is on the page now (view/title.js), or null while the camera is still on its way.
export class Cast {
  // pets: { cat, dog }, and pet(v) says which is wanted, or neither.
  constructor(root, { spot, pick, swipe, pet }) {
    this.root = root; this.spot = spot; this.pets = [['cat', 'Cat'], ['dog', 'Dog']].map(([v, name]) => { const b = el('button', 'pet', ''); b.type = 'button'; b.dataset.pet = v; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', false); b.onclick = () => pet(b.getAttribute('aria-pressed') === 'true' ? '' : v); return b; }); this.all = ROLES.map((r, n) => { const b = el('button', '', ''); b.type = 'button'; b.setAttribute('aria-label', nameOf(r)); b.onclick = () => pick(n); root.append(b); return b; }); root.append(...this.pets);
    // A swipe over whoever is close by leads to the next, and a tap on a neighbour to them.
    let from = null; root.addEventListener('pointerdown', (e) => { from = e.target === root ? [e.clientX, e.clientY] : null; }); root.addEventListener('pointercancel', () => { from = null; });
    root.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) swipe(dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 10) swipe(0, e.clientX, e.clientY); });
  }
  mark(v) { for (const b of this.pets) b.setAttribute('aria-pressed', b.dataset.pet === v); }
  lay() { const them = [...this.all, ...this.pets], all = them.map((b, n) => this.spot(b.dataset.pet || n)); this.root.dataset.on = all[0] !== null; if (all[0]) them.forEach((b, n) => { const { x, y, w, h } = all[n], top = y - h; b.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${top.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(h * 1.21).toFixed(1)}px`; }); }
}

export class Chooser {
  constructor(root, { onPlay, onBack, onLook, onCast, onPet = () => {}, small }) {
    this.root = root; this.onLook = onLook; this.onCast = onCast; this.small = small; this.who = settle(settings.get('hero') || {}); this.mode = '';
    this.name = el('input'); this.name.id = 'heroName'; this.name.maxLength = 20; this.name.autocomplete = 'off'; this.name.value = settings.get('name');
    const label = el('label', '', 'Name'); label.htmlFor = 'heroName'; const named = el('div', 'field'); named.append(label, this.name);
    this.about = el('p', 'about'); this.more = el('div', 'more');
    const pet = picker('Pet', [['', 'Any'], ['cat', 'Cat'], ['dog', 'Dog'], ['none', 'None']], (v) => { this.pet = v; onPet(v); }); this.pet = ''; this.petRow = pet; this.onPet = onPet;
    const mode = picker('Game', [['', 'Real'], ['tutorial', 'Tutorial first'], ['explore', 'Practice']], (v) => { this.mode = v; this.tell(); }); this.note = el('p', 'about');
    const go = el('button', 'btn main', 'Into the dungeon'), dice = el('button', 'btn', 'Surprise me'), back = el('button', 'btn', 'Back'), foot = el('div', 'foot'); go.type = dice.type = back.type = 'button';
    go.onclick = () => { const name = this.name.value.replace(/[^A-Za-z ']/g, '').trim() || 'Clay'; settings.set('name', name); settings.set('hero', this.who); onPlay({ ...this.who, name, pettype: this.pet || undefined, tutorial: this.mode === 'tutorial', lessons: this.mode === 'tutorial' && this.ours ? 'clayhack' : undefined, playmode: this.mode === 'explore' ? 'explore' : undefined }); };
    dice.onclick = () => { this.root.dataset.step = 'hero'; this.set(anyone()); }; back.onclick = () => this.back(); foot.append(go, dice, back); this.go = go; this.leave = onBack; this.dice = dice; dice.classList.add('dice'); back.classList.add('back');
    const opts = this.opts = el('button', 'btn opts', 'More'); opts.type = 'button'; opts.onclick = () => this.unfold(this.root.dataset.more !== 'true'); foot.append(opts);
    const turn = el('div', 'turn'), step = (by, text, label) => { const b = el('button', 'btn', text); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = () => this.next(by); return b; }; this.title = el('h2'); this.title.setAttribute('aria-live', 'polite'); turn.append(step(-1, '‹', 'The one before'), this.title, step(1, '›', 'The next one'));
    pet.classList.add('first'); mode.classList.add('later'); this.note.classList.add('later'); named.classList.add('later');
    this.root.append(el('h1', '', 'Who are you?'), turn, this.about, this.more, pet, mode, this.note, named, foot);
    (root.closest('#choosing') || root).addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back(); if (e.key === 'Enter' && e.target === this.name) go.click(); });
  }
  set(change) {
    this.who = settle({ ...this.who, ...change }); const r = roleOf(this.who.role), W = this.who;
    this.about.textContent = r.about; this.title.textContent = nameOf(r);
    const opts = (list) => list.map((v) => [v, cap(v)]);
    this.more.replaceChildren(picker('Race', opts(r.races), (race) => this.set({ race }), W.race), picker('Gender', opts(gendersFor(r)), (gender) => this.set({ gender }), W.gender), picker('Alignment', opts(alignsFor(r, W.race)), (align) => this.set({ align }), W.align));
    if (this.root.dataset.step !== 'cast') this.onLook(r.model, { race: W.race, gender: W.gender, align: W.align });
  }
  want(v) { this.pet = v; this.petRow.mark(v); this.onPet(v); }
  // The shelf, to pick somebody from.
  cast() { this.root.dataset.step = 'cast'; this.unfold(false); this.onCast(); }
  // Hero n of game/roles.js, close by.
  pick(n) { this.root.dataset.step = 'hero'; this.set({ role: ROLES[n].role }); }
  next(by) { this.pick((ROLES.findIndex((r) => r.role === this.who.role) + by + ROLES.length) % ROLES.length); }
  back() { if (this.root.dataset.more === 'true') this.unfold(false); else if (this.root.dataset.step === 'hero') this.cast(); else this.leave(); }
  // Pulled away, on a small screen: from a hero to the shelf, and from the shelf to the title.
  shut() { if (this.root.dataset.step === 'hero') this.cast(); else this.leave(); }
  // What few ever change is out of the way on a small screen.
  unfold(on) { this.root.dataset.more = on; this.opts.textContent = on ? 'Done' : 'More'; this.root.scrollTop = 0; }
  // Which tutorial it is goes by the controls, which are chosen in the settings: ours, or NetHack's own for the classic ones.
  get ours() { return settings.get('controls') !== 'classic'; }
  tell() { this.note.textContent = { explore: 'In practice you may refuse to die. It does not count for the high scores.', tutorial: this.ours ? 'Two short levels that show you how to play. Leave whenever you like.' : 'The two classic levels, which teach the classic keys. Leave whenever you like.' }[this.mode] || ''; }
  // n: whom to begin with, if somebody has been picked already.
  open(n = null) { this.unfold(false); this.root.dataset.step = 'hero'; if (n !== null) this.pick(n); else { this.root.dataset.step = 'cast'; this.set({}); this.cast(); } this.tell(); (n === null ? this.dice : this.go).focus({ preventScroll: true }); }
}
