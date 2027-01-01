// How the title comes up, for trying it in the real page and on the built one: const t = await import('/test/browser-title.js'); await t.watch(1280, 800); await t.watch(382, 580);
// It opens the game in a frame of that size and looks at it all the time. early: what of the page could be seen before the title was there, which has to be nothing. after: what came or went round the rack in the seconds after that, and which of it is in the
// picture (seen), which has to be nothing either (the shadows of the class are not counted). shown: when the title was there, in milliseconds. stall: the longest time the clay was at the same step (it goes on being worked meanwhile). way: what it is asked for, as `?a`. act(window): something to do once it is there, and what comes of it.
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const bare = (w) => { const all = []; for (const e of w.document.querySelectorAll('body *:not(#kneading, #kneading *)')) if (!e.closest('head, script, style') && e.getClientRects().length && w.getComputedStyle(e).visibility !== 'hidden') all.push(e.id || e.tagName); return all; };
// Everything on the rack and round it, by what it is, and where in the window its middle is. What throws the shadows of the class has no picture itself, and the same dark stuff on all of it.
const rack = (w) => {
  const { titleSet: t, stage } = w.clayhack, all = new Map(), people = new Set(); for (const s of Object.values(t.shadows)) for (const o of [s].flat()) if (o?.g?.isObject3D) people.add(o.g); else if (o?.isObject3D && o !== t.root) people.add(o);
  t.root.traverse((o) => { if (!o.isMesh) return; for (let p = o; p && p !== t.root; p = p.parent) if (people.has(p) || !p.visible) return; const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); const p = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld).project(stage.camera); all.set(o.uuid, { seen: o.material.colorWrite !== false && Math.abs(p.x) < 1 && Math.abs(p.y) < 1, at: [p.x, p.y].map((v) => +v.toFixed(2)).join(), is: o.material.type + (o.parent?.name || '') }); }); return all;
};
export async function watch(wide, high, { url = '/', wait = 4000, act = null } = {}) {
  const f = document.createElement('iframe'); Object.assign(f.style, { position: 'fixed', left: 0, top: 0, width: `${wide}px`, height: `${high}px`, border: 0, zIndex: 999 }); f.src = url; const t0 = performance.now(); document.body.append(f); const early = new Set(), out = { size: [wide, high], lump: null, shown: null, early: [], stall: 0, after: null, errors: [] };
  let row = '', still = performance.now(); while (performance.now() - t0 < 30000) {
    const w = f.contentWindow, d = w?.document, k = d?.getElementById('kneading'); if (!k || w.location.href === 'about:blank') { await nap(4); continue; } if (!out.hears) { out.hears = true; w.addEventListener('error', (e) => out.errors.push(String(e.message))); w.addEventListener('unhandledrejection', (e) => out.errors.push(String(e.reason))); }
    const now = performance.now(), on = d.body.dataset.kneading; out.lump ??= Math.round(now - t0); const is = d.getElementById('turns')?.dataset.row; if (is !== row) { if (row) out.stall = Math.max(out.stall, Math.round(now - still)); row = is; still = now; }
    if (on === 'on') { for (const e of bare(w)) early.add(e); if (!k.getClientRects().length) early.add('no lump'); } if (on === undefined && d.readyState !== 'loading') { out.shown = Math.round(now - t0); break; } await nap(8);
  }
  delete out.hears; out.early = [...early]; const w = f.contentWindow, was = rack(w); await nap(wait); const is = rack(w); out.after = { had: was.size, came: [...is].filter(([k]) => !was.has(k)).length, seen: [...is].filter(([k, o]) => !was.has(k) && o.seen).map(([, o]) => `${o.at} ${o.is}`), went: [...was.keys()].filter((k) => !is.has(k)).length };
  out.focus = w.document.activeElement?.id; if (act) out.act = await act(w, f); f.remove(); return out;
}
