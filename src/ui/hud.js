// The messages and the hero's state. Reads State; never changes it.
const $ = (id) => document.getElementById(id);
const CONDITION = { foodpois: 'food poisoning', termill: 'very ill', conf: 'confused', hallu: 'seeing things', stun: 'stunned', slime: 'turning to slime', strngl: 'choking', fly: 'flying', lev: 'floating', inlava: 'in lava', bareh: '', unconsc: 'out cold', parlyz: 'cannot move', elf_iron: 'iron burns', wolfgrip: 'held', holding: 'holding', slippery: 'slippery', submerged: 'underwater', tethered: 'tied', trapped: 'trapped', woundedl: 'hurt leg', withering: 'withering', sleeping: 'asleep', busy: 'busy', ride: 'riding', icy: 'icy', glowhands: 'glowing hands', grab: 'grabbed' };

export class Hud {
  constructor(state) { this.state = state; this.seen = -1; }
  setState(s) { this.state = s; $('log').replaceChildren(); this.pack(null); }
  status() {
    const s = this.state.status, hp = +s.hp || 0, max = +s.hpmax || 1, p = Math.max(0, Math.min(1, hp / max));
    $('who').textContent = s.title || ''; $('place').textContent = (this.state.place || '').replace('Dlvl:', 'Level ');
    $('hp').style.setProperty('--fill', `${p * 100}%`); $('hp').dataset.state = p <= 0.33 ? 'low' : p <= 0.6 ? 'mid' : 'good'; $('hpText').textContent = `${hp} / ${max}`;
    $('pw').style.setProperty('--fill', `${Math.min(1, (+s.power || 0) / (+s.powermax || 1)) * 100}%`); $('pwText').textContent = `${s.power ?? 0} / ${s.powermax ?? 0}`;
    const facts = [['Level', s.level], ['Armour', s.ac], ['Gold', s.gold], ['Turn', s.time], ['Str', s.str], ['Dex', s.dex], ['Con', s.con], ['Int', s.int], ['Wis', s.wis], ['Cha', s.cha]].filter(([, v]) => v !== undefined && v !== '');
    $('facts').replaceChildren(...facts.map(([k, v], i) => { const d = document.createElement('div'); if (i > 3) d.className = 'extra'; const t = document.createElement('dt'), b = document.createElement('dd'); t.textContent = k; b.textContent = v; d.append(t, b); return d; }));
    const moods = [s.hunger, s.burden, ...this.state.conditions.map((c) => CONDITION[c] ?? c)].filter((x) => x?.trim()); $('moods').replaceChildren(...moods.map((m) => { const x = document.createElement('span'); x.textContent = m; return x; }));
  }
  // NetHack's own inventory list, for players who like it always open.
  pack(items, picture) {
    const box = $('pack'); box.hidden = !items; const at = box.scrollTop;
    box.replaceChildren(...(items || []).map((i) => {
      const p = document.createElement('p'); if (i.heading) { p.className = 'heading'; p.textContent = i.text; return p; }
      if (i.key) { const k = document.createElement('kbd'); k.textContent = i.key; p.append(k); } if (i.thing) { const img = document.createElement('img'); img.alt = ''; p.append(img); picture(img, i.thing); }
      const t = document.createElement('span'); t.textContent = i.text; p.append(t); return p;
    })); box.scrollTop = at;
  }
  // Good news, one piece at a time, at the top of the window.
  banner(text) {
    if (text === (this.news ||= []).at(-1) || text === this.telling) return; this.news.push(text); if (this.telling) return; const b = $('banner');
    const next = () => { const t = this.news.shift(); this.telling = t || null; b.classList.toggle('on', !!t); if (t) { b.textContent = t; setTimeout(() => { b.classList.remove('on'); setTimeout(next, 250); }, 2600); } }; next();
  }
  // What was said before the game was put away.
  recall(lines) { this.say(lines); for (const x of $('log').children) x.classList.remove('new'); }
  say(lines) {
    const log = $('log'); for (const x of log.children) x.classList.remove('new');
    for (const t of lines) {
      const was = log.lastChild; if (was?.dataset.text === t) { was.dataset.n = +(was.dataset.n || 1) + 1; was.textContent = `${t} (${was.dataset.n} times)`; was.className = 'new'; continue; }
      const p = document.createElement('p'); p.textContent = p.dataset.text = t; p.className = 'new'; log.append(p); }
    while (log.children.length > 60) log.firstChild.remove(); log.scrollTop = log.scrollHeight;
  }
}
