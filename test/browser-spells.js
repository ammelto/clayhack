// The spell book in the real page: const s = await import('/test/browser-spells.js'); await s.start(); await s.learn('fireball', 'sleep'). s.fake(41) fills
// the book with that many spells, only to see what it looks like. Debug games are never saved.
import * as d from './browser-debug.js';
import { until } from './browser-play.js';
import tables from '../src/data/tables.json';
const g = () => window.clayhack, ready = () => until(() => g().session?.ask);
export async function start(options = {}) { await d.start({ role: 'Wizard', ...options }); await d.keys('Z'); return state(); }
export const state = () => ({ open: g().spells.open, ask: g().session?.ask?.kind, title: g().session?.ask?.title || g().session?.ask?.query, spells: g().spells.list.map((s) => `${s.key} ${s.name} ${s.fail}% ${s.kept}`), power: g().state.status.power, turn: g().state.status.time, said: d.messages(3) });
// Read a book of each. Whatever NetHack asks on the way is answered with a yes.
export async function learn(...names) {
  for (const name of names) {
    if (g().dialogs.open?.book) g().press('\x1b'); await ready(); await d.wish(`blessed spellbook of ${name}`); await ready(); const letter = /^(\w) - /.exec(d.messages(1)[0])[1]; g().session.answer({ key: 'r' }); await ready(); g().session.answer({ key: letter });
    for (let i = 0; i < 30; i++) { await ready(); const a = g().session.ask; if (a.kind === 'command') break; g().dialogs.close(); g().session.answer(a.kind === 'key' ? { key: 'y' } : a.kind === 'menu' ? { picks: null } : {}); }
  } return state();
}
const SCHOOL = 'matter attack attack attack enchantment attack divination divination healing matter attack enchantment healing attack enchantment matter clerical divination enchantment divination healing enchantment escape divination escape healing healing escape divination clerical divination divination clerical matter escape clerical matter clerical escape healing attack'.split(' ');
export function fake(n = 41, from = 0) {
  const names = tables.objects.filter(([name, c]) => c === 10 && name && !/blank|novel|Dead|generic/.test(name)).map(([name]) => name); g().spells.list = names.slice(from, from + n).map((name, i) => ({ name, level: (i % 7) + 1, school: SCHOOL[from + i], fail: i * 2, kept: '100%', cost: 0, key: String.fromCharCode(i < 26 ? 97 + i : 39 + i), index: i })); g().book.draw(true);
}
