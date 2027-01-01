// Runs NetHack and speaks src/protocol.js. This is the only file that reads or writes the engine's memory.
// It works the same in a web worker and in Node, where the tests use it.
//
//   const host = new Host(createModule, (message) => ...);
//   host.receive({ type: 'start', options: {...} });
//
// One host is one game: the engine keeps global state, so a new game needs a new worker.
import { ITEMS, KINDS, itemOf, kindOf } from '../game/atlas.js';
import { TRAP } from '../game/state.js';
import { customColor, letter } from './letters.js';
import { COLS, ROWS, STATUS } from '../protocol.js';
import * as glyphs from './glyphs.js';
import { pageIn, withPages } from './pages.js';

// Fixed for this game, and passed as NETHACKOPTIONS.
const DEFAULTS = {
  name: 'Clay', role: 'Valkyrie', race: 'human', gender: 'female', align: 'neutral', legacy: false, tutorial: false, splash_screen: false,
  news: false,
};
// The player's own to change with O, or in the settings, and to keep with #saveoptions. These start out in .nethackrc, for what is in NETHACKOPTIONS wins over that.
const WRITTEN = /^# NetHack config, saved/;      // by #saveoptions, which leaves out a switch that stands as NetHack itself has it
// What is about one game only, and which #saveoptions writes down too.
const ONCE = /^OPTIONS=!?(name|role|race|gender|align(ment)?|pettype|playmode|legacy|tutorial|splash_screen|news|windowtype|soundlib)\b.*\n/gm;
const OURS = { color: true, mouse_support: true, number_pad: 0, hilite_pet: true, sounds: true };
const CHOICES = { perm_invent: false, autopickup: true, pickup_types: '$', time: true, showexp: true, runmode: 'walk', disclose: '+i +a +v +g +c +o', bones: false };
export const GEAR = ['weapon', 'shield', 'cloak', 'body', 'shirt', 'helmet', 'gloves', 'boots', 'alt', 'eyes'];
const FLAGS = { 1: 'invisible', 2: 'floating', 4: 'flying', 8: 'underwater', 16: 'blind', 32: 'hallucinating', 64: 'trapped', 128: 'changed' };
const HOW = { 1: 'readied', 2: 'wielded', 4: 'other', 8: 'ammo', 16: 'launcher', 32: 'fetches', 64: 'waits' };      // see clay_shots() in winshim.c
const optionString = (o) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => (v === true ? k : v === false ? '!' + k : `${k}:${v}`)).join(',');
// A left click walks there, or does the obvious thing with what is next to or under the hero. A right click looks, or
// lists what can be done there: shim_nh_poskey sets which before each one, whatever kept options say.
const RC = (choices) => `OPTIONS=${optionString({ ...OURS, ...CHOICES, ...choices })}\n` + 'BIND=mouse1:mouseaction\nBIND=mouse2:clicklook\n';
// How the player's own hilite_status rules want something shown. 8 is no colour; the bits are NetHack's HL_ ones.
const look = (c, bits) => { const l = {}; if (c !== 8 && c < 16) l.color = c; ['bold', 'dim', 'italic', 'underline', 'blink', 'inverse'].forEach((k, i) => { if (bits & (2 << i)) l[k] = true; }); return Object.keys(l).length ? l : null; };
const own = (g) => (g.tint != null ? { tint: g.tint } : null);
const ATTR = { 1: 2, 2: 4, 3: 8, 4: 16, 5: 32, 7: 64 };      // the same styles, as menus number them
const WINDOW = { message: 1, status: 2, map: 3, menu: 4, text: 5 };
const MENU_ITEM_SIZE = 16;       // struct mi: 8 bytes of identifier, a count, flags
const EXTCMD_SIZE = 24;          // struct ext_func_tab
const COMMAND_INPUT = 1;         // enum of program_state.input_state: commandInp
const ESC = 27;
const FLOOR = /^(Level -?\d+|Plane of \w+|Astral Plane|unknown plane #-?\d+):/;      // how a line of #overview that stands for a level begins
const LAST_QUESTION = /^Do you want (your possessions identified|to see (what you had|your|the dungeon)|an account of|a list of)/;      // what NetHack offers to show when a game is over
const LEVEL = /^\/\d+\D.*\.\d+$/;      // a level of a game in progress: /0Clay.0
// The hero and everything but the levels is in the one that ends in .0. With no more than a number in it (4 bytes) there is no game to go back to.
const hollow = (files) => Object.entries(files).some(([f, b]) => LEVEL.test(f) && f.endsWith('.0') && b.length <= 4);

// What NetHack throws its dice with for a place in a game: `n` is the how many-eth time it asks. Links hold a game's number and not
// its levels (game/run2.js), so this may never change.
const START = 0;
export function seedOf(number, place, n) { let h = Math.imul(number ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(place + 77, 0xc2b2ae35) ^ Math.imul(n + 13, 0x27d4eb2f); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return (h ^ (h >>> 15)) | 0; }
// The facts a level is made of, as clay_arrive() and clay_be() in winshim.c number them. The last three are lists.
const FACTS = ['xl', 'record', 'abuse', 'luck', 'align', 'world', 'fort', 'deepest', 'born', 'artifacts', 'gone', 'left'], RULES = 12;

export class Host {
  constructor(createModule, post) {
    this.create = createModule; this.post = post;
    this.events = []; this.windows = new Map(); this.nextWindow = 1; this.asks = 0; this.pending = null;
    this.creatures = new Map(); this.under = new Map(); this.told = new Map(); this.place = null; this.saving = false; this.over = false;
    this.lastWords = []; this.said = []; this.pages = []; this.looks = [];
  }

  receive(msg) {
    if (msg.type === 'start') return this.start(msg);
    if (msg.type === 'ghosts') { globalThis.clayGhosts = !!msg.on; return; }
    const p = this.pending;
    if (msg.type === 'rebuild') { if (p?.ask.kind === 'command') this.rebuild(msg); return; }
    if (msg.type === 'checkpoint') { if (p?.ask.kind === 'command') this.checkpoint(); return; }
    if (msg.type === 'keep') { if (p?.ask.kind === 'command') this.post({ type: 'kept', keep: this.keepsakes() }); return; }
    if (msg.type === 'save') {
      if (p?.ask.kind !== 'command') return;
      this.saving = true; this.pending = null; p.resolve({ key: 'S' });
    } else if (msg.type === 'answer' && p && msg.n === p.ask.n) { this.pending = null; p.resolve(msg); }
  }

  // Settings kept from an earlier game win over the ones a new player starts with.
  // number: this game's own. The dungeon comes out of it, and nothing else does. seed: for tests, which want everything else to be the same again too.
  // pages: levels of our own, in place of NetHack's (pages.js).
  // ghosts: whoever dies is a ghost early in the next dungeon (clay_leave_ghost in bones.c). NetHack asks each time it matters, so it can be switched at any moment.
  async start({ options = {}, choices = {}, files = {}, pages = null, seed, number = seed, said = [], ghosts = false } = {}) {
    this.said = [...said]; globalThis.clayGhosts = !!ghosts;
    this.recover = !Object.keys(files).some((f) => f.startsWith('/save/')) && Object.keys(files).some((f) => LEVEL.test(f));
    const chance = Number.isInteger(seed) ? () => (seed = (Math.imul(seed, 1103515245) + 12345) | 0) : () => globalThis.crypto.getRandomValues(new Int32Array(1))[0], fresh = !Object.keys(files).some((f) => f.startsWith('/save/') || LEVEL.test(f));
    this.resuming = !fresh; this.empty = hollow(files);
    // It asks twice each time: once for the dice, and once for what is only shown. A game that is taken up again starts with other dice than it began with.
    this.making = { place: START, n: fresh ? 0 : 2 }; globalThis.claySeed = () => { const m = this.making; return Number.isInteger(number) && m.n < 2 ? seedOf(number, m.place, m.n++) : chance(); };
    this.begun = fresh && { number, ...Object.fromEntries(['role', 'race', 'gender', 'align'].map((k) => [k, options[k] ?? DEFAULTS[k]])), ...(options.playmode === 'debug' && { debug: true }) };
    const M = this.M = {
      print: () => {}, printErr: (s) => { this.log = s; },
      preRun: [() => {
        M.ENV.HOME = '/'; M.ENV.NETHACKOPTIONS = optionString({ ...DEFAULTS, ...options });
      }],
      onRuntimeInitialized: () => {
        // NetHack's own files are unpacked by now, and the game has not started.
        M.FS.writeFile('/.nethackrc', RC(choices)); if (pages) M.FS.writeFile('/nhdat', withPages(M.FS.readFile('/nhdat'), pages));
        this.wizard = options.playmode === 'debug'; if (this.wizard) M.FS.writeFile('/sysconf', M.FS.readFile('/sysconf', { encoding: 'utf8' }).replace(/^WIZARDS=.*$/m, 'WIZARDS=*'));
        try { M.FS.mkdir('/save'); } catch { /* it is there already */ }
        for (const [path, bytes] of Object.entries(files)) M.FS.writeFile(path, bytes);
        const rc = M.FS.readFile('/.nethackrc', { encoding: 'utf8' }); const none = Object.entries({ perm_invent: false, ...(WRITTEN.test(rc) ? {} : OURS) }).filter(([k]) => !new RegExp(k.replace('_', '_?'), 'i').test(rc)); if (none.length) M.FS.writeFile('/.nethackrc', `OPTIONS=${optionString(Object.fromEntries(none))}\n${rc}`);      // options kept before these were among them
        M.ccall('shim_graphics_set_callback', null, ['string'], ['clayCallback'], { async: true });
      },
    };
    globalThis.clayCallback = (name, ...args) => {
      if (this.over) return new Promise(() => {});
      const f = this[name];
      return f ? f.apply(this, args) : undefined;
    };
    globalThis.clayEvent = (kind, a, b, c) => {
      if (kind === 'c') this.cellId = c;
      else if (kind === 'a') this.emit('attack', { attacker: a, target: b, hit: !!c });
      else if (kind === 'd') this.emit('death', { id: a });
      else if (kind === 'g') this.gearIs(a, b, c);
      else if (kind === 'u') { const sym = c < 0 ? null : glyphs.symbolName(c & 255); if (sym || this.trodden) this.emit('underfoot', { x: a, y: b, terrain: sym && { sym, color: c >> 8 } }); this.trodden = !!sym && TRAP.test(sym); }
      else if (kind === 'o') this.under.set(((b >> 12) & 31) * COLS + ((b >> 5) & 127), a < 0 ? null : this.lying(a, b, c));
      else if (kind === 'p') { const t = this.lying(a, b, c); if (t) delete t.pile; this.emit('pickup', { x: (b >> 5) & 127, y: (b >> 12) & 31, thing: t }); }
      else if (kind === 'w') this.emit('throw', { id: a, shot: !!b });
      else if (kind === 'm') { const t = a < 0 ? null : this.lying(a, b & 0x1ffff, c); if (t) delete t.pile; this.emit('missile', { x: (b >> 5) & 127, y: (b >> 12) & 31, thing: t, broke: !!(b >> 17 & 1), thrown: !!(b >> 18 & 1) }); }
      else if (kind === 'M') { const m = this.events.findLast((e) => e.t === 'missile'); if (m) m.target = a; }
      else if (kind === 's') this.emit('sound', { name: glyphs.soundName(a), volume: b });
      else if (kind === 'n') this.emit('tune', { instrument: a, notes: '', volume: b });
      else if (kind === 'N') { const t = this.events.findLast((e) => e.t === 'tune'); if (t) t.notes += String.fromCharCode(a); }
      else if (kind === 'i') { if (!a) this.packIs(null); else if (b) this.emit('packfocus'); }
      else if (kind === 'l') { if (this.resuming) { this.lose(); return; } this.making = { place: a, n: 0 }; this.emit('built', { level: a, artifacts: [], gone: [], left: [] }); this.facts = this.events.at(-1); }
      else if (kind === 'f') this.factIs(FACTS[a], b);
      else if (kind === 'q' || kind === 't' || kind === 'T' || kind === 'C') this.look(kind, a & 127, a >> 7, b, c);
      else if (kind === 'v') this.emit('achievement', { id: a, moment: b, again: !!c });
    };
    globalThis.clayShot = (key, type, color, how, count, text) => { this.shots.push({ key, text, count, ...Object.fromEntries(Object.entries(HOW).map(([bit, name]) => [name, !!(how & bit)])), thing: { kind: 'object', name: glyphs.objectName(type), cls: glyphs.objectClass(type), color: color & 15, ...own({ tint: customColor(color >> 4) }) } }); };
    globalThis.clayError = (e, where) => this.crash(e, where);
    try { await this.create(M); } catch (e) { this.crash(e, 'start'); }
  }

  // ---- levels that are built again: see clay_arrive() in winshim.c ----
  factIs(name, v) { if (name === 'born') { if (this.begun) this.emit('begun', { ...this.begun, born: v }); this.begun = null; } else if (Array.isArray(this.facts[name])) this.facts[name].push(v); else this.facts[name] = v; }
  look(kind, x, y, v, sym) {
    const l = this.seen, i = y * COLS + x;
    if (kind === 'q') { const o = (this.looks[sym] ||= ((s) => ({ kind: KINDS.indexOf(kindOf(s)), wall: /wall$|corn$/.test(s) }))(glyphs.symbolName(sym))); l.squares[i] = o.kind; if (o.wall) l.style = glyphs.wallStyle(v) || l.style; }
    else if (kind === 'T') l.items[i] = Math.max(0, ITEMS.indexOf(itemOf(this.item({ glyph: v })))); else if (kind === 't') l.traps.push({ x, y, kind: KINDS.indexOf(kindOf(glyphs.symbolName(v))) }); else l.who.push({ x, y, name: glyphs.monster(v).name });
  }
  // Makes these levels, each from the facts that were told when it was first made (a 'built' event), and tells what is on them. The
  // game cannot go on after that.
  rebuild({ levels, born, rules }) {
    const { M } = this, be = (what, v) => M._clay_be(what, v), out = []; globalThis.clayCurious = (name) => { this.seen = { name: name.trim(), style: 'main', squares: new Uint8Array(COLS * ROWS), items: new Uint8Array(COLS * ROWS), traps: [], who: [] }; };
    try { for (const f of levels) { be(-1, 0); be(RULES, rules); FACTS.forEach((k, i) => { const v = k === 'born' ? born : f[k]; for (const one of Array.isArray(v) ? v : [v]) be(i, one); }); M._clay_build(f.level); out.push({ level: f.level, ...this.seen }); } } catch (e) { this.crash(e, 'rebuild'); return; } finally { globalThis.clayCurious = undefined; }
    this.post({ type: 'rebuilt', levels: out });
  }

  crash(e, where) {
    if (this.over || e?.name === 'ExitStatus') return;
    this.over = true;
    this.post({ type: 'crash', error: `${where}: ${e?.message || e?.stack || (e?.errno ? `file error ${e.errno}` : e)}${this.log ? ` (${this.log})` : ''}` });
  }

  // A game that was to go on did not: NetHack gave up on its files, or was about to begin another in its place. Nobody died, and the files are still good to keep.
  lose() { if (this.over) return; this.over = true; this.post({ type: 'crash', lost: this.empty ? 'empty' : 'unread', error: this.lastWords.join(' ').trim() || this.log || 'NetHack gave no reason.' }); }

  // What the hero wears arrives a slot at a time. Say so only when something changed.
  gearIs(slot, v, color) {
    if (slot === 23) { const now = `${v},${color}`; if (now !== this.hereWas) { this.hereWas = now; this.emit('here', { level: v, hidden: !!color }); } return; }
    const g = (this.gear ||= { worn: {}, flags: [] });
    if (slot < GEAR.length) { if (v >= 0) g.worn[GEAR[slot]] = { kind: 'object', name: glyphs.objectName(v), cls: glyphs.objectClass(v), color: color & 15, ...own({ tint: customColor(color >> 4) }) }; else delete g.worn[GEAR[slot]]; }
    else if (slot === 20) g.shape = glyphs.monster(v); else if (slot === 21) g.steed = v >= 0 ? glyphs.monster(v) : null;
    else { g.flags = Object.entries(FLAGS).filter(([bit]) => v & bit).map(([, f]) => f); const now = JSON.stringify(g); if (now !== this.gearWas) { this.gearWas = now; this.emit('gear', JSON.parse(now)); } }
  }
  // What could be fired or thrown, for the belt. Say so only when something changed.
  shotsAre() { this.shots = []; this.M._clay_shots?.(); const now = JSON.stringify(this.shots); if (now === (this.shotsWas ?? '[]')) return; this.shotsWas = now; this.emit('shots', { items: this.shots }); }
  // NetHack's perm_invent option: a list of the hero's things that stays open. null when it is off.
  packIs(items) { const now = JSON.stringify(items); if (now === (this.packWas ?? 'null')) return; this.packWas = now; this.emit('pack', { items }); }
  // Files worth keeping whatever becomes of this game: high scores, bones, ghosts (clay_leave_ghost in bones.c) and options.
  keepsakes() {
    const FS = this.M.FS, files = {};
    for (const f of FS.readdir('/')) if (/^(record|logfile|\.nethackrc|bon.+|ghost\d.+)$/.test(f)) try { let b = FS.readFile(`/${f}`); if (f === '.nethackrc') b = new TextEncoder().encode(new TextDecoder().decode(b).replace(ONCE, '')); if (b.length) files[`/${f}`] = b; } catch { /* not a file */ }
    return files;
  }
  // The game so far, in case the tab is closed. NetHack puts it together again itself, as after a crash.
  checkpoint() {
    try {
      if (!this.M._clay_checkpoint()) return;
      const FS = this.M.FS, files = {}; for (const f of FS.readdir('/')) if (LEVEL.test(`/${f}`)) files[`/${f}`] = FS.readFile(`/${f}`);
      if (hollow(files)) { this.log = 'checkpoint: nothing in it'; return; }      // the last one is better than that
      this.post({ type: 'checkpoint', files, keep: this.keepsakes() });
    } catch (e) { this.log = `checkpoint: ${e?.message || e}`; }
  }

  emit(t, data) { this.events.push({ t, ...data }); }
  takeEvents() { const e = this.events; this.events = []; return e; }

  // What the hero wears, which level this is, and what lies under everyone.
  tell() { this.under.clear(); this.M._clay_gear?.(); this.feetAre(); }
  // Stop and wait for the player. Everything that happened since the last ask goes along. The story a new game opens with is told while the hero
  // can be seen already, before NetHack wants a command: they are dressed by then.
  ask(kind, data = {}) {
    if (this.met && !this.hereWas && !this.ended) this.tell(); if (kind === 'command') this.resuming = false;
    const ask = { n: ++this.asks, kind, ...data };
    return new Promise((resolve) => { this.pending = { ask, resolve }; this.post({ type: 'turn', events: this.takeEvents(), ask }); });
  }

  // Once a game is over nobody is asked anything more. All that NetHack has to show goes along with 'over', for the trophy room.
  get ended() { return !!globalThis.nethackGlobal?.globals?.program_state?.gameover; }
  page(lines) { this.pages.push({ lines, ...(/^(Vanquished creatures|(Genocided|Extinct)( or extinct)? species):/.test(lines[0]) && { who: lines.map(glyphs.creatureIn) }) }); }

  // ---- windows ----
  shim_init_nhwindows() {}
  shim_player_selection_or_tty() { return false; }
  shim_askname() {}
  shim_create_nhwindow(type) { const id = this.nextWindow++; this.windows.set(id, { type, lines: [], items: [] }); return id; }
  shim_destroy_nhwindow(id) { this.windows.delete(id); }
  shim_clear_nhwindow(id) {
    const w = this.windows.get(id); if (!w) return;
    w.lines = []; if (w.type === WINDOW.map) { const n = this.M?._clay_level?.() || 0; this.told.clear(); this.emit('clear', n ? { level: n & 255, style: glyphs.PLACES[n >> 8] } : {}); }
  }
  shim_putstr(id, attr, text) {
    const w = this.windows.get(id);
    if (!w || w.type === WINDOW.message) this.message(text); else if (w.type !== WINDOW.status) w.lines.push(text);
  }
  shim_raw_print(text) { this.message(text); }
  shim_raw_print_bold(text) { this.message(text); }
  shim_putmsghistory(text) { if (text) this.said.push(text); }
  shim_getmsghistory() { return ''; }
  shim_get_color_string() { return ''; }
  message(text) { if (text?.trim()) { this.said.push(text); if (this.said.length > 200) this.said.shift(); this.emit('message', { text }); this.lastWords = [...this.lastWords.slice(-7), text]; } }
  shim_display_file(name, complain) {
    const FS = this.M.FS; let text;
    try { text = new TextDecoder('latin1').decode(FS.readFile('/' + name)); } catch { text = pageIn(FS.readFile('/nhdat'), name); }
    if (!text) { if (complain) this.message(`There is no page called ${name}.`); return; }
    return this.ask('text', { lines: text.replace(/\t/g, '        ').split('\n') }).then(() => {});
  }

  shim_display_nhwindow(id, blocking) {
    const w = this.windows.get(id); if (!w) return;
    if ((w.type === WINDOW.menu || w.type === WINDOW.text) && w.lines.length) {
      const lines = w.lines; w.lines = []; this.lastText = lines; if (this.ended) { this.page(lines); return; }
      return this.ask('text', { lines, ...(w.type === WINDOW.text && { prose: true }) }).then(() => {});
    }
    if (w.type === WINDOW.map && blocking && !this.ended) return this.ask('pause').then(() => {});
  }

  async shim_exit_nhwindows(text) {
    if (text) this.message(text); if (this.resuming) { this.lose(); return; }
    // Let NetHack finish writing its files, then hand them over.
    setTimeout(() => {
      const files = {}, FS = this.M.FS;
      try { for (const f of FS.readdir('/save')) if (!f.startsWith('.')) files[`/save/${f}`] = FS.readFile(`/save/${f}`); } catch { /* none */ }
      const saved = Object.keys(files).length > 0;
      this.over = true;
      this.post({ type: 'over', how: saved ? 'saved' : 'ended', files, keep: this.keepsakes(), events: this.takeEvents(), text: this.lastText || [], pages: this.pages, lastWords: this.lastWords });
    }, 0);
  }

  // ---- the map ----
  // struct glyph_info: glyph, character, frame colour, flags, colour, symbol index, the player's own colour, two 16 bit
  // numbers for others, and where its Unicode character is
  glyphInfo(p) {
    const i32 = (n) => this.M.getValue(p + n * 4, 'i32');
    return { glyph: i32(0), code: i32(1), frame: i32(2), flags: i32(3), color: i32(4) & 15, sym: i32(5), tint: customColor(i32(6)), wide: i32(8) };
  }
  // The object, corpse or statue a glyph stands for, or null.
  item(g, d = glyphs.decode(g.glyph)) {
    if (d.kind === 'object') return { kind: 'object', name: glyphs.objectName(d.index), cls: glyphs.objectClass(d.index), color: g.color, ...own(g) };
    return d.kind === 'corpse' || d.kind === 'statue' ? { kind: d.kind, ...glyphs.monster(d.index), ...own(g) } : null;
  }
  // The same for something on the map, where it may be thrown about: `heft` is how hard it comes down.
  onMap(g, d = glyphs.decode(g.glyph)) { const t = this.item(g, d); return t?.kind === 'object' ? { ...t, heft: glyphs.objectHeft(d.index) } : t; }
  // What lies on a square under whoever stands there, or null.
  lying(glyph, color, tint) { const t = this.onMap({ glyph, color: color & 15, tint: customColor(tint) }); return t && { ...t, pile: !!(color & 16) }; }
  // Something may have been dropped, picked up or eaten without whoever stands there being drawn again. `under` holds what lies under
  // each of them now, and `told` what was last said of it.
  feetAre() { for (const [sq, thing] of this.under) { const now = JSON.stringify(thing); if (now === this.told.get(sq)) continue; this.told.set(sq, now); this.emit('atfeet', { x: sq % COLS, y: Math.floor(sq / COLS), thing }); } }
  shim_print_glyph(win, x, y, infoPtr, backPtr) {
    const id = this.cellId || 0; this.cellId = 0;
    const g = this.glyphInfo(infoPtr), d = glyphs.decode(g.glyph), pile = !!(g.flags & 128);
    const sq = y * COLS + x; let terrain = null, thing = null, who = null; this.told.delete(sq);
    if (d.kind === 'symbol') {
      const sym = glyphs.symbolName(g.sym);
      if (glyphs.isEffect(sym)) thing = { kind: 'effect', name: sym.slice(2), sym, color: g.color };
      else terrain = { sym, color: g.color, ...own(g), ...(/wall$|corn$/.test(sym) && { style: glyphs.wallStyle(g.glyph) }) };
    } else if (d.kind === 'monster' || d.kind === 'pet' || d.kind === 'detected' || d.kind === 'ridden') {
      who = { id: glyphs.monster(d.index).name === 'long worm tail' ? 0 : id, ...glyphs.monster(d.index), pet: d.kind === 'pet', hero: id === 1, detected: d.kind === 'detected', ...(id === 1 && d.kind === 'monster' && { female: glyphs.isFemale(g.glyph) }), ...own(g) };
      if (who.hero) this.met = true;
      if (d.kind === 'ridden' && this.gear?.shape) Object.assign(who, this.gear.shape, { steed: { ...glyphs.monster(d.index), ...own(g) }, tint: undefined });      // the glyph is the steed's
      thing = this.under.get(sq) || null; this.told.set(sq, JSON.stringify(thing));
    } else if (this.item(g, d)) thing = { ...this.onMap(g, d), pile };
    else if (d.kind === 'unseen') thing = { kind: 'unseen', name: 'something unseen', color: g.color };
    else if (d.kind === 'warning') thing = { kind: 'warning', name: `danger ${d.index}`, color: g.color };
    else if (d.kind === 'swallow') thing = { kind: 'effect', name: 'swallowed', sym: 'S_sw_mc', part: d.index & 7, by: glyphs.monster(d.index >> 3), color: g.color };
    else terrain = { sym: 'S_stone', color: 0, unknown: true };
    if (!terrain) {
      // What lies under it, when NetHack says.
      const b = this.glyphInfo(backPtr), k = glyphs.decode(b.glyph);
      if (k.kind === 'symbol') { const sym = glyphs.symbolName(b.sym); if (sym !== 'S_stone' && !glyphs.isEffect(sym)) terrain = { sym, color: b.color, ...own(b) }; }
    }
    // While the player aims, NetHack frames the squares that will do.
    const frame = backPtr ? this.glyphInfo(backPtr).frame ?? 8 : 8;
    const text = this.M && { ch: letter(g.code, this.M._clay_handling?.() ?? 0, g.wide ? this.M.getValue(g.wide, 'i32') : 0), color: g.color, ...own(g) };
    this.emit('cell', { x, y, terrain, thing, who, text, ...(frame !== 8 && { aim: true }) });
  }
  shim_curs(id, x, y) { if (this.windows.get(id)?.type === WINDOW.map) this.cursor = { x, y }; }
  shim_cliparound() {}
  shim_delay_output() { this.emit('beat'); }
  shim_number_pad(state) { this.emit('numberpad', { on: state > 0 }); }
  shim_nhbell() { this.emit('bell'); }

  // ---- status ----
  // NetHack switches fields on and off: hit dice take the place of a level while the hero is some other creature.
  shim_status_enablefield(field, name, format, on) { const key = STATUS[globalThis.nethackGlobal.constants.STATUS_FIELD[field]]; if (key && !on) this.emit('status', { field: key, value: '', percent: 0, look: null }); }
  shim_status_update(field, ptr, change, percent, color, masks) {
    const name = globalThis.nethackGlobal.constants.STATUS_FIELD[field];
    if (name === 'BL_CONDITION') {
      const mask = this.M.getValue(ptr, 'i32'), C = globalThis.nethackGlobal.constants.CONDITION || globalThis.nethackGlobal.constants.BL_MASK || {};
      const list = Object.entries(C).filter(([k, v]) => typeof v === 'number' && v && (mask & v) === v && /^BL_MASK_/.test(k)).map(([k]) => k.slice(8).toLowerCase());
      // A list of masks: which conditions have each colour, then which have each attribute.
      const has = (i, k) => masks && this.M.getValue(masks + 4 * i, 'i32') & C[`BL_MASK_${k.toUpperCase()}`], looks = {};
      for (const k of list) { let c = 8, bits = 0; for (let i = 0; i < 16; i++) if (i !== 8 && has(i, k)) c = i; for (let i = 0; i < 6; i++) if (has(18 + i, k)) bits |= 2 << i; const l = look(c, bits); if (l) looks[k] = l; }
      this.emit('conditions', { list, looks }); return;
    }
    const key = STATUS[name]; if (!key || !ptr) return;
    // Gold can start with an encoded picture of a coin: \GXXXXNNNN
    const value = this.M.UTF8ToString(ptr).replace(/\\G[0-9A-F]{8}/i, '').replace(/^[$:]+/, '').trim();
    this.emit('status', { field: key, value, percent, look: look(color & 255, color >> 8) });
    if (key === 'place' && value !== this.place) { this.place = value; this.emit('level', { name: value }); }
  }

  // ---- menus ----
  shim_start_menu(id, behaviour) { const w = this.windows.get(id); if (w) { w.stays = !!(behaviour & 1); w.items = []; w.title = ''; } }
  shim_add_menu(id, glyphInfo, identifier, ch, group, attr, color, text, flags) {
    const w = this.windows.get(id); if (!w) return;
    w.items.push({ identifier, key: ch ? String.fromCharCode(ch) : '', group: group ? String.fromCharCode(group) : '', text, heading: !identifier && (!!attr || (color & 255) !== 8), look: look(color & 255, identifier ? ATTR[attr] || 0 : 0), selected: !!(flags & 1), alone: !!(flags & 2), thing: identifier && glyphInfo ? this.item(this.glyphInfo(glyphInfo)) : null });
  }
  shim_end_menu(id, prompt) { const w = this.windows.get(id); if (w) w.title = prompt || ''; }
  shim_select_menu(id, how, listPtr) {
    const w = this.windows.get(id); if (!w) return 0;
    if (w.stays) { this.packIs(w.items.map((i) => ({ key: i.identifier ? i.key : '', text: i.text, heading: i.heading, thing: i.thing, look: i.look }))); return 0; }
    return this.choose(w, how, listPtr);
  }
  async choose(w, how, listPtr) {
    if (this.ended) { this.pages.push({ items: w.items.map(({ key, text, heading, thing, identifier }) => ({ key, text, heading, thing, ...(identifier && FLOOR.test(text.trim()) && { pick: true, level: identifier - 1 }) })) }); return how === 0 ? 0 : -1; }
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', used = new Set(w.items.map((i) => i.key));
    let next = 0;
    const items = w.items.map((it, index) => {
      let key = it.key;
      if (it.identifier && !key) { while (used.has(letters[next])) next++; key = letters[next++] || ''; }
      return { index, key: it.identifier ? key : '', pick: !!it.identifier, alone: it.alone, group: it.group, text: it.text, heading: it.heading, selected: it.selected, thing: it.thing, look: it.look, ...(it.identifier && !it.key && { given: true }) };
    });
    // Only menus of the hero's own things use an item's letter as its identifier; piles and boxes use its address.
    const bag = w.items.some((i) => i.thing) && w.items.every((i) => !i.identifier || i.identifier === i.key.charCodeAt(0));
    // #overview, asked for as a menu, lists every level the hero has been to. Its identifiers are places in the ledger, plus one.
    const real = w.items.filter((i) => i.identifier), tower = how === 1 && real.length > 0 && real.every((i) => FLOOR.test(i.text));
    if (tower) items.forEach((it, i) => { if (it.pick) it.level = w.items[i].identifier - 1; });
    const a = await this.ask('menu', { title: w.title, how: ['none', 'one', 'any'][how], bag, ...(tower && { tower }), items });
    if (!a.picks) return how === 0 ? 0 : -1;
    const picks = a.picks.filter((p) => w.items[p.index]?.identifier);
    if (how === 0 || !picks.length) return 0;
    const M = this.M, base = M._malloc(picks.length * MENU_ITEM_SIZE);     // NetHack frees it
    picks.forEach((p, i) => {
      const at = base + i * MENU_ITEM_SIZE;
      M.setValue(at, w.items[p.index].identifier, 'i32'); M.setValue(at + 4, 0, 'i32');
      M.setValue(at + 8, p.count ?? -1, 'i32'); M.setValue(at + 12, 0, 'i32');
    });
    M.setValue(listPtr, base, '*');
    return picks.length;
  }
  // A list of just one thing. It is still worth showing, and picking it answers the question that led here.
  async shim_message_menu(letter, how, text) {
    const key = typeof letter === 'string' ? letter : String.fromCharCode(letter);
    if (this.ended) { this.pages.push({ items: [{ key, text: text.replace(/^. - /, ''), heading: false, thing: null }] }); return 0; }
    if (how === 0) { this.message(text); return 0; }
    const a = await this.ask('menu', { title: '', how: 'one', bag: false, items: [{ index: 0, key, pick: true, alone: false, group: '', text: text.replace(/^. - /, ''), heading: false, selected: false, thing: null }] });
    return a.picks?.length ? key.charCodeAt(0) : 0;
  }
  async shim_doprev_message() { await this.ask('text', { title: 'What was said', lines: this.said.slice(-40) }); return 0; }

  // ---- questions ----
  keyCode(a) { const c = typeof a.key === 'string' ? a.key.charCodeAt(0) : a.key; return Number.isInteger(c) && c >= 0 && c < 128 ? c : ESC; }
  async shim_nhgetch() { return this.keyCode(await this.ask('key')); }
  async shim_nh_poskey(xPtr, yPtr, modPtr) {
    // One call serves commands and aiming the cursor. NetHack's own input state says which this is.
    const command = globalThis.nethackGlobal.globals.program_state.input_state === COMMAND_INPUT;
    if (command) { this.tell(); this.shotsAre(); }
    if (this.cursor) this.emit('cursor', { ...this.cursor, hero: command });      // while a command is wanted, that is where the hero is
    const a = await this.ask(command ? 'command' : 'position');
    if (Number.isInteger(a.x) && Number.isInteger(a.y)) {
      this.M.setValue(xPtr, a.x, 'i16'); this.M.setValue(yPtr, a.y, 'i16'); const right = a.look || a.menu; if (right) this.M._clay_right_click(a.menu ? 1 : 0); this.M.setValue(modPtr, right ? 2 : 1, 'i32');
      return 0;
    }
    return this.keyCode(a);
  }
  async shim_yn_function(query, choices, initial) {
    if (this.saving || (this.ended && LAST_QUESTION.test(query))) return 'y'.charCodeAt(0);
    if (this.recover && /^Old game in progress/.test(query)) { this.recover = false; return 'r'.charCodeAt(0); }
    const visible = choices ? choices.split('\x1b')[0] : '';
    const a = await this.ask('key', { query, choices: visible, initial: initial ? String.fromCharCode(initial) : '' });
    this.M._clay_count?.(a.key === '#' && a.count > 0 ? Math.min(a.count, 1e6) : 0);
    // Only what was offered may go back, or NetHack reports a program in disorder. As in its own terminal version, Escape
    // means q, else n, else the usual answer, and so does anything else that is not a choice.
    const code = this.keyCode(a), k = String.fromCharCode(code); if (!choices || choices.includes(k)) return code;
    if (choices.includes(k.toLowerCase())) return k.toLowerCase().charCodeAt(0);
    return !/[\r\n ]/.test(k) && choices.includes('q') ? 113 : !/[\r\n ]/.test(k) && choices.includes('n') ? 110 : initial || 0;
  }
  async shim_getlin(query, bufPtr) {
    const a = await this.ask('line', { query });
    this.M.stringToUTF8(typeof a.text === 'string' ? a.text.replace(/[^\x20-\x7e]/g, '') : '\x1b', bufPtr, 255);
  }
  extended() {
    if (this.commands) return this.commands;
    const M = this.M, base = globalThis.nethackGlobal.pointers.extcmdlist, list = [];
    for (let i = 0; i < 400; i++) {
      const name = M.getValue(base + i * EXTCMD_SIZE + 4, '*'); if (!name) break;
      const flags = M.getValue(base + i * EXTCMD_SIZE + 16, 'i32'), hidden = flags & 0x50 || (flags & 4 && !this.wizard);      // broken, internal, or for debug mode
      if (!hidden) list.push({ index: i, name: M.UTF8ToString(name), about: M.UTF8ToString(M.getValue(base + i * EXTCMD_SIZE + 8, '*')) });
    }
    return (this.commands = list);
  }
  async shim_get_ext_cmd() {
    const list = this.extended(), a = await this.ask('extended', { commands: list });
    return list.find((c) => c.name === a.name)?.index ?? -1;
  }
}
