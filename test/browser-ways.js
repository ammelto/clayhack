// The arrows that show the ways while NetHack asks for one (view/ways.js), for trying them in the real page: const w = await import('/test/browser-ways.js'); await w.start(['newt', 'hill orc']); await w.ask();
import * as d from './browser-debug.js';
const g = () => window.clayhack; export const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export async function calm() { for (let i = 0; i < 40; i++) { const ask = g().session?.ask; if (ask?.kind === 'command') return; if (ask) { g().session.answer({ key: '\x1b', text: null, picks: null, name: null }); g().dialogs.close(); } await nap(60); } }
// around: who stands about, asleep.
export async function start(around = [], options = {}, scheme = 'clayhack') { await d.start({ role: 'Ranger', race: 'elf', gender: 'female', align: 'chaotic', pettype: 'none', ...options }); await nap(1500); await calm(); for (const m of around) await d.make(`sleeping ${m}`); g().settings.set('controls', scheme); await nap(1200); }
// Something that wants a way: f fires.
export async function ask(k = 'f') { await calm(); g().session.answer({ key: k }); for (let i = 0; i < 60 && g().session.ask?.kind !== 'key'; i++) await nap(30); await nap(900); return g().session.ask?.query; }
// Where an arrow is in the window, by its way on the map (0 is up, and then clockwise).
export function spot(way) { const { actors, stage } = g(), a = actors.ways.arrows[way], p = a.all.getWorldPosition(a.all.position.clone()).project(stage.camera), b = stage.renderer.domElement.getBoundingClientRect(); return [Math.round(b.left + ((p.x + 1) / 2) * b.width), Math.round(b.top + ((1 - p.y) / 2) * b.height)]; }
