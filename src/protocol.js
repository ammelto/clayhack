// The only language the engine and the view share. Everything here is plain data: names, never glyph numbers
// or memory addresses, so a new NetHack version stays behind src/engine/ and new art never touches it.
//
// ENGINE -> VIEW: one message each time NetHack stops to wait for the player.
//   { type: 'turn', events: [Event], ask: Ask }
//   { type: 'over', how: 'saved' | 'ended', events, text: [string], pages: [Page], files, keep }
//       Page: what NetHack has to show of a game that is over, one for each of its windows. Nothing is asked about it.
//             { lines: [string], who?: [null | { name, letter, color, size, count }] }   who: the creature each line is about
//             { items: [{ key, text, heading, thing, pick?, level? }] }   pick, level: for the list of levels, as in #overview
//   { type: 'checkpoint', files, keep }      the game so far, asked for with 'checkpoint'
//       files hold this game; keep holds what outlives it: high scores, bones, ghosts and options
//   { type: 'kept', keep }                   what outlives this game, as it is now, asked for with 'keep'
//   { type: 'crash', error: string, lost?: 'empty' | 'unread' }      lost: a kept game that could not be taken up again, because there was nothing in it or NetHack would not have it
//
// Event (in the order things happened; `t` says which):
//   cell     { x, y, terrain, thing, who, text, aim }   what one map square now shows; aim: it is one of the squares that will do
//              text    { ch, color, tint }         the character for it in the player's symbol set, for the text map
//              terrain, thing and who may have a tint: a colour the player chose for it, 0xrrggbb
//              terrain { sym, color }              sym is NetHack's own name, such as 'S_room' or 'S_vwall'
//              thing   null or { kind, name, cls, color, pile, sym }
//                      kind: object, corpse, statue, effect, warning, unseen (corpses and statues add letter, size)
//                      heft: how hard an object comes down if it is thrown, the same for all that look alike
//                      where who is not null it is what lies under them, as far as the hero knows
//              who     null or { id, name, letter, color, size, pet, hero, detected, steed, moves }   moves: 'air', 'feet' or 'belly'. id is 0 when it is unknown
//   attack   { attacker, target, hit }       creature ids; the hero is 1, an unseen creature is 0
//   death    { id }
//   message  { text }
//   status   { field, value, percent, look } field: hp, hpmax, level, gold, ... (see STATUS). value is '' when the field is switched off
//   conditions { list: [string], looks: { name: look } }
//                      look: how the player's hilite_status rules want it shown, { color, bold, dim, italic, underline, blink, inverse }, or null
//   level    { name }                        the hero arrived on this level
//   underfoot { x, y, terrain }             a trap that has been found, or a doorway, furniture, water, lava, ice, air or cloud, under the hero; terrain null: a trap is gone
//   atfeet   { x, y, thing }                 what lies under the hero or another creature has changed while they stood there: dropped, picked up or eaten
//   pickup   { x, y, thing }                 the hero takes this off the floor there. null when there is no telling what it looks like
//   throw    { id, shot }                    somebody lets go of something: what is next in the air is that. shot: with a bow or the like
//   missile  { x, y, thing, broke, thrown, target }   something thrown, shot or kicked hit a creature (target: its id, 0 if unseen), or came apart there
//                                            (broke; also if it was only dropped). thrown: by the hero, just now. thing: null when there is no telling
//   clear    { level, style }                forget every square; new ones follow. Which level they are of, as in 'here', and what kind of walls
//                                            it has, as in terrain.style. Both are left out before there is a level
//   cursor   { x, y, hero }                  hero: a command is wanted, so this is where the hero is, seen or not
//                      terrain.style, on walls: main, mines, gehennom, ludios or sokoban
//   pack     { items: [{ key, text, heading, thing }] | null }   the list that stays open (option perm_invent)
//   packfocus {}            #perminv: the player wants to look through that list
//   beat     {}                              a moment to let the picture so far be seen (arrows, zaps, running)
//   bell     {}
//   numberpad { on }                         the player changed NetHack's number_pad option: digits walk, not letters
//   sound    { name, volume }                one of NetHack's sound effects, such as 'door_open'
//   tune     { instrument, notes, volume }   the hero plays an instrument; its number is a MIDI one
//   achievement { id, moment, again }        id is from NetHack's enum achivements; if 0, moment 4 is a level gained and 5 lost
//   gear     { worn, shape, steed, flags }   what the hero wears (slot -> thing), the creature they are, what they ride,
//                                            and any of invisible, floating, flying, underwater, blind, hallucinating, trapped, changed
//   shots    { items: [Shot] }               what the hero carries that is meant to be fired or thrown, and whatever is readied, in the order of the pack
//                      Shot { key, text, count, thing, readied, wielded, other, ammo, launcher, fetches, waits }   key: its letter in the pack
//                      other: it is the alternate weapon. ammo: it needs something to shoot it: launcher says that is in hand, fetches that
//                      #fire would take it out. waits: it is ammo, but #fire would throw what is in hand instead, which comes back
//   here     { level, hidden }               which level this is: a number no other level has, unlike its name. hidden: the hero is
//                                            swallowed or underwater, so the squares shown are not the level's
//
// Ask:
//   { n, kind: 'command' }                   the normal prompt: answer { key }, { x, y }, { x, y, look: true }, or
//                                            { x, y, menu: true } for NetHack's list of what can be done there, as a 'menu' ask
//   { n, kind: 'key', query?, choices?, initial? }   one key, choices limits which. With '#', add count: so many of them
//   { n, kind: 'position' }                  the cursor is being moved: answer { key } or { x, y }
//   { n, kind: 'line', query }               answer { text }, or { text: null } to cancel
//   { n, kind: 'extended', commands: [{ name, about }] }   answer { name } or { name: null }
//   { n, kind: 'menu', title, how: 'none' | 'one' | 'any', bag, items: [MenuItem] }  answer { picks: [{ index, count }] } or { picks: null }
//       bag is true when these are things the hero is carrying
//       MenuItem { index, key, pick, alone, group, text, heading, selected, thing, look }   pick: it can be chosen, even if the letters
//       ran out and key is ''. alone: leave it out when choosing everything. group: a key that chooses every item of its kind. thing is null or { kind, name, cls, color } as for a cell.
//       given: NetHack has no letter for it, so key is only its place in this list.
//       tower is true when this is a list of the levels the hero has been to (#overview after m). Then items that can be picked
//       have a level, as in 'here'; the lines after each say what is there. Picking one is how a note is written on it.
//       thing.name is for choosing a model. Show the player text: only that knows what has been identified.
//   { n, kind: 'text', lines, title?, prose? }       answer {}      prose: from a window NetHack keeps for reading (NHW_TEXT), so it may be a story
//   { n, kind: 'pause' }                     answer {}
//
// VIEW -> ENGINE:
//   { type: 'start', options, choices, files, seed, ghosts }  files: { path: Uint8Array } from an earlier 'over' or 'checkpoint'
//       options are fixed for the game (name, role, ...); choices are a new player's settings; seed is for tests;
//       said is what was said before the game was put away, for ^P; ghosts: whoever dies is a ghost in the next dungeon
//   { type: 'ghosts', on }                   the same, switched during the game
//   { type: 'answer', n, ...answer }         an answer to an old ask is ignored
//   { type: 'checkpoint' }                   only while ask.kind is 'command'
//   { type: 'keep' }                         only while ask.kind is 'command'
//   { type: 'save' }                         only while ask.kind is 'command'

export const HERO = 1;
export const COLS = 80;
export const ROWS = 21;

export const STATUS = {
  BL_TITLE: 'title', BL_STR: 'str', BL_DX: 'dex', BL_CO: 'con', BL_IN: 'int', BL_WI: 'wis', BL_CH: 'cha',
  BL_ALIGN: 'align', BL_SCORE: 'score', BL_CAP: 'burden', BL_GOLD: 'gold', BL_ENE: 'power', BL_ENEMAX: 'powermax',
  BL_XP: 'level', BL_AC: 'ac', BL_HD: 'hd', BL_TIME: 'time', BL_HUNGER: 'hunger', BL_HP: 'hp', BL_HPMAX: 'hpmax',
  BL_LEVELDESC: 'place', BL_EXP: 'exp', BL_WEAPON: 'weapon', BL_ARMOR: 'armor', BL_TERRAIN: 'terrain', BL_VERS: 'version',
};
export const CLASS_NAMES = ['random', 'illegal', 'weapon', 'armor', 'ring', 'amulet', 'tool', 'food', 'potion', 'scroll', 'spellbook', 'wand', 'coin', 'gem', 'rock', 'ball', 'chain', 'venom'];
