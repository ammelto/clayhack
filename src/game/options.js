// NetHack's own options, sorted by what they are about and said in plain words, for the inside of the box on the kiln (ui/wiring.js). Which there are and how they stand only NetHack says (game/wiring.js): one that is not here is under "The rest", by its name alone.
export const GROUPS = {
  'Picking up': {
    autopickup: 'Pick things up by walking over them', pickup_types: 'What is picked up by itself', 'autopickup exceptions': 'What always is, or never is', pickup_burden: 'How heavy it may get before you are asked', pickup_stolen: 'Also what was stolen from you', pickup_thrown: 'Also what you threw',
    dropped_nopick: 'But not what you dropped', pile_limit: 'How many things make a big heap', price_quotes: 'Remember the prices shops have asked', lootabc: 'Letters a, b, c when looting',
  },
  'Walking and fighting': {
    autoopen: 'Walk into a door to open it', autounlock: 'What to do about a lock', autodig: 'Dig by walking, with a pick in hand', autoquiver: 'Ready something else when you run out', fireassist: 'Take the right launcher in hand to fire', pushweapon: 'The last weapon becomes the spare one', runmode: 'How running is shown', travel: 'Click far off to walk there',
    rest_on_space: 'Space waits a turn', safe_pet: 'Never hit a pet', safe_wait: 'No waiting beside an enemy', confirm: 'Ask before hitting the peaceful', paranoid_confirmation: 'What to ask twice about', number_pad: 'Digits walk', herecmd_menu: 'A list of what can be done here',
  },
  'What is said': {
    verbose: 'Say more', mention_walls: 'Say when a wall is in the way', mention_decor: 'Say what you walk over', mention_map: 'Say when the map changes', mon_movement: 'Say when a monster moves', spot_monsters: 'Say when a monster comes into view', showdamage: 'Say how much a hit hurt', accessiblemsg: 'Say where things happen',
    acoustics: 'Hear noises from far off', sounds: 'Sound effects', tips: 'Tips, once each', cmdassist: 'Help after a wrong key', help: 'All there is to know, when looking', mail: 'Mail may come', silent: 'No bell', 'message types': 'Hide or stop at some messages', suppress_alert: 'No notes about new versions', fruit: 'A fruit you like',
  },
  Lists: {
    sortpack: 'Group things by kind', packorder: 'The order of the kinds', sortloot: 'Sort what lies in a heap', fixinv: 'Things keep their letters', implicit_uncursed: 'Leave out "uncursed"', goldX: 'Say if gold is blessed or cursed', perm_invent: 'A list of your things stays open', perminv_mode: 'What that list has', force_invmenu: 'Always choose from a list',
    menustyle: 'How to choose several things', query_menu: 'Yes and no as a list', extmenu: 'Long commands as a list', menucolors: 'Colours in lists', 'menu colors': 'Which colours', menu_headings: 'How headings look', menu_objsyms: 'Signs beside things', menuinvertmode: 'What choosing all leaves out', sortdiscoveries: 'The order of discoveries', sortvanquished: 'The order of the vanquished',
  },
  'Your numbers': {
    showexp: 'Experience points', time: 'Turns', showscore: 'The score so far', showrace: 'Your race, not your role', weaponstatus: 'What is in your hand', armorstatus: 'What you wear', terrainstatus: 'What you stand on', showvers: 'The version', versinfo: 'How much of the version', hitpointbar: 'Health as a bar', statuslines: 'How many lines',
    statushilites: 'Light up what changes', hilite_status: 'A rule for lighting up', 'status highlight rules': 'All of those rules', 'status condition fields': 'Which conditions are shown',
  },
  'The map': {
    hilite_pet: 'Mark pets', hilite_pile: 'Mark heaps', dark_room: 'Dim what you do not see', lit_corridor: 'Light the corridors', sparkle: 'Sparkle when magic is resisted', autodescribe: 'Say what is pointed at', quick_farsight: 'Do not stop when shown far places', whatis_menu: 'Point at places from a list', whatis_moveskip: 'Skip what is alike when pointing', whatis_coord: 'Say where that is', whatis_filter: 'What pointing goes to',
    color: 'Colours in letters', customcolors: 'Your own colours', customsymbols: 'Your own signs', bgcolors: 'Colours behind letters', use_inverse: 'Show what is sensed reversed', symset: 'Which letters', roguesymset: 'Which letters on the Rogue level', boulder: 'The sign for a boulder', glyph: 'A sign and colour for anything',
  },
  'When it ends': { disclose: 'What you are told about the game', tombstone: 'A tombstone', scores: 'Which scores are shown', toptenwin: 'Scores in a window' },
  'The rest': {
    autocompletions: 'Which long commands finish themselves', 'bind keys': 'Which key does what', mouse_support: 'The mouse', checkpoint: 'Keep the game at every new level', idlecheckpoint: 'And when nothing happens', altmeta: 'For old keyboards', ascii_map: 'For old screens', eight_bit_tty: 'For old screens', ignintr: 'For old screens', null: 'For old screens', standout: 'For old screens',
  },
};
const HOME = new Map(Object.entries(GROUPS).flatMap(([group, all]) => Object.entries(all).map(([name, about], n) => [name, { group, about, n }])));
export const homeOf = (name) => HOME.get(name) || { group: 'The rest', about: '', n: 99 };
