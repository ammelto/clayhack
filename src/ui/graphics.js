// Whether there is a graphics card to draw with. Without one a browser either has no WebGL at all or works every dot out by itself, about one picture in a second. Whoever comes here like that is told so, and what to do
// about it, before anything is made: afterwards the page is too busy to say it.
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i;      // what draws without a card: Chrome's, Linux's, Windows' and Apple's
const context = (canvas, how) => canvas.getContext('webgl2', how) || canvas.getContext('webgl', how);
// 'card', 'slow' (drawn without one) or 'none' (not at all). make: a new canvas, as one that was refused cannot be asked again in another way.
export function drawnBy(make = () => document.createElement('canvas')) {
  let gl = null, slow = false; try { gl = context(make(), { failIfMajorPerformanceCaveat: true }); if (!gl) { gl = context(make()); slow = true; } } catch { /* as good as none */ } if (!gl) return 'none';
  // Not every browser owns up to it when asked like that, but the name of what draws gives it away. Most hide that behind an extension; Firefox does not, and complains when it is used.
  let name = String(gl.getParameter(gl.RENDERER)); const more = name === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info'); if (more) name = String(gl.getParameter(more.UNMASKED_RENDERER_WEBGL));
  gl.getExtension('WEBGL_lose_context')?.loseContext(); return slow || SOFT.test(name) ? 'slow' : 'card';      // there can only be so many at a time, and the game needs them
}
// Where that is switched on, by what the browser says it is. A page may not link there, so it is something to copy. '' where there is no such switch, as on a phone.
export function switchIn(agent) {
  if (/Android|iPhone|iPad|Mobile/.test(agent)) return ''; if (/Firefox\//.test(agent)) return 'Settings > General > Performance';
  const at = /Edg\//.test(agent) ? 'edge' : /OPR\//.test(agent) ? 'opera' : /Chrome\//.test(agent) ? 'chrome' : ''; return at && `${at}://settings/system`;
}
// Resolves when the game may start: at once with a card, when they want to go on anyway without one, and never where nothing can be drawn. null: there is nothing to wait for. anyway: what the button for that says. It is asked once, and whoever
// else has to wait gets the same answer, in the order in which they asked.
let held; export function graphics(anyway) { return held === undefined ? (held = asked(anyway)) : held; }
function asked(anyway) {
  const by = drawnBy(); if (by === 'card') return null;
  const at = switchIn(navigator.userAgent), page = document.getElementById('troubleScreen'), [title, text, more, button] = ['h1', '#troubleText', '#troubleMore', '.home'].map((s) => page.querySelector(s)), all = [title, text, more, button], was = all.map((e) => e.textContent);
  title.textContent = by === 'slow' ? 'This will be slow' : 'Oh no'; button.textContent = by === 'slow' ? anyway : 'Try again'; more.textContent = at;
  text.textContent = `${by === 'slow' ? 'Your browser is not using your graphics card, so ClayHack will hardly move.' : 'ClayHack needs your graphics card, and your browser is not using it.'} ${at ? 'Turn on hardware acceleration, then restart the browser:' : 'Try another browser, or another device.'}`;
  page.dataset.plain = true; document.body.dataset.screen = 'trouble'; button.focus({ preventScroll: true });
  return new Promise((go) => { button.onclick = (e) => {
    e.preventDefault(); if (by === 'none') { location.reload(); return; } button.onclick = null; delete page.dataset.plain; all.forEach((e, i) => { e.textContent = was[i]; });
    document.body.dataset.screen = 'loading'; requestAnimationFrame(() => setTimeout(go, 50));      // so that this is seen before the page is busy
  }; });
}
