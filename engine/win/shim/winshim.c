/* $NHDT-Header: NetHack 5.0 winshim.c 2026/06/20_22:26:43 NetHack-5.0:1.36 $ */
/* Copyright (c) Adam Powers, 2020                                */
/* NetHack may be freely redistributed.  See license for details. */

/* not an actual windowing port, but a fake win port for libnethack */

#include "hack.h"
#include "clayevent.h"
#include <string.h>

#ifdef SHIM_GRAPHICS
#include <stdarg.h>
/* for cross-compiling to WebAssembly (WASM) */
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#endif

#undef SHIM_DEBUG

#ifdef SHIM_DEBUG
#define debugf printf
#else /* !SHIM_DEBUG */
#define debugf(...)
#endif /* SHIM_DEBUG */


/* shim_graphics_callback is the primary interface to shim graphics,
 * call this function with your declared callback function
 * and you will receive all the windowing calls
 */
#ifdef __EMSCRIPTEN__
/************
 * WASM interface
 ************/
EMSCRIPTEN_KEEPALIVE
static char *shim_callback_name = NULL;
void shim_graphics_set_callback(char *cbName);

void shim_graphics_set_callback(char *cbName) {
    if (shim_callback_name != NULL) free(shim_callback_name);
    if(cbName && strlen(cbName) > 0) {
        debugf("setting shim_callback_name: %s\n", cbName);
        shim_callback_name = strdup(cbName);
    } else {
        debugf("un-setting shim_callback_name\n");
        shim_callback_name = NULL;
    }
    /* TODO: free(shim_callback_name) during shutdown? */
}
void local_callback (const char *cb_name, const char *shim_name, void *ret_ptr, const char *fmt_str, void *args);

/* A2P = Argument to Pointer */
#define A2P &
/* P2V = Pointer to Void */
#define P2V (void *)
#define DECLCB(ret_type, name, fn_args, fmt, ...) \
ret_type name fn_args; \
\
ret_type name fn_args { \
    void *args[] = { __VA_ARGS__ }; \
    ret_type ret = (ret_type) 0; \
    debugf("SHIM GRAPHICS: " #name "\n"); \
    if (!shim_callback_name) return ret; \
    local_callback(shim_callback_name, #name, (void *)&ret, fmt, args); \
    debugf("SHIM GRAPHICS: " #name " done.\n"); \
    return ret; \
}

#define VDECLCB(name, fn_args, fmt, ...) \
void name fn_args; \
\
void name fn_args { \
    void *args[] = { __VA_ARGS__ }; \
    debugf("SHIM GRAPHICS: " #name "\n"); \
    if (!shim_callback_name) return; \
    local_callback(shim_callback_name, #name, NULL, fmt, args); \
    debugf("SHIM GRAPHICS: " #name " done.\n"); \
}

#else /* !__EMSCRIPTEN__ */

/************
 * libnethack.a interface
 ************/
typedef void(*shim_callback_t)(const char *name, void *ret_ptr, const char *fmt, ...);
static shim_callback_t shim_graphics_callback = NULL;
void shim_graphics_set_callback(shim_callback_t cb);

void shim_graphics_set_callback(shim_callback_t cb) {
    shim_graphics_callback = cb;
}

#define A2P
#define P2V
#define DECLCB(ret_type, name, fn_args, fmt, ...) \
ret_type name fn_args;\
\
ret_type name fn_args { \
    ret_type ret = (ret_type) 0; \
    debugf("SHIM GRAPHICS: " #name "\n"); \
    if (!shim_graphics_callback) return ret; \
    shim_graphics_callback(#name, (void *)&ret, fmt, ## __VA_ARGS__); \
    debugf("SHIM GRAPHICS: " #name " done.\n"); \
    return ret; \
}

#define VDECLCB(name, fn_args, fmt, ...) \
void name fn_args;\
\
void name fn_args { \
    debugf("SHIM GRAPHICS: " #name "\n"); \
    if (!shim_graphics_callback) return; \
    shim_graphics_callback(#name, NULL, fmt, ## __VA_ARGS__); \
    debugf("SHIM GRAPHICS: " #name " done.\n"); \
}
#endif /* __EMSCRIPTEN__ */

VDECLCB(shim_init_nhwindows,(int *argcp, char **argv), "vpp", P2V argcp, P2V argv)
DECLCB(boolean, shim_player_selection_or_tty,(void), "b")
VDECLCB(shim_askname,(void), "v")
VDECLCB(shim_get_nh_event,(void), "v")
VDECLCB(shim_exit_nhwindows,(const char *str), "vs", P2V str)
VDECLCB(shim_suspend_nhwindows,(const char *str), "vs", P2V str)
VDECLCB(shim_resume_nhwindows,(void), "v")
DECLCB(winid, shim_create_nhwindow, (int type), "ii", A2P type)
VDECLCB(shim_clear_nhwindow,(winid window), "vi", A2P window)
VDECLCB(shim_display_nhwindow,(winid window, boolean blocking), "vib", A2P window, A2P blocking)
VDECLCB(shim_destroy_nhwindow,(winid window), "vi", A2P window)
VDECLCB(shim_curs,(winid a, int x, int y), "viii", A2P a, A2P x, A2P y)
VDECLCB(shim_putstr,(winid w, int attr, const char *str), "viis", A2P w, A2P attr, P2V str)
VDECLCB(shim_display_file,(const char *name, boolean complain), "vsb", P2V name, A2P complain)
VDECLCB(shim_start_menu,(winid window, unsigned long mbehavior), "vii", A2P window, A2P mbehavior)
VDECLCB(shim_add_menu,
    (winid window, const glyph_info *glyphinfo, const ANY_P *identifier, char ch, char gch, int attr, int clr, const char *str, unsigned int itemflags),
    "vipi00iisi",
    A2P window, P2V glyphinfo, P2V identifier, A2P ch, A2P gch, A2P attr, A2P clr, P2V str, A2P itemflags)
VDECLCB(shim_end_menu,(winid window, const char *prompt), "vis", A2P window, P2V prompt)
/* XXX: shim_select_menu menu_list is an output */
DECLCB(int, shim_select_menu,(winid window, int how, MENU_ITEM_P **menu_list), "iiip", A2P window, A2P how, P2V menu_list)
DECLCB(char, shim_message_menu,(char let, int how, const char *mesg), "ciis", A2P let, A2P how, P2V mesg)
VDECLCB(shim_mark_synch,(void), "v")
VDECLCB(shim_wait_synch,(void), "v")
VDECLCB(shim_cliparound,(int x, int y), "vii", A2P x, A2P y)
VDECLCB(shim_update_positionbar,(char *posbar), "vs", P2V posbar)
VDECLCB(shim_print_glyph,(winid w, coordxy x, coordxy y, const glyph_info *glyphinfo, const glyph_info *bkglyphinfo), "vi11pp", A2P w, A2P x, A2P y, P2V glyphinfo, P2V bkglyphinfo)
VDECLCB(shim_raw_print,(const char *str), "vs", P2V str)
VDECLCB(shim_raw_print_bold,(const char *str), "vs", P2V str)
DECLCB(int, shim_nhgetch,(void), "i")
DECLCB(int, shim_nh_poskey,(coordxy *x, coordxy *y, int *mod), "ippp", P2V x, P2V y, P2V mod)
VDECLCB(shim_nhbell,(void), "v")
DECLCB(int, shim_doprev_message,(void),"iv")
DECLCB(char, shim_yn_function,(const char *query, const char *resp, char def), "css0", P2V query, P2V resp, A2P def)
VDECLCB(shim_getlin,(const char *query, char *bufp), "vsp", P2V query, P2V bufp)
DECLCB(int,shim_get_ext_cmd,(void),"iv")
VDECLCB(shim_number_pad,(int state), "vi", A2P state)
VDECLCB(shim_delay_output,(void), "v")
VDECLCB(shim_change_color,(int color, long rgb, int reverse), "viii", A2P color, A2P rgb, A2P reverse)
VDECLCB(shim_change_background,(int white_or_black), "vi", A2P white_or_black)
DECLCB(short, set_shim_font_name,(winid window_type, char *font_name),"2is", A2P window_type, P2V font_name)
DECLCB(char *,shim_get_color_string,(void),"sv")

VDECLCB(shim_preference_update, (const char *pref), "vp", P2V pref)
DECLCB(char *,shim_getmsghistory, (boolean init), "sb", A2P init)
VDECLCB(shim_putmsghistory, (const char *msg, boolean restoring_msghist), "vsb", P2V msg, A2P restoring_msghist)
VDECLCB(shim_status_init, (void), "v")
VDECLCB(shim_status_enablefield,
    (int fieldidx, const char *nm, const char *fmt, boolean enable),
    "vippb",
    A2P fieldidx, P2V nm, P2V fmt, A2P enable)
/* XXX: the second argument to shim_status_update is sometimes an integer and sometimes a pointer */
VDECLCB(shim_status_update,
    (int fldidx, genericptr_t ptr, int chg, int percent, int color, unsigned long *colormasks),
    "vipiiip",
    A2P fldidx, P2V ptr, A2P chg, A2P percent, A2P color, P2V colormasks)
#ifdef __EMSCRIPTEN__
/* XXX: calling repopulate_perminvent() from shim_update_inventory() causes reentrancy that breaks emscripten Asyncify */
/* this should be fine since according to windows.doc, the only purpose of shim_update_inventory() is to call repopulate_perminvent() */
/* ClayHack: also say when the list has been turned off, and when #perminv
   asks for it (a1 is then not zero) */
extern void clay_emit(int, int, int, int);
void shim_update_inventory(int a1) {
    if(iflags.perm_invent) {
        repopulate_perminvent();
    }
    clay_emit('i', iflags.perm_invent ? 1 : 0, a1, 0);
}

void shim_player_selection() {
    boolean do_genl_player_setup = shim_player_selection_or_tty();
    if (do_genl_player_setup) {
        genl_player_setup(80);
    }
}

win_request_info *
shim_ctrl_nhwindow(
    winid window UNUSED,
    int request UNUSED,
    win_request_info *wri UNUSED) {
    return (win_request_info *) 0;
}
#else /* !__EMSCRIPTEN__ */
VDECLCB(shim_player_selection, (void), "v")
VDECLCB(shim_update_inventory,(int a1 UNUSED), "vi", A2P a1)
DECLCB(win_request_info *, shim_ctrl_nhwindow,
    (winid window, int request, win_request_info *wri),
    "viip",
    A2P window, A2P request, P2V wri)
#endif

#ifdef __EMSCRIPTEN__
/*
 * ClayHack events.  These are plain synchronous calls to JavaScript, so they
 * need no Asyncify unwinding.  kind: 'c' cell, 'a' attack, 'd' death.
 */
EM_JS(void, clay_emit, (int kind, int a, int b, int c), {
    if (globalThis.clayEvent)
        globalThis.clayEvent(String.fromCharCode(kind), a, b, c);
})

/* id of a creature if the hero can perceive it, else 0; the hero is 1 */
static int
clay_id(struct monst *mon)
{
    if (!mon)
        return 0;
    if (mon == &gy.youmonst)
        return 1;
    if (Hallucination || !canspotmon(mon))
        return 0;
    return (int) mon->m_id;
}

extern glyph_map glyphmap[MAX_GLYPH]; /* display.c */

/*
 * Whoever stands on a square hides what lies there, but NetHack notes it down
 * all the same: 'o' the glyph the hero remembers there, its colour (and 16 for
 * a pile, and above that the square: x, then y from the 13th bit), the
 * player's own colour for it.  The glyph is -1 inside a monster, and under a
 * mimic, where what is noted down is only what it pretends to be.
 */
static void
clay_feet(coordxy x, coordxy y)
{
    struct monst *mon = u_at(x, y) ? 0 : m_at(x, y);
    int glyph = levl[x][y].glyph, at = (x << 5) | (y << 12);

    if (u.uswallow || (mon && M_AP_TYPE(mon) == M_AP_OBJECT)
        || glyph < 0 || glyph >= MAX_GLYPH)
        clay_emit('o', -1, at, 0);
    else
        clay_emit('o', glyph,
                  glyphmap[glyph].sym.color
                      | ((glyphmap[glyph].glyphflags & MG_OBJPILE) ? 16 : 0)
                      | at,
                  (int) glyphmap[glyph].customcolor);
}

/* called just before a map square is drawn */
void
clay_cell(coordxy x, coordxy y, int glyph)
{
    struct monst *mon;
    int id = 0;

    /* swallowed: the square may show the hero, or whoever has just closed
       over them */
    if (u_at(x, y)
        && !(u.uswallow && u.ustuck && glyph_is_monster(glyph)
             && glyph_to_mon(glyph) == monsndx(u.ustuck->data))) {
        id = 1;
    } else if (glyph_is_monster(glyph) && (mon = m_at(x, y)) != 0
               /* a long worm's tail shares its head's id, so skip it */
               && mon->mx == x && mon->my == y) {
        id = clay_id(mon);
    }
    if (id == 1 || glyph_is_monster(glyph))
        clay_feet(x, y);
    clay_emit('c', x, y, id);
}

void
clay_attack(struct monst *magr, struct monst *mdef, boolean hit)
{
    int aid = clay_id(magr), did = clay_id(mdef);

    if (aid <= 1 && did <= 1 && aid == did)
        return;
    flush_screen(1); /* show both where they stand before they fight */
    clay_emit('a', aid, did, hit ? 1 : 0);
}

void
clay_death(struct monst *mon)
{
    int id = clay_id(mon);

    if (id)
        clay_emit('d', id, 0, 0);
}

/*
 * Called just before the hero takes this off the floor by hand: 'p' its glyph,
 * then its colour and square and the player's own colour for it, as in
 * clay_feet().  While hallucinating it is whatever was seen to lie there, so
 * that nothing is made up here.
 */
void
clay_pickup(struct obj *obj)
{
    coordxy x = obj->ox, y = obj->oy;
    int glyph = Hallucination ? levl[x][y].glyph
                              : obj_to_glyph(obj, newsym_rn2);

    flush_screen(1); /* show the hero there, and it with them, first */
    if (glyph < 0 || glyph >= MAX_GLYPH)
        return;
    clay_emit('p', glyph,
              glyphmap[glyph].sym.color | (x << 5) | (y << 12),
              (int) glyphmap[glyph].customcolor);
}

/* called as somebody lets go of what they throw or shoot: 'w' who, and
   whether they shoot it with what is in their hands */
void
clay_throw(struct monst *mon)
{
    int id = clay_id(mon);

    if (!id || u.uswallow)
        return;
    flush_screen(1); /* what they threw before this has landed */
    clay_emit('w', id, gm.m_shot.s ? 1 : 0, 0);
}

/*
 * Something thrown, shot or kicked has hit a creature, or anything at all is
 * about to come apart on a square the hero can see: 'm' its glyph, colour and
 * square, as in clay_pickup(), and above those whether it breaks (17th bit)
 * and whether the hero has just thrown it (18th), and the player's own colour
 * for it.  Then 'M', the creature that it hit.  While hallucinating the glyph
 * is -1: it is whatever was seen in the air.
 */
void
clay_missile(struct obj *obj, struct monst *mdef, coordxy x, coordxy y,
             boolean broke)
{
    int glyph = Hallucination ? -1 : obj_to_glyph(obj, newsym_rn2),
        color = 0, custom = 0;

    if (u.uswallow || Blind || !cansee(x, y) || glyph >= MAX_GLYPH)
        return;
    flush_screen(1); /* it has come this far */
    if (glyph >= 0) {
        color = glyphmap[glyph].sym.color;
        custom = (int) glyphmap[glyph].customcolor;
    }
    clay_emit('m', glyph,
              color | (x << 5) | (y << 12) | (broke ? 1 << 17 : 0)
                  | ((obj == gt.thrownobj && !svc.context.mon_moving)
                     ? 1 << 18 : 0),
              custom);
    if (mdef)
        clay_emit('M', clay_id(mdef), 0, 0);
}

/* how the characters of the symbol set in use are to be read: enum symset_handling_types */
EMSCRIPTEN_KEEPALIVE int
clay_handling(void)
{
    return (int) gs.symset[gc.currentgraphics].handling;
}

/*
 * What the hero is wearing and looks like: 'g' slot, value, colour (and above
 * its four bits, the player's own colour for it).  Called
 * from JavaScript while NetHack waits for a command.  Slots are in the order
 * below, then the shape the hero is in, the steed, some flags, and which level
 * this is: its place in NetHack's ledger, and whether the hero sees only what
 * is right around them, so that the map drawn is not the level's.
 */
EMSCRIPTEN_KEEPALIVE void
clay_gear(void)
{
    struct obj *worn[] = { uwep, uarms, uarmc, uarm, uarmu, uarmh, uarmg,
                           uarmf, uswapwep, ublindf };
    struct trap *t = u.uswallow ? 0 : t_at(u.ux, u.uy);
    coordxy x, y;
    int i;

    /* the hero covers a trap that has been found, so say what is there */
    if (t && t->tseen && !Hallucination) {
        i = trap_to_defsym(t->ttyp);
        clay_emit('u', u.ux, u.uy, i | (defsyms[i].color << 8));
    } else if (!u.uswallow && !Blind
               && levl[u.ux][u.uy].typ >= POOL
               && levl[u.ux][u.uy].typ != CORR
               && levl[u.ux][u.uy].typ != ROOM
               && glyph_is_cmap(back_to_glyph(u.ux, u.uy))) {
        /* nor has the map said what this is, when a game is taken up again
           or the hero is under water; plain floor needs no saying */
        i = back_to_glyph(u.ux, u.uy);
        clay_emit('u', u.ux, u.uy,
                  glyph_to_cmap(i) | (glyphmap[i].sym.color << 8));
    } else {
        clay_emit('u', u.ux, u.uy, -1);
    }
    /* things are dropped, taken and eaten under those who stand still, and
       then their squares are not drawn again */
    clay_feet(u.ux, u.uy);
    if (!u.uswallow)
        for (x = 1; x < COLNO; x++)
            for (y = 0; y < ROWNO; y++)
                if (!u_at(x, y) && glyph_is_monster(glyph_at(x, y)))
                    clay_feet(x, y);
    for (i = 0; i < (int) SIZE(worn); i++)
        clay_emit('g', i, worn[i] ? (int) worn[i]->otyp : -1,
                  worn[i] ? (int) (objects[worn[i]->otyp].oc_color
                                   | (glyphmap[objnum_to_glyph(worn[i]->otyp)]
                                          .customcolor << 4))
                          : 0);
    clay_emit('g', 20, (int) u.umonnum, Upolyd ? 1 : 0);
    clay_emit('g', 21, u.usteed ? (int) monsndx(u.usteed->data) : -1, 0);
    clay_emit('g', 22, (Invis ? 1 : 0) | (Levitation ? 2 : 0)
              | (Flying ? 4 : 0) | (Underwater ? 8 : 0) | (Blind ? 16 : 0)
              | (Hallucination ? 32 : 0) | (u.utrap ? 64 : 0)
              | (Upolyd ? 128 : 0), 0);
    clay_emit('g', 23, (int) ledger_no(&u.uz),
              (u.uswallow || (Underwater && !Is_waterlevel(&u.uz))) ? 1 : 0);
}

/*
 * Which level the map is of, asked for as it is cleared: its place in
 * NetHack's ledger, and above its eight bits the kind of wall it is built
 * with, in the order of enum level_walls (include/display.h).  A wall says
 * this too, but there may be none in sight where the hero arrives.  0 while
 * there is no level yet.
 */
EMSCRIPTEN_KEEPALIVE int
clay_level(void)
{
    int walls;

    if (!u.uz.dlevel)
        return 0;
    walls = In_mines(&u.uz) ? mines_walls
            : In_hell(&u.uz) ? gehennom_walls
              : Is_knox(&u.uz) ? knox_walls
                : In_sokoban(&u.uz) ? sokoban_walls
                  : main_walls;
    return (int) ledger_no(&u.uz) | (walls << 8);
}

/*
 * What the hero could fire or throw, for the belt: its letter, what it is, its
 * colour (as in clay_gear()), how it stands, and its name as the inventory has
 * it.  Called from JavaScript while NetHack waits for a command.  These are
 * the things that #fire would ready by itself, whatever is readied already,
 * and ammunition of every kind; other things can be thrown too, but nobody
 * means to.  Only what the hero knows is told, and looking teaches nothing.
 */
EM_JS(void, clay_shot, (int invlet, int otyp, int color, int how, int many,
                        const char *name), {
    if (globalThis.clayShot)
        globalThis.clayShot(String.fromCharCode(invlet), otyp, color, how, many,
                            UTF8ToString(name));
})

EMSCRIPTEN_KEEPALIVE void
clay_shots(void)
{
    struct obj *obj, *bow;
    int how;
    boolean stone;

    for (obj = gi.invent; obj; obj = obj->nobj) {
        if (obj != uquiver) {
            if (!obj->dknown || (obj->owornmask & (W_ARMOR | W_ACCESSORY)))
                continue;
            stone = (obj->otyp == ROCK
                     || (objects[obj->otyp].oc_name_known
                         && (obj->otyp == FLINT
                             || (obj->oclass == GEM_CLASS
                                 && objects[obj->otyp].oc_material
                                    == GLASS))));
            if (!stone && (obj->oclass != WEAPON_CLASS
                           || !(is_ammo(obj) || throwing_weapon(obj))))
                continue;
        }
        how = (obj == uquiver ? 1 : 0) | (obj == uwep ? 2 : 0)
              | (obj == uswapwep ? 4 : 0) | (is_ammo(obj) ? 8 : 0);
        if (is_ammo(obj)) {
            /* 16: what shoots it is in hand; 32: #fire will take it out */
            if (ammo_and_launcher(obj, uwep))
                how |= 16;
            else if (iflags.fireassist)
                for (bow = gi.invent; bow; bow = bow->nobj)
                    if (ammo_and_launcher(obj, bow)
                        && !(bow->cursed && bow->bknown))
                        how |= 32;
        }
        /* 64: #fire would throw what is in hand and not this, as in dofire() */
        if (is_ammo(obj) && uwep
            && (uwep->otyp == AKLYS || uwep->otyp == BOOMERANG
                || (is_art(uwep, ART_MJOLLNIR) && Role_if(PM_VALKYRIE)
                    && ACURR(A_STR) >= STR19(25))))
            how |= 64;
        ++gd.distantname; /* or doname() would count as a closer look */
        clay_shot(obj->invlet, obj->otyp,
                  objects[obj->otyp].oc_color
                      | (glyphmap[objnum_to_glyph(obj->otyp)].customcolor
                         << 4),
                  how, (int) obj->quan, doname(obj));
        --gd.distantname;
    }
}

/*
 * Write the game so far into the level files, as NetHack does on arriving at
 * a new level, so that recover_savefile() can pick it up if the tab is closed.
 */
EMSCRIPTEN_KEEPALIVE int
clay_checkpoint(void)
{
    boolean was = flags.ins_chkpt;

    if (!program_state.something_worth_saving || program_state.gameover
        || program_state.saving)
        return 0;
    EM_ASM({ globalThis.clayQuiet = true; });
    flags.ins_chkpt = TRUE;
    save_currentstate();
    flags.ins_chkpt = was;
    EM_ASM({ globalThis.clayQuiet = false; });
    return 1;
}

/*
 * Levels that can be built again.
 *
 * Every game has a number of its own.  With that, its place in the dungeon,
 * and a handful of facts about the hero who first sets foot on it, a level
 * always comes out the same, whatever else happened before.  clay_arrive() is
 * called as a new level is about to be made (but not for one that is left by
 * somebody who died there).  It tells the browser those facts: 'l' which level
 * this is, then 'f' for each fact there is about it.  The browser then answers
 * the next two questions for a seed from the number and the place.  As soon as
 * the level is there the dice are thrown afresh, so nobody can foretell more
 * of the game than they ever could.
 *
 * To see a level again, start a game with the same number, tell clay_be() the
 * facts, and call clay_build() while it waits for a command.
 */
enum clay_facts {
    CLAY_XL = 0,      /* the hero's level of experience */
    CLAY_RECORD = 1,  /* alignment */
    CLAY_ABUSE = 2,
    CLAY_LUCK = 3,
    CLAY_ALIGN = 4,   /* which way the hero leans at the moment */
    CLAY_WORLD = 5,   /* 1: no time has passed yet, 2: a shop has stocked the
                         novel, 4: the hero has the Amulet, 8: shapechangers
                         have to look like themselves, 16: the hero annoys
                         everybody, 32: the hero sees invisible things,
                         64: the hero has been to the middle of the quest,
                         128: the way to the sanctum is open */
    CLAY_FORT = 6,    /* the level with the way into Fort Ludios, once there
                         is one */
    CLAY_DEEPEST = 7, /* how deep the hero has been; only asked with the
                         Amulet */
    CLAY_BORN = 8,    /* the second at which the game began */
    CLAY_ARTIFACT = 9, /* one that is in the world already */
    CLAY_GONE = 10,   /* a kind there are no more of: twice its number, and one
                         more if it was genocided */
    CLAY_LEFT = 11,   /* a kind there can only be a few more of, like the
                         nazgul: 32 times its number, and how many */
    CLAY_RULES = 12   /* whose rules to build by, see clay_rules */
};

/*
 * A link somebody has shared holds the number of their game and those facts,
 * not the levels, and has to go on working when the way levels are made is no
 * longer what it was.  So whoever changes that raises CLAY_RULES_NOW, and
 * keeps the old way next to the new one: if (clay_rules < 2) ... else ...
 * Only clay_build() ever sets this to anything but the latest.
 */
#define CLAY_RULES_NOW 1
int clay_rules = CLAY_RULES_NOW;
static coordxy clay_ux, clay_uy;

extern int clay_artifact(int, int); /* artifact.c */

/* the end of the way into Fort Ludios that is not in the fort */
static d_level *
clay_fort(void)
{
    branch *br = dungeon_branch("Fort Ludios");

    return on_level(&knox_level, &br->end1) ? &br->end2 : &br->end1;
}

void
clay_arrive(void)
{
    int i, v;
    d_level *fort = clay_fort();
    boolean gone;

    clay_emit('l', (int) ledger_no(&u.uz), 0, 0);
    clay_emit('f', CLAY_XL, u.ulevel, 0);
    clay_emit('f', CLAY_RECORD, (int) u.ualign.record, 0);
    clay_emit('f', CLAY_ABUSE, (int) u.ualign.abuse, 0);
    clay_emit('f', CLAY_LUCK, (int) Luck, 0);
    clay_emit('f', CLAY_ALIGN, (int) u.ualign.type, 0);
    clay_emit('f', CLAY_WORLD, (svm.moves <= 1 ? 1 : 0)
              | (svc.context.tribute.bookstock ? 2 : 0)
              | (u.uhave.amulet ? 4 : 0)
              | (Protection_from_shape_changers ? 8 : 0)
              | (EAggravate_monster ? 16 : 0)
              | (See_invisible ? 32 : 0)
              | (dunlev_reached(&qlocate_level) >= qlocate_level.dlevel
                 ? 64 : 0)
              | (u.uevent.invoked ? 128 : 0), 0);
    clay_emit('f', CLAY_FORT,
              fort->dnum < svn.n_dgns ? (int) ledger_no(fort) : 0, 0);
    clay_emit('f', CLAY_DEEPEST,
              u.uhave.amulet ? (int) deepest_lev_reached(FALSE) : 0, 0);
    clay_emit('f', CLAY_BORN, (int) ubirthday, 0);
    for (i = 1; (v = clay_artifact(i, -1)) >= 0; i++)
        if (v)
            clay_emit('f', CLAY_ARTIFACT, i, 0);
    for (i = LOW_PM; i < NUMMONS; i++) {
        gone = (svm.mvitals[i].mvflags & G_GONE) != 0;
        if (gone)
            clay_emit('f', CLAY_GONE, 2 * i
                      + ((svm.mvitals[i].mvflags & G_GENOD) ? 1 : 0), 0);
        v = mbirth_limit(i) - (int) svm.mvitals[i].born;
        if (!gone && svm.mvitals[i].born && v < 32)
            clay_emit('f', CLAY_LEFT, 32 * i + max(v, 0), 0);
    }

    /* what the rooms with themes remember is only how they shuffled their
       cards when they were first asked for; let every level do that anew */
    free_luathemes(all_themes);
    /* nor may it matter where the hero stood on the level before */
    clay_ux = u.ux, clay_uy = u.uy;
    u.ux = u.uy = 0;
    reseed_random(rn2);
    reseed_random(rn2_on_display_rng);
}

/* A name off the list of high scores, which is not the same for everybody:
   what is thrown for it is kept from having any bearing on what comes next. */
int
clay_fork(void)
{
    return gi.in_mklev ? rn2(0x7fffffff) : -1;
}

void
clay_join(int next)
{
    if (next >= 0)
        init_isaac64((unsigned long) next, rn2);
}

EM_JS(int, clay_curious, (void), { return globalThis.clayCurious ? 1 : 0; })
EM_JS(void, clay_called, (const char *name), {
    globalThis.clayCurious(UTF8ToString(name));
})

/*
 * The level is there.  When it is being built again (or tested), tell all that
 * there is to see of it: its name, 'q' every square, 't' the traps, 'T' the
 * top one of the things that lie on each square, 'C' the creatures.  Squares
 * are x, then y from the 8th bit.
 */
void
clay_arrived(void)
{
    char buf[BUFSZ];
    coordxy x, y;
    int glyph;
    long dizzy = HHallucination;
    uchar seen;
    struct trap *t;
    struct monst *mon;

    u.ux = clay_ux, u.uy = clay_uy;
    if (!clay_curious())
        return;
    (void) describe_level(buf, 0);
    clay_called(buf);
    HHallucination = 0L; /* as things are, not as the hero would see them */
    for (y = 0; y < ROWNO; y++)
        for (x = 1; x < COLNO; x++) {
            /* a wall that nobody has seen would be drawn as stone */
            seen = levl[x][y].seenv;
            levl[x][y].seenv = SVALL;
            glyph = back_to_glyph(x, y);
            levl[x][y].seenv = seen;
            clay_emit('q', x | (y << 7), glyph,
                      glyph_is_cmap(glyph) ? glyph_to_cmap(glyph) : S_stone);
            if (OBJ_AT(x, y))
                clay_emit('T', x | (y << 7),
                          obj_to_glyph(svl.level.objects[x][y], newsym_rn2),
                          0);
        }
    for (t = gf.ftrap; t; t = t->ntrap)
        clay_emit('t', t->tx | (t->ty << 7), trap_to_defsym(t->ttyp), 0);
    for (mon = fmon; mon; mon = mon->nmon)
        if (!DEADMONSTER(mon))
            clay_emit('C', mon->mx | (mon->my << 7), (int) monsndx(mon->data),
                      0);
    HHallucination = dizzy;
}

/* The facts of the level that is to be built next, one by one.  The first has to
   be what < 0: it leaves the level the hero is on, and everything on it, for
   good, and forgets the facts that are lists. */
EMSCRIPTEN_KEEPALIVE void
clay_be(int what, int v)
{
    int i;
    branch *br;
    d_level *fort;

    switch (what) {
    case CLAY_XL:
        u.ulevel = v;
        break;
    case CLAY_RECORD:
        u.ualign.record = v;
        break;
    case CLAY_ABUSE:
        u.ualign.abuse = (unsigned) v;
        adj_erinys(u.ualign.abuse);
        break;
    case CLAY_LUCK:
        u.moreluck = 0;
        u.uluck = v;
        break;
    case CLAY_ALIGN:
        u.ualign.type = (aligntyp) v;
        break;
    case CLAY_WORLD:
        svm.moves = (v & 1) ? 1L : 2L;
        svc.context.tribute.bookstock = (v & 2) ? 1 : 0;
        u.uhave.amulet = (v & 4) ? 1 : 0;
        HProtection_from_shape_changers = (v & 8) ? FROMOUTSIDE : 0L;
        EProtection_from_shape_changers = 0L;
        EAggravate_monster = (v & 16) ? W_RINGL : 0L;
        HSee_invisible = (v & 32) ? FROMOUTSIDE : 0L;
        ESee_invisible = 0L;
        svd.dungeons[qlocate_level.dnum].dunlev_ureached
            = (v & 64) ? qlocate_level.dlevel : 0;
        u.uevent.invoked = (v & 128) ? 1 : 0;
        break;
    case CLAY_FORT:
        br = dungeon_branch("Fort Ludios");
        fort = clay_fort();
        if (v)
            fort->dnum = ledger_to_dnum((xint16) v),
            fort->dlevel = ledger_to_dlev((xint16) v);
        else
            fort->dnum = svn.n_dgns, fort->dlevel = 0;
        insert_branch(br, TRUE);
        break;
    case CLAY_DEEPEST:
        for (i = 0; i < svn.n_dgns; i++)
            if (i != qlocate_level.dnum)
                svd.dungeons[i].dunlev_ureached = 0;
        /* the main dungeon goes on below its last level here, but only a
           depth is ever made of this */
        svd.dungeons[0].dunlev_ureached = v;
        break;
    case CLAY_BORN:
        ubirthday = (time_t) v;
        break;
    case CLAY_ARTIFACT:
        (void) clay_artifact(v, 1);
        break;
    case CLAY_GONE:
        if (v / 2 >= LOW_PM && v / 2 < NUMMONS)
            svm.mvitals[v / 2].mvflags |= (v & 1) ? G_GENOD : G_EXTINCT;
        break;
    case CLAY_LEFT:
        if (v / 32 >= LOW_PM && v / 32 < NUMMONS)
            svm.mvitals[v / 32].born = mbirth_limit(v / 32) - v % 32;
        break;
    case CLAY_RULES:
        clay_rules = v;
        break;
    default:
        /* this counts the creatures there as never born, so it comes first */
        EM_ASM({ globalThis.clayQuiet = true; });
        makemap_prepost(TRUE, FALSE);
        EM_ASM({ globalThis.clayQuiet = false; });
        for (i = 1; clay_artifact(i, 0) >= 0; i++)
            continue;
        for (i = LOW_PM; i < NUMMONS; i++) {
            svm.mvitals[i].mvflags = mons[i].geno & G_NOCORPSE;
            svm.mvitals[i].born = 0;
        }
        break;
    }
}

/*
 * Make this level by the facts that clay_be() has been told.  The game cannot
 * go on after this: it is only for looking.
 */
EMSCRIPTEN_KEEPALIVE void
clay_build(int ledger)
{
    d_level lev;

    EM_ASM({ globalThis.clayQuiet = true; });
    lev.dnum = ledger_to_dnum((xint16) ledger);
    lev.dlevel = ledger_to_dlev((xint16) ledger);
    stairway_free_all();
    assign_level(&u.uz, &lev);
    mklev();
    EM_ASM({ globalThis.clayQuiet = false; });
}

/* The number behind a '#' answered to a yes-or-no question about a stack. */
EMSCRIPTEN_KEEPALIVE void
clay_count(int n)
{
    yn_number = (long) n;
}

/* What the right mouse button does: list what can be done there, or look. */
EMSCRIPTEN_KEEPALIVE void
clay_right_click(int menu)
{
    (void) bind_mousebtn(2, menu ? "therecmdmenu" : "clicklook");
}

#ifdef SND_LIB_CLAY
/* A sound library that hands everything to the browser: 's' sound effect,
   'n' an instrument (its notes follow in 'N', one at a time), 'v' an
   achievement. */
static void
clay_soundeffect(char *desc UNUSED, int32_t seid, int32_t volume)
{
    clay_emit('s', (int) seid, (int) volume, 0);
}

static void
clay_playnotes(int32_t instrument, const char *str, int32_t volume)
{
    clay_emit('n', (int) instrument, (int) volume, 0);
    while (str && *str)
        clay_emit('N', (int) *str++, 0, 0);
}

static void
clay_achievement(schar ach1, schar ach2, int32_t repeat)
{
    clay_emit('v', (int) ach1, (int) ach2, (int) repeat);
}

struct sound_procs clay_procs = {
    SOUNDID(clay),
    SOUND_TRIGGER_HEROMUSIC | SOUND_TRIGGER_ACHIEVEMENTS
        | SOUND_TRIGGER_SOUNDEFFECTS,
    (void (*)(void)) 0,
    (void (*)(const char *)) 0,
    clay_achievement,
    clay_soundeffect,
    clay_playnotes,
    (void (*)(char *, int32_t, int32_t)) 0,
    (void (*)(int32_t, int32_t, int32_t)) 0,
    (void (*)(char *, int32_t, int32_t, int32_t, int32_t)) 0,
};
#endif /* SND_LIB_CLAY */
#endif /* __EMSCRIPTEN__ */

/* Interface definition used in windows.c */
struct window_procs shim_procs = {
    WPID(shim),
    (0
     | WC_ASCII_MAP
     | WC_MOUSE_SUPPORT | WC_PERM_INVENT
     | WC_COLOR | WC_HILITE_PET | WC_INVERSE | WC_EIGHT_BIT_IN),
    (0
#if defined(SELECTSAVED)
     | WC2_SELECTSAVED
#endif
#if defined(STATUS_HILITES)
     | WC2_HILITE_STATUS | WC2_HITPOINTBAR | WC2_FLUSH_STATUS
     | WC2_RESET_STATUS
#endif
     | WC2_DARKGRAY | WC2_SUPPRESS_HIST | WC2_STATUSLINES
     | WC2_U_UTF8STR | WC2_EXTRACOLORS | WC2_EXTRASTATUS),
    {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1},   /* color availability */
    shim_init_nhwindows, shim_player_selection, shim_askname, shim_get_nh_event,
    shim_exit_nhwindows, shim_suspend_nhwindows, shim_resume_nhwindows,
    shim_create_nhwindow, shim_clear_nhwindow, shim_display_nhwindow,
    shim_destroy_nhwindow, shim_curs, shim_putstr, genl_putmixed,
    shim_display_file, shim_start_menu, shim_add_menu, shim_end_menu,
    shim_select_menu, shim_message_menu, shim_mark_synch,
    shim_wait_synch,
#ifdef CLIPPING
    shim_cliparound,
#endif
#ifdef POSITIONBAR
    shim_update_positionbar,
#endif
    shim_print_glyph, shim_raw_print, shim_raw_print_bold, shim_nhgetch,
    shim_nh_poskey, shim_nhbell, shim_doprev_message, shim_yn_function,
    shim_getlin, shim_get_ext_cmd, shim_number_pad, shim_delay_output,
#ifdef CHANGE_COLOR /* the Mac uses a palette device */
    shim_change_color,
#ifdef MAC
    shim_change_background, set_shim_font_name,
#endif
    shim_get_color_string,
#endif

    genl_outrip,
    shim_preference_update,
    shim_getmsghistory, shim_putmsghistory,
    shim_status_init,
    genl_status_finish, shim_status_enablefield,
#ifdef STATUS_HILITES
    shim_status_update,
#else
    genl_status_update,
#endif
    genl_can_suspend_yes,
    shim_update_inventory,
    shim_ctrl_nhwindow,
};

#ifdef __EMSCRIPTEN__
/* convert the C callback to a JavaScript callback */
EM_JS(void, local_callback, (const char *cb_name, const char *shim_name, void *ret_ptr, const char *fmt_str, void *args), {
    // ClayHack: a checkpoint is written while a command is being waited for, and must not disturb that
    if (globalThis.clayQuiet) return;
    // Asyncify.handleAsync() is the more logical choice here; however, the stack unrolling in Asyncify is performed by
    // function call analysis during compilation. Since we are using an indirect callback (cb_name), it can't predict the stack
    // unrolling and it crashes. Thus we use Asyncify.handleSleep() and wakeUp() to make sure that async doesn't break
    // Asyncify. For details, see: https://emscripten.org/docs/porting/asyncify.html#optimizing
    Asyncify.handleSleep(wakeUp => {
        // convert callback arguments to proper JavaScript variadic arguments
        let name = UTF8ToString(shim_name);
        let fmt = UTF8ToString(fmt_str);
        let cbName = UTF8ToString(cb_name);
        // console.log("local_callback:", cbName, fmt, name);

        // get pointer / type conversion helpers
        let getPointerValue = globalThis.nethackGlobal.helpers.getPointerValue;
        let setPointerValue = globalThis.nethackGlobal.helpers.setPointerValue;

        reentryMutexLock(name);

        let argTypes = fmt.split("");
        let retType = argTypes.shift();

        // build array of JavaScript args from WASM parameters
        let jsArgs = [];
        for (let i = 0; i < argTypes.length; i++) {
            let ptr = args + (4*i);
            let val = getArg(name, ptr, argTypes[i]);
            jsArgs.push(val);
        }

        // do the callback
        let userCallback = globalThis[cbName];
        // ClayHack: a callback may answer at once, which skips the costly stack
        // unwinding, or return a promise.  Errors and exits are reported.
        let finish = (retVal) => {
            // save the return value
            setPointerValue(name, ret_ptr, retType, retVal);
            reentryMutexUnlock();
            wakeUp();
        };
        let failed = (e) => {
            if (globalThis.clayError) globalThis.clayError(e, name);
            else if (e && e.name !== "ExitStatus") console.error(name, e);
        };
        let answer = userCallback.call(this, name, ... jsArgs);
        if (answer && typeof answer.then === "function") {
            answer.then(finish).catch(failed);
        } else {
            finish(answer);
        }

        function getArg(name, ptr, type) {
            return (type === "p") ? getValue(ptr, "*") : getPointerValue(name, getValue(ptr, "*"), type);
        }

        function reentryMutexLock(name) {
            globalThis.nethackGlobal = globalThis.nethackGlobal || {};
            if(globalThis.nethackGlobal.shimFunctionRunning) {
                console.error(`'${name}' attempting second call to 'local_callback' before '${globalThis.nethackGlobal.shimFunctionRunning}' has finished, will crash emscripten Asyncify. For details see: emscripten.org/docs/porting/asyncify.html#reentrancy`);
            }
            globalThis.nethackGlobal.shimFunctionRunning = name;
        }

        function reentryMutexUnlock() {
            globalThis.nethackGlobal.shimFunctionRunning = null;
        }
    });
})
#endif /* __EMSCRIPTEN__ */

#endif /* SHIM_GRAPHICS */
