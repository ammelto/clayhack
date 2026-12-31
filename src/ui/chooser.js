// Choosing who to be. The model on the stand is the same one that will walk the dungeon.
// There are two steps on a small screen (`small`). First the shelf itself is what one picks from: every hero on it is a button (Cast). Then that hero is close by, over a sheet with what there is to choose about them, and a swipe leads to the
// next. On a big one the whole form is beside the shelf, and there is only that.
import { ROLES, alignsFor, anyone, gendersFor, roleOf, settle } from '../game/roles.js';
import { settings } from '../settings.js';
import { CONTROLS, chip, picker } from './picker.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const nameOf = (r) => (r.role === 'Caveman' ? 'Cave dweller' : r.role);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The heroes on the shelf as buttons, each over the one it is for. Nothing says so, for they are there to be found: a light falls on whoever is touched, and their name is only seen once they are picked. spot(n) is where hero n is on the page now (view/title.js), or null while the camera is still on its way.
export class Cast {
  constructor(root, { spot, pick, swipe }) {
    this.root = root; this.spot = spot; this.all = ROLES.map((r, n) => { const b = el('button', '', ''); b.type = 'button'; b.setAttribute('aria-label', nameOf(r)); b.onclick = () => pick(n); root.append(b); return b; });
    // A swipe over whoever is close by leads to the next, and a tap on a neighbour to them.
    let from = null; root.addEventListener('pointerdown', (e) => { from = e.target === root ? [e.clientX, e.clientY] : null; }); root.addEventListener('pointercancel', () => { from = null; });
    root.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) swipe(dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 10) swipe(0, e.clientX, e.clientY); });
  }
  lay() { const all = this.all.map((_, n) => this.spot(n)); this.root.dataset.on = all[0] !== null; if (all[0]) this.all.forEach((b, n) => { const { x, y, w, h } = all[n], top = y - h; b.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${top.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(h * 1.21).toFixed(1)}px`; }); }
}

export class Chooser {
  constructor(root, { onPlay, onBack, onLook, onCast, small }) {
    this.root = root; this.onLook = onLook; this.onCast = onCast; this.small = small; this.who = settle(settings.get('hero') || {}); this.mode = '';
    this.name = el('input'); this.name.id = 'heroName'; this.name.maxLength = 20; this.name.autocomplete = 'off'; this.name.value = settings.get('name');
    const label = el('label', '', 'Name'); label.htmlFor = 'heroName'; const named = el('div', 'field'); named.append(label, this.name);
    this.roles = el('div', 'roles'); this.roles.setAttribute('role', 'group'); this.roles.setAttribute('aria-label', 'Role'); this.about = el('p', 'about'); this.more = el('div', 'more');
    for (const r of ROLES) { const b = chip(nameOf(r), () => this.set({ role: r.role })); b.dataset.role = r.role; this.roles.append(b); }
    const pet = picker('Pet', [['', 'Any'], ['cat', 'Cat'], ['dog', 'Dog'], ['none', 'None']], (v) => { this.pet = v; }); this.pet = '';
    const NOTE = { explore: 'In practice you may refuse to die. It does not count for the high scores.', tutorial: 'Two short levels that teach NetHack\'s own keys, so they start with the classic controls. Leave whenever you like.' };
    const mode = picker('Game', [['', 'Real'], ['tutorial', 'Tutorial first'], ['explore', 'Practice']], (v) => {
      if (v === 'tutorial' && this.mode !== v) { this.wanted = this.controls; this.steer('classic'); } else if (v !== 'tutorial' && this.wanted) { this.steer(this.wanted); this.wanted = null; }
      this.mode = v; this.note.textContent = NOTE[v] || '';
    }); this.note = el('p', 'about');
    this.hands = picker('Controls', CONTROLS, (v) => { this.controls = v; this.wanted = null; });
    const go = el('button', 'btn main', 'Into the dungeon'), dice = el('button', 'btn', 'Surprise me'), back = el('button', 'btn', 'Back'), foot = el('div', 'foot'); go.type = dice.type = back.type = 'button';
    go.onclick = () => { const name = this.name.value.replace(/[^A-Za-z ']/g, '').trim() || 'Clay'; settings.set('name', name); settings.set('hero', this.who); settings.set('controls', this.controls); onPlay({ ...this.who, name, pettype: this.pet || undefined, tutorial: this.mode === 'tutorial', playmode: this.mode === 'explore' ? 'explore' : undefined }); };
    dice.onclick = () => { this.root.dataset.step = 'hero'; this.set(anyone()); }; back.onclick = () => this.back(); foot.append(go, dice, back); this.go = go; this.leave = onBack; dice.classList.add('dice'); back.classList.add('back');
    const opts = this.opts = el('button', 'btn opts', 'More'); opts.type = 'button'; opts.onclick = () => this.unfold(this.root.dataset.more !== 'true'); foot.append(opts);
    const turn = el('div', 'turn'), step = (by, text, label) => { const b = el('button', 'btn', text); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = () => this.next(by); return b; }; this.title = el('h2'); this.title.setAttribute('aria-live', 'polite'); turn.append(step(-1, '‹', 'The one before'), this.title, step(1, '›', 'The next one'));
    pet.classList.add('first'); mode.classList.add('later'); this.note.classList.add('later'); this.hands.classList.add('later', 'keys'); named.classList.add('later');
    this.root.append(el('h1', '', 'Who are you?'), turn, this.roles, this.about, this.more, pet, mode, this.note, this.hands, named, foot);
    this.root.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.back(); if (e.key === 'Enter' && e.target === this.name) go.click(); });
  }
  set(change) {
    this.who = settle({ ...this.who, ...change }); const r = roleOf(this.who.role), W = this.who;
    for (const b of this.roles.children) b.setAttribute('aria-pressed', b.dataset.role === W.role); this.about.textContent = r.about; this.title.textContent = nameOf(r);
    const opts = (list) => list.map((v) => [v, cap(v)]);
    this.more.replaceChildren(picker('Race', opts(r.races), (race) => this.set({ race }), W.race), picker('Gender', opts(gendersFor(r)), (gender) => this.set({ gender }), W.gender), picker('Alignment', opts(alignsFor(r, W.race)), (align) => this.set({ align }), W.align));
    if (this.root.dataset.step !== 'cast') this.onLook(r.model, { race: W.race, gender: W.gender, align: W.align });
  }
  // The shelf, to pick somebody from.
  cast() { this.root.dataset.step = 'cast'; this.unfold(false); this.onCast(); }
  // Hero n of game/roles.js, close by.
  pick(n) { this.root.dataset.step = 'hero'; this.set({ role: ROLES[n].role }); }
  next(by) { this.pick((ROLES.findIndex((r) => r.role === this.who.role) + by + ROLES.length) % ROLES.length); }
  back() { if (this.root.dataset.more === 'true') this.unfold(false); else if (this.small() && this.root.dataset.step === 'hero') this.cast(); else this.leave(); }
  // Pulled away, on a small screen: from a hero to the shelf, and from the shelf to the title.
  shut() { if (this.root.dataset.step === 'hero') this.cast(); else this.leave(); }
  // What few ever change is out of the way on a small screen.
  unfold(on) { this.root.dataset.more = on; this.opts.textContent = on ? 'Done' : 'More'; this.root.scrollTop = 0; }
  steer(v) { this.controls = v; this.hands.mark(v); }
  // n: whom to begin with, if somebody has been picked already.
  open(n = null) { this.unfold(false); this.root.dataset.step = 'hero'; if (n !== null) this.pick(n); else if (this.small()) { this.root.dataset.step = 'cast'; this.set({}); this.cast(); } else this.set({}); this.wanted = null; this.steer(this.mode === 'tutorial' ? 'classic' : settings.get('controls')); this.go.focus({ preventScroll: true }); }
}
