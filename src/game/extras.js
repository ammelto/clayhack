// Options of ClayHack's own that stand among NetHack's, for those who know their way about in there: O, or /options on the tablet. NetHack hears nothing of them.
//
//   among(ask, own)        that list with ours in it, under a heading of their own, or the same ask if it is no list of options. own: [{ name, about, on, flip() }]
//   settle(answer, own)    does what was picked of ours, and gives what is left for NetHack to hear
const LIST = /^(Options|Set what options\?)$/, OWN = 'own:';
export const isOptions = (ask) => ask?.kind === 'menu' && LIST.test(ask.title || '');
export function among(ask, own) {
  if (!isOptions(ask) || !own.length) return ask; const line = (o) => ({ alone: true, group: '', heading: false, key: '', look: null, pick: false, selected: false, text: '', thing: null, ...o });
  return { ...ask, items: [...ask.items, line({ index: `${OWN}`, heading: true, text: ' ClayHack ' }), ...own.map(({ name, about, on }, i) => line({ index: `${OWN}${i}`, pick: true, text: `${name.padEnd(24)}[${on ? 'X' : ' '}]  (${about})` }))] };
}
export function settle(answer, own) {
  if (!answer?.picks) return answer; const ours = answer.picks.filter((p) => String(p.index).startsWith(OWN)); if (!ours.length) return answer; for (const p of ours) own[+String(p.index).slice(OWN.length)]?.flip();
  const picks = answer.picks.filter((p) => !ours.includes(p)); return { ...answer, picks: picks.length ? picks : null };
}
