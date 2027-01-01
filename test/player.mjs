// Plays real NetHack in a worker thread and reports what it saw. Used by the engine tests, and handy by hand:
//   node test/player.mjs 500
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

if (workerData?.engine) {
  const { default: createModule } = await import(workerData.debug ? '../debug/wasm/nethack.js' : '../src/engine/wasm/nethack.js');
  const Host = workerData.debug ? (await import('../debug/host.js')).DebugHost : (await import('../src/engine/host.js')).Host;      // debug: the engine of a debug build
  let watched = [];
  const host = new Host(createModule, (m) => { if (watched.length) { m.watched = watched; watched = []; } parentPort.postMessage(m); });
  if (workerData.debug) { const cry = console.error; console.error = (...a) => { cry(...a); if (/Asyncify/.test(a[0])) parentPort.postMessage({ type: 'crash', error: a[0] }); }; }      // NetHack was made to draw while it slept
  // `watch` looks at every level just as it was made, all of it, which the page never does.
  parentPort.on('message', (m) => { if (m.watch) globalThis.clayCurious = (name) => watched.push((host.seen = { level: host.facts.level, name: name.trim(), style: 'main', squares: new Uint8Array(1680), items: new Uint8Array(1680), traps: [], who: [] })); host.receive(m); });
}

// An engine for rebuild.js, which knows only the workers that browsers have.
export const engine = { worker() { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { engine: true } }), o = { postMessage: (m) => w.postMessage(m), terminate: () => w.terminate() }; w.on('message', (data) => o.onmessage?.({ data })); w.on('error', (e) => o.onerror?.(e)); return o; } };

// Start a game. decide(ask, turn) returns the answer, or null to stop. Resolves with everything that was said.
export function play(decide, { options, choices, files, pages, said, seed, number, watch, ghosts, debug, timeout = 60000, onOther, onMessage, onPost } = {}) {
  return new Promise((resolve, reject) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { engine: true, debug } });
    const log = { turns: [], events: [], asks: {}, over: null, crash: null, watched: [], rebuilt: null };
    const end = (e) => { clearTimeout(timer); w.terminate(); e ? reject(e) : resolve(log); };
    const timer = setTimeout(() => end(new Error(`stuck after ${log.turns.length} turns; last ask ${JSON.stringify(log.turns.at(-1)?.ask)?.slice(0, 300)}`)), timeout);
    w.on('error', end);
    w.on('message', (m) => {
      onMessage?.(m);
      if (m.type === 'crash') { log.crash = m.error; return end(); }
      if (m.watched) log.watched.push(...m.watched);
      if (m.type === 'rebuilt') { log.rebuilt = m.levels; return end(); }
      if (m.type === 'checkpoint') { onOther?.(m); w.postMessage({ type: 'answer', n: log.turns.at(-1).ask.n, key: '\x1b' }); return; }
      if (m.type === 'kept') { onOther?.(m); return end(); }
      for (const e of m.events || []) log.events.push(e);
      if (m.type === 'over') { log.over = m; return end(); }
      log.turns.push(m); log.asks[m.ask.kind] = (log.asks[m.ask.kind] || 0) + 1;
      const first = onPost?.(m); if (first) w.postMessage(first);
      let a; try { a = decide(m.ask, m, log); } catch (e) { return end(e); }
      if (a === null) return end();
      w.postMessage(a.type ? a : { type: 'answer', n: m.ask.n, ...a });
    });
    w.postMessage({ type: 'start', options, choices, files, pages, said, seed, number, watch, ghosts });
  });
}

// A player with no plan: wanders, picks fights, opens things, and answers every question somehow.
export function wanderer(commands, rand = Math.random) {
  let left = commands; const pick = (s) => s[Math.floor(rand() * s.length)];
  return (ask) => {
    switch (ask.kind) {
      case 'command': if (left-- <= 0) return null; return { key: rand() < 0.75 ? pick('hjklyubn') : rand() < 0.5 ? pick('HJKLYUBN') : pick('sssi,:o><ezr@') };
      case 'key': return { key: ask.choices ? (/really|sure|attack|practice mode/i.test(ask.query || '') ? 'n' : pick(ask.choices)) : pick('hjklyubnab\x1b') };
      case 'position': return { key: '\x1b' };
      case 'line': return { text: null };
      case 'extended': return { name: null };
      case 'menu': { const o = ask.items.filter((i) => i.key); return { picks: o.length && ask.how !== 'none' ? [{ index: pick(o).index }] : null }; }
      default: return {};
    }
  };
}

// A player who looks for trouble: hits whatever is next to it, walks at what it can see, and takes the stairs down.
export function hunter(commands, rand = Math.random) {
  const STEP = { '-1,0': 'h', '1,0': 'l', '0,-1': 'k', '0,1': 'j', '-1,-1': 'y', '1,-1': 'u', '-1,1': 'b', '1,1': 'n' };
  const other = wanderer(Infinity, rand), who = new Map(); let hero = null, left = commands, aim = [], still = 0, was = '';
  return (ask, turn) => {
    for (const e of turn.events) {
      if (e.t === 'clear') who.clear();
      if (e.t !== 'cell') continue;
      const at = `${e.x},${e.y}`; if (e.who) who.set(at, { ...e.who, x: e.x, y: e.y }); else who.delete(at);
      if (e.who?.hero) hero = e;
    }
    if (ask.kind === 'position') return { key: aim.shift() ?? '\x1b' };
    if (ask.kind === 'key' && /attack/i.test(ask.query || '')) return { key: 'n' };
    if (ask.kind !== 'command') return other(ask);
    if (left-- <= 0) return null;
    aim = [];
    const at = hero && `${hero.x},${hero.y}`; still = at === was ? still + 1 : 0; was = at;
    if (hero && still < 12) {
      const foes = [...who.values()].filter((w) => !w.hero && !w.pet).map((w) => ({ w, d: Math.max(Math.abs(w.x - hero.x), Math.abs(w.y - hero.y)) })).sort((a, b) => a.d - b.d);
      if (foes[0]?.d <= 1) return { key: STEP[`${foes[0].w.x - hero.x},${foes[0].w.y - hero.y}`] || 's' };
      if (foes[0] && rand() < 0.8) return { key: STEP[`${Math.sign(foes[0].w.x - hero.x)},${Math.sign(foes[0].w.y - hero.y)}`] };
    }
    if (left % 25 === 0) { aim = ['>', '.']; return { key: '_' }; }
    if (left % 25 === 24) return { key: '>' };
    return other(ask);
  };
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const log = await play(hunter(+process.argv[2] || 300));
  const count = {}; for (const e of log.events) count[e.t] = (count[e.t] || 0) + 1;
  console.log(log.asks, count, 'crash:', log.crash, 'over:', log.over?.how);
  console.log(log.events.filter((e) => ['message', 'attack', 'death', 'level'].includes(e.t)).slice(-60).map((e) => (e.t === 'message' ? e.text : JSON.stringify(e))).join('\n'));
  const st = {}; for (const e of log.events) if (e.t === 'status') st[e.field] = e.value; console.log(st);
  console.log([...new Set(log.events.filter((e) => e.t === 'cell' && e.who).map((e) => `${e.who.id}:${e.who.name}${e.who.pet ? '(pet)' : ''}`))].join(' '));
}
