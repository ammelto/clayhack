// Puts the calls of claydebug.c into a copy of NetHack:  node hooks.mjs <the copy>
// engine/ itself is never touched, so the engine that ships has none of this. Every place is found by its text, which has to be there just once: should
// NetHack or ClayHack change there, the debug build stops and says where.
import { readFileSync, writeFileSync } from 'node:fs';

export const HOOKS = [
  // No death. What NetHack does for an amulet of life saving, without the amulet.
  ['src/end.c', '    /* ClayHack: whoever is asked below sees that nothing is left */', `    if (!survive && clay_debug && how <= GENOCIDED) {
        pline("Debug mode: that would have been the end (%s).", deaths[how]);
        savelife(how);
        u.uhp = u.uhpmax;
        if (Upolyd)
            u.mh = u.mhmax;
        u.umortality--;
        survive = TRUE;
    }
`, 'before'],
  // No weight, and things beyond the letters there are go under '#', as NetHack itself has it.
  ['src/hack.c', '    return (int) max(carrcap, 1L); /* never return 0 */', '    if (clay_debug)\n        return 100000000;\n', 'before'],
  ['src/hack.c', '        if (incl_gold || otmp->invlet != GOLD_SYM)\n            ct++;\n        otmp = otmp->nobj;\n    }\n', '    if (clay_debug && ct >= invlet_basic)\n        ct = invlet_basic - 1;\n', 'after'],
  ['src/hack.c', '    if (amt > WT_TOOMUCH_DIAGONAL)', '    if (amt > WT_TOOMUCH_DIAGONAL && !(clay_debug && mon == &gy.youmonst))', 'instead'],
  // Every spell works.
  ['src/spell.c', '    /* Calculate intrinsic ability (splcaster) */\n', '    if (clay_debug)\n        return 100;\n', 'after'],
  // What the page asked for is done here, and power and hunger are kept up.
  ['src/allmain.c', '    clear_splitobjs();\n\n    /* the Amulet of Yendor gives a wish', '    clay_debug_turn();\n', 'before'],
  // The test place: how it is made, got to and left, and who stands still there.
  ['src/mklev.c', 'mklev(void)\n{\n', '    if (clay_debug_mklev())\n        return;\n', 'after'],
  ['src/do.c', '            newdungeon = (u.uz.dnum != newlevel->dnum),', '            hop = clay_debug_hop(newlevel),\n            newdungeon = (u.uz.dnum != newlevel->dnum) && !hop,', 'instead'],
  ['src/do.c', '    if (Inhell && up && u.uhave.amulet && !newdungeon && !portal', '    if (Inhell && up && u.uhave.amulet && !newdungeon && !portal && !hop', 'instead'],
  ['src/do.c', '    if (on_level(&u.uz, &qstart_level) && !newdungeon && !ok_to_quest()) {', '    if (on_level(&u.uz, &qstart_level) && !newdungeon && !hop\n        && !ok_to_quest()) {', 'instead'],
  ['src/do.c', '        u_on_rndspot((up ? 1 : 0) | (was_in_W_tower ? 2 : 0));', '        if (!clay_debug_spot())\n            u_on_rndspot((up ? 1 : 0) | (was_in_W_tower ? 2 : 0));', 'instead'],
  ['src/do.c', 'deferred_goto(void)\n{\n', '    clay_debug_jump();\n', 'after'],
  ['src/dog.c', '        if (((monnear(mtmp, u.ux, u.uy) && levl_follower(mtmp))', '        if (!clay_debug_alone(mtmp)\n            && ((monnear(mtmp, u.ux, u.uy) && levl_follower(mtmp))', 'instead'],
  ['src/mon.c', 'm_calcdistress(struct monst *mtmp)\n{\n', '    if (clay_debug_still(mtmp))\n        return;\n', 'after'],
  ['src/mon.c', 'movemon_singlemon(struct monst *mtmp)\n{\n', '    if (!DEADMONSTER(mtmp) && clay_debug_still(mtmp)) {\n        mtmp->movement = 0;\n        return FALSE;\n    }\n', 'after'],
  ['src/mon.c', '    if (mtmp->data == &mons[quest_info(MS_LEADER)])\n        qst_guardians_respond();', '    if (mtmp->data == &mons[quest_info(MS_LEADER)] && !clay_debug_here())\n        qst_guardians_respond();', 'instead'],
  ['src/mon.c', '    if (!svc.context.mon_moving)\n        peacefuls_respond(mtmp);', '    if (!svc.context.mon_moving && !clay_debug_here())\n        peacefuls_respond(mtmp);', 'instead'],
  ['src/display.c', '        } else if ((mon = m_at(x, y)) != 0\n                   && ((see_it = (tp_sensemon(mon)', '        } else if ((mon = m_at(x, y)) != 0\n                   && ((see_it = (clay_debug_here() || tp_sensemon(mon)', 'instead'],
  ['src/botl.c', '    if (Is_knox(&u.uz)) {\n        Sprintf(buf, "%s", svd.dungeons[u.uz.dnum].dname);', '    if (clay_debug_here()) {\n        Sprintf(buf, "Test place %d", dunlev(&u.uz));\n        addbranch = FALSE;\n    } else ', 'before'],
  ['win/shim/winshim.c', '#endif /* __EMSCRIPTEN__ */\n\n#endif /* SHIM_GRAPHICS */', '#include "claydebug.c"\n', 'before'],
];

// The text of a file with its hooks in it.
export function hooked(file, text) {
  for (const [f, at, put, how] of HOOKS) {
    if (f !== file) continue; const n = text.split(at).length - 1; if (n !== 1) throw new Error(`debug hooks: this has to be in ${file} once, and is there ${n} times:\n${at}`);
    text = text.replace(at, () => (how === 'before' ? put + at : how === 'after' ? at + put : put));
  }
  if (file !== 'win/shim/winshim.c') { const first = '#include "hack.h"\n'; if (!text.includes(first)) throw new Error(`debug hooks: ${file} does not include hack.h`); text = text.replace(first, () => `${first}#include "claydebug.h"\n`); }
  return text;
}
export const FILES = [...new Set(HOOKS.map(([f]) => f))];

if (process.argv[2] && import.meta.url === new URL(process.argv[1], 'file:').href) for (const f of FILES) { const path = `${process.argv[2]}/${f}`; writeFileSync(path, hooked(f, readFileSync(path, 'utf8'))); }
