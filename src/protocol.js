// The only language the engine and the view share. Everything here is plain data: names, never glyph numbers
// or memory addresses, so a new NetHack version stays behind src/engine/ and new art never touches it.
//
// ENGINE -> VIEW: one message each time NetHack stops to wait for the player.
//   { type: 'turn', events: [Event], ask: Ask }
//   { type: 'over', how: 'saved' | 'ended', events, text: [string], files, keep }
//   { type: 'checkpoint', files, keep }      the game so far, asked for with 'checkpoint'
//       files hold this game; keep holds what outlives it: high scores, bones and options
//   { type: 'crash', error: string }
//
// Event (in the order things happened; `t` says which):
//   cell     { x, y, terrain, thing, who }   what one map square now shows
//              terrain { sym, color }              sym is NetHack's own name, such as 'S_room' or 'S_vwall'
//              thing   null or { kind, name, cls, color, pile, sym }
//                      kind: object, corpse, statue, effect, warning, unseen (corpses and statues add letter, size)
//              who     null or { id, name, letter, color, size, pet, hero, detected, steed }   id is 0 when it is unknown
//   attack   { attacker, target, hit }       creature ids; the hero is 1, an unseen creature is 0
//   death    { id }
//   message  { text }
//   status   { field, value, percent }       field: hp, hpmax, level, gold, ... (see STATUS)
//   conditions { list: [string] }
//   level    { name }                        the hero arrived on this level
//   clear    {}                              forget every square; new ones follow
//   cursor   { x, y }
//   beat     {}                              a moment to let the picture so far be seen (arrows, zaps, running)
//   bell     {}
//   sound    { name, volume }                one of NetHack's sound effects, such as 'door_open'
//   tune     { instrument, notes, volume }   the hero plays an instrument; its number is a MIDI one
//   achievement { id, moment, again }        id is from NetHack's enum achivements; if 0, moment 4 is a level gained and 5 lost
//   gear     { worn, shape, steed, flags }   what the hero wears (slot -> thing), the creature they are, what they ride,
//                                            and any of invisible, floating, flying, underwater, blind, hallucinating, trapped, changed
//
// Ask:
//   { n, kind: 'command' }                   the normal prompt: answer { key }, { x, y } or { x, y, look: true }
//   { n, kind: 'key', query?, choices?, initial? }   one key, choices limits which
//   { n, kind: 'position' }                  the cursor is being moved: answer { key } or { x, y }
//   { n, kind: 'line', query }               answer { text }, or { text: null } to cancel
//   { n, kind: 'extended', commands: [{ name, about }] }   answer { name } or { name: null }
//   { n, kind: 'menu', title, how: 'none' | 'one' | 'any', bag, items: [MenuItem] }  answer { picks: [{ index, count }] } or { picks: null }
//       bag is true when these are things the hero is carrying
//       MenuItem { index, key, text, heading, selected, thing }   thing is null or { kind, name, cls, color } as for a cell.
//       thing.name is for choosing a model. Show the player text: only that knows what has been identified.
//   { n, kind: 'text', lines, title? }               answer {}
//   { n, kind: 'pause' }                     answer {}
//
// VIEW -> ENGINE:
//   { type: 'start', options, choices, files, seed }  files: { path: Uint8Array } from an earlier 'over' or 'checkpoint'
//       options are fixed for the game (name, role, ...); choices are a new player's settings; seed is for tests
//   { type: 'answer', n, ...answer }         an answer to an old ask is ignored
//   { type: 'checkpoint' }                   only while ask.kind is 'command'
//   { type: 'save' }                         only while ask.kind is 'command'

export const HERO = 1;
export const COLS = 80;
export const ROWS = 21;

export const STATUS = {
  BL_TITLE: 'title', BL_STR: 'str', BL_DX: 'dex', BL_CO: 'con', BL_IN: 'int', BL_WI: 'wis', BL_CH: 'cha',
  BL_ALIGN: 'align', BL_SCORE: 'score', BL_CAP: 'burden', BL_GOLD: 'gold', BL_ENE: 'power', BL_ENEMAX: 'powermax',
  BL_XP: 'level', BL_AC: 'ac', BL_HD: 'hd', BL_TIME: 'time', BL_HUNGER: 'hunger', BL_HP: 'hp', BL_HPMAX: 'hpmax',
  BL_LEVELDESC: 'place', BL_EXP: 'exp',
};
export const CLASS_NAMES = ['random', 'illegal', 'weapon', 'armor', 'ring', 'amulet', 'tool', 'food', 'potion', 'scroll', 'spellbook', 'wand', 'coin', 'gem', 'rock', 'ball', 'chain', 'venom'];
