// NetHack's own debug mode, for trying things in the real page: await import('/test/browser-debug.js').
import { key, until } from './browser-play.js';
const g = () => window.clayhack, ready = () => until(() => g().session?.ask, 20000);
export async function start(options = {}) { g().settings.set('controls', 'classic'); g().settings.set('view', 'third'); g().begin({ name: 'Wiz', role: 'Wizard', race: 'human', gender: 'female', align: 'neutral', playmode: 'debug', legacy: false, ...options }); await ready(); }
// Press keys; answer(ask) may answer questions that come up.
export async function keys(...ks) { for (const k of ks) { await ready(); key(k); await new Promise((r) => setTimeout(r, 30)); await ready(); } }
async function line(k, text) { await ready(); g().session.answer({ key: k }); await until(() => g().session?.ask?.kind === 'line'); g().session.answer({ text }); g().dialogs.close(); await new Promise((r) => setTimeout(r, 60)); await ready(); }
export const wish = (what) => line('\x17', what);
export const make = (what) => line('\x07', what);
export const messages = (n = 6) => g().state.messages.slice(-n);
