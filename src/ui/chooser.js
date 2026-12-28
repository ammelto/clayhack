// Choosing who to be. The model on the stand is the same one that will walk the dungeon.
import { ROLES, alignsFor, anyone, gendersFor, roleOf, settle } from '../game/roles.js';
import { settings } from '../settings.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export class Chooser {
  constructor(root, { onPlay, onBack, onLook }) {
    this.root = root; this.onLook = onLook; this.who = settle(settings.get('hero') || {}); this.mode = '';
    this.name = el('input'); this.name.id = 'heroName'; this.name.maxLength = 20; this.name.autocomplete = 'off'; this.name.value = settings.get('name');
    const label = el('label', '', 'Name'); label.htmlFor = 'heroName'; const named = el('div', 'field'); named.append(label, this.name);
    this.roles = el('div', 'roles'); this.roles.setAttribute('role', 'group'); this.roles.setAttribute('aria-label', 'Role'); this.about = el('p', 'about'); this.more = el('div', 'more');
    for (const r of ROLES) { const b = this.option(r.role === 'Caveman' ? 'Cave dweller' : r.role, () => this.set({ role: r.role })); b.dataset.role = r.role; this.roles.append(b); }
    const pet = this.picker('Pet', [['', 'Any'], ['cat', 'Cat'], ['dog', 'Dog'], ['none', 'None']], (v) => { this.pet = v; }); this.pet = '';
    const mode = this.picker('Game', [['', 'Real'], ['tutorial', 'Tutorial first'], ['explore', 'Practice']], (v) => { this.mode = v; this.note.textContent = v === 'explore' ? 'In practice you may refuse to die. It does not count for the high scores.' : v === 'tutorial' ? 'Two short levels that teach the keys. Leave whenever you like.' : ''; }); this.note = el('p', 'about');
    const go = el('button', 'btn main', 'Into the dungeon'), dice = el('button', 'btn', 'Surprise me'), back = el('button', 'btn', 'Back'), foot = el('div', 'foot'); go.type = dice.type = back.type = 'button';
    go.onclick = () => { const name = this.name.value.replace(/[^A-Za-z ']/g, '').trim() || 'Clay'; settings.set('name', name); settings.set('hero', this.who); onPlay({ ...this.who, name, pettype: this.pet || undefined, tutorial: this.mode === 'tutorial', playmode: this.mode === 'explore' ? 'explore' : undefined }); };
    dice.onclick = () => this.set(anyone()); back.onclick = onBack; foot.append(go, dice, back); this.go = go;
    this.root.append(el('h1', '', 'Who are you?'), this.roles, this.about, this.more, pet, mode, this.note, named, foot);
    this.root.addEventListener('keydown', (e) => { if (e.key === 'Escape') onBack(); if (e.key === 'Enter' && e.target === this.name) go.click(); });
  }
  option(text, onClick) { const b = el('button', 'chip', text); b.type = 'button'; b.onclick = onClick; return b; }
  picker(title, options, choose, now = '') {
    const row = el('div', 'field'), group = el('div', 'chips'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', title); row.append(el('span', '', title), group);
    const mark = (v) => { for (const b of group.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
    for (const [v, text] of options) { const b = this.option(text, () => { mark(v); choose(v); }); b.dataset.v = v; group.append(b); } mark(now); return row;
  }
  set(change) {
    this.who = settle({ ...this.who, ...change }); const r = roleOf(this.who.role), W = this.who;
    for (const b of this.roles.children) b.setAttribute('aria-pressed', b.dataset.role === W.role); this.about.textContent = r.about;
    const opts = (list) => list.map((v) => [v, cap(v)]);
    this.more.replaceChildren(this.picker('Race', opts(r.races), (race) => this.set({ race }), W.race), this.picker('Gender', opts(gendersFor(r)), (gender) => this.set({ gender }), W.gender), this.picker('Alignment', opts(alignsFor(r, W.race)), (align) => this.set({ align }), W.align));
    this.onLook(r.model);
  }
  open() { this.set({}); this.go.focus({ preventScroll: true }); }
}
