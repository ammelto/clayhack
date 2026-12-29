// Goes to a level in debug mode, shows all of it and stands still, for looking at the art:
//   const l = await import('/test/browser-looks.js'); await l.go('5')
import * as d from './browser-debug.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export async function go(level, { zoom = 1, at } = {}) {
  const c = window.clayhack; if (!c.session?.ask) await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral' });
  const settle = async () => { for (let i = 0; i < 80 && !c.session.ask; i++) await nap(40); return c.session.ask; };
  await settle(); c.session.answer({ key: '\x16' }); await nap(60); await settle(); if (c.session.ask.kind === 'line') c.session.answer({ text: level }); await nap(120); await settle();
  for (let i = 0; i < 6 && c.session.ask.kind !== 'command'; i++) { c.session.answer({ key: '\x1b' }); c.dialogs.close(); await nap(100); await settle(); }
  c.session.answer({ key: '\x06' }); await nap(100); await settle(); c.dialogs.close(); if (at) c.stage.look(...at, true); c.stage.zoom = zoom; c.stage.dirty = true; await nap(3500);
  return { place: c.state.place, theme: c.terrain.theme.kind, edge: c.terrain.theme.edge, motif: c.terrain.theme.motif, ms: +c.stage.stats.ms.toFixed(1), draws: c.stage.renderer.info.render.calls, tris: c.stage.renderer.info.render.triangles, fires: c.stage.fires.size };
}
