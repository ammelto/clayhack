/* ClayHack's debug mode: powers for the hero, a look at the whole level, and
 * a test place with one of everything.  debug/engine/build.sh includes this at
 * the end of winshim.c, in a copy of NetHack that only debug builds use.
 *
 * Nothing here is kept in a saved game.  The structures that NetHack saves are
 * as they always were, so a game of the real engine can be taken up here.
 */
#include "claydebug.h"

int clay_debug = 0;

/* ---- powers -------------------------------------------------------- */

#define LENT_POWER 200
static boolean lent[MAXSPELL + 1]; /* spells that are only lent, by FIRST_SPELL */
static int lent_power;
static boolean all_known, was_known[NUM_OBJECTS];

static boolean
castable(int otyp)
{
    return objects[otyp].oc_class == SPBOOK_CLASS && otyp != SPE_BLANK_PAPER
           && otyp != SPE_NOVEL && otyp != SPE_BOOK_OF_THE_DEAD;
}

static void
lend_spells(void)
{
    int i, otyp;

    for (otyp = FIRST_SPELL; otyp <= LAST_SPELL; otyp++) {
        if (!castable(otyp))
            continue;
        for (i = 0; i < MAXSPELL && svs.spl_book[i].sp_id != NO_SPELL; i++)
            if (svs.spl_book[i].sp_id == otyp)
                break;
        if (i == MAXSPELL)
            continue;
        if (svs.spl_book[i].sp_id == NO_SPELL) {
            svs.spl_book[i].sp_id = otyp;
            svs.spl_book[i].sp_lev = objects[otyp].oc_level;
            svs.spl_book[i].sp_know = 0;
            lent[otyp - FIRST_SPELL] = TRUE;
        }
        if (svs.spl_book[i].sp_know < 20000) /* KEEN in spell.c */
            svs.spl_book[i].sp_know = 20000;
    }
}

static void
take_spells(void)
{
    int from, to = 0;

    for (from = 0; from < MAXSPELL && svs.spl_book[from].sp_id != NO_SPELL;
         from++)
        if (!lent[svs.spl_book[from].sp_id - FIRST_SPELL])
            svs.spl_book[to++] = svs.spl_book[from];
    for (; to < from; to++) {
        svs.spl_book[to].sp_id = NO_SPELL;
        svs.spl_book[to].sp_lev = 0;
        svs.spl_book[to].sp_know = 0;
    }
    (void) memset((genericptr_t) lent, 0, sizeof lent);
}

/* In the test place everything is known for what it is, and stays so until the
   mode is off. */
static void
know_all(boolean on)
{
    int i;

    if (on == all_known)
        return;
    all_known = on;
    for (i = FIRST_OBJECT; i < NUM_OBJECTS; i++) {
        if (!OBJ_NAME(objects[i]) || objects[i].oc_class == VENOM_CLASS)
            continue;
        if (on) {
            was_known[i] = objects[i].oc_name_known;
            if (!was_known[i])
                discover_object(i, TRUE, FALSE, FALSE);
        } else if (!was_known[i] && objects[i].oc_name_known
                   && OBJ_DESCR(objects[i])) {
            objects[i].oc_name_known = 0;
            undiscover_object(i);
        }
    }
    update_inventory();
}

static void
keep_up(void)
{
    if (u.uen != u.uenmax) {
        u.uen = u.uenmax;
        disp.botl = TRUE;
    }
    if (u.uhunger < 900) {
        u.uhunger = 900;
        newuhs(FALSE);
    }
}

static void
switch_on(boolean on)
{
    if (on == !!clay_debug)
        return;
    clay_debug = on;
    if (on) {
        lend_spells();
        lent_power = max(0, LENT_POWER - u.uenmax);
        u.uenmax += lent_power;
        keep_up();
    } else {
        take_spells();
        know_all(FALSE);
        u.uenmax = max(0, u.uenmax - lent_power);
        u.uen = min(u.uen, u.uenmax);
        lent_power = 0;
    }
    encumber_msg();
    disp.botl = TRUE;
}

/* ---- the test place ------------------------------------------------- */

/*
 * A dungeon of its own, added behind all the others the first time anybody
 * goes there.  Its floors are cut into five bands of rooms, each three squares
 * deep: things or creatures at the top and at the bottom, and a way through the
 * middle.  A hallway at the left joins the bands.  All the gear comes first,
 * then the creatures, on as many floors as it takes.  It is made afresh on
 * every visit.
 */
enum { HALL_X = 2, LEFT = 4, RIGHT = 77, BANDS = 5, FLOORS = 9, MOST = 1100 };
enum { A_THING, AN_ARTIFACT, A_CREATURE };
static struct stand {
    xint8 floor, x, y, what;
    short which;
} stands[MOST];
static struct sign {
    xint8 floor, x, y; /* by the way in */
    xint8 end_floor, end_x, end_y; /* the wall it ends with, if end_x; a type
                                      with much in it goes on in the next row */
    const char *says;
} signs[256];
static int n_stands, n_signs, n_floors, first_creature;
static int place = -1; /* its dnum */
static d_level home;
static coord home_at, jump_to;
static boolean hopping, jumping;
static struct mvitals_was {
    struct mvitals all[NUMMONS];
} vitals;
static struct q_score quest;
static struct u_conduct conduct;
static align was_align;
static schar was_luck;
static boolean was_made_amulet, was_artifact[256];
static int was_wizards;

/* where the next room or stand goes */
static int at_floor, at_band, at_col;

static void
next_band(void)
{
    at_col = LEFT;
    if (++at_band == BANDS)
        at_band = 0, ++at_floor;
}

static void
open_room(const char *says)
{
    struct sign *s;

    if (at_col > RIGHT - 2)
        next_band();
    if (n_signs < (int) SIZE(signs)) {
        s = &signs[n_signs++];
        s->floor = at_floor, s->x = at_col, s->y = 4 * at_band + 2;
        s->end_x = 0, s->says = says;
    }
}

static void
set_up(int what, int which, boolean *low, int apart)
{
    struct stand *s;

    if (n_stands == MOST)
        return;
    if (at_col > RIGHT) {
        next_band();
        *low = FALSE;
    }
    s = &stands[n_stands++];
    s->floor = at_floor, s->x = at_col;
    s->y = 4 * at_band + (*low ? 3 : 1);
    s->what = what, s->which = which;
    if (*low)
        at_col += apart;
    *low = !*low;
}

/* apart: how far it is to the next one.  The wall comes right after the last. */
static void
close_room(boolean low, int apart)
{
    struct sign *s = &signs[n_signs - 1];

    at_col += low ? 1 : 1 - apart;
    s->end_floor = at_floor, s->end_y = 4 * at_band + 2;
    s->end_x = (at_col <= RIGHT) ? at_col : 0;
    at_col++;
}

static void
plan(void)
{
    static const char classes[] = {
        WEAPON_CLASS, ARMOR_CLASS, RING_CLASS, AMULET_CLASS, TOOL_CLASS,
        FOOD_CLASS, POTION_CLASS, SCROLL_CLASS, SPBOOK_CLASS, WAND_CLASS,
        COIN_CLASS, GEM_CLASS, ROCK_CLASS, BALL_CLASS, CHAIN_CLASS
    };
    int i, c;
    boolean low;

    if (n_stands)
        return;
    at_floor = 1, at_band = 0, at_col = LEFT;
    for (c = 0; c < (int) SIZE(classes); c++) {
        low = FALSE;
        open_room(def_oc_syms[(int) classes[c]].name);
        for (i = FIRST_OBJECT; i < NUM_OBJECTS; i++)
            if (objects[i].oc_class == classes[c] && OBJ_NAME(objects[i]))
                set_up(A_THING, i, &low, 1);
        close_room(low, 1);
    }
    low = FALSE;
    open_room("artifacts");
    for (i = 1; *artiname(i); i++)
        set_up(AN_ARTIFACT, i, &low, 1);
    close_room(low, 1);

    at_floor++, at_band = 0, at_col = LEFT;
    first_creature = at_floor;
    for (c = 1; c < MAXMCLASSES; c++) {
        boolean some = FALSE;

        low = FALSE;
        for (i = LOW_PM; i < NUMMONS; i++) {
            if (mons[i].mlet != c || i == PM_LONG_WORM_TAIL)
                continue;
            if (!some)
                open_room(def_monsyms[c].explain);
            some = TRUE;
            set_up(A_CREATURE, i, &low, 2);
        }
        if (some)
            close_room(low, 2);
    }
    n_floors = at_floor;
}

/* Add it to the dungeon. */
static void
found(void)
{
    int old = svn.n_dgns;
    dungeon *d, *last = &svd.dungeons[old - 1];
    branch *br;

    plan();
    if (place >= 0 || old >= MAXDUNGEON || n_floors > FLOORS)
        return;
    d = &svd.dungeons[old];
    (void) memset((genericptr_t) d, 0, sizeof *d);
    Strcpy(d->dname, "The Test Place");
    d->num_dunlevs = n_floors;
    d->entry_lev = 1;
    d->depth_start = 1;
    d->ledger_start = last->ledger_start + last->num_dunlevs;
    /* NetHack gives the way to Fort Ludios this number until it is found */
    br = dungeon_branch("Fort Ludios");
    if (br->end1.dnum == old)
        br->end1.dnum = old + 1;
    if (br->end2.dnum == old)
        br->end2.dnum = old + 1;
    svn.n_dgns = old + 1;
    place = old;
}

boolean
clay_debug_here(void)
{
    return place >= 0 && u.uz.dnum == place;
}

/* Whoever lives there stands still until the hero has made them angry. */
boolean
clay_debug_still(struct monst *mon)
{
    return clay_debug_here() && (mon->mpeaceful || mon->mtame)
           && mon != u.usteed;
}

/* What is done there, and who is made for it, has no bearing on the game. */
static void
remember(void)
{
    int i;

    (void) memcpy((genericptr_t) vitals.all, (genericptr_t) svm.mvitals,
                  sizeof vitals.all);
    quest = svq.quest_status;
    conduct = u.uconduct;
    was_align = u.ualign;
    was_luck = u.uluck;
    was_made_amulet = svc.context.made_amulet;
    was_wizards = svc.context.no_of_wizards;
    for (i = 1; i < (int) SIZE(was_artifact) && clay_artifact(i, -1) >= 0; i++)
        was_artifact[i] = clay_artifact(i, -1);
}

static void
put_back(void)
{
    int i;
    struct obj *o;

    (void) memcpy((genericptr_t) svm.mvitals, (genericptr_t) vitals.all,
                  sizeof vitals.all);
    svq.quest_status = quest;
    u.uconduct = conduct;
    u.ualign = was_align;
    u.uluck = was_luck;
    svc.context.made_amulet = was_made_amulet || u.uhave.amulet;
    svc.context.no_of_wizards = was_wizards;
    for (i = 1; i < (int) SIZE(was_artifact) && clay_artifact(i, -1) >= 0; i++)
        (void) clay_artifact(i, was_artifact[i]);
    for (o = gi.invent; o; o = o->nobj) /* but what was taken along is real */
        if (o->oartifact)
            (void) clay_artifact(o->oartifact, 1);
}

static void
lay_thing(struct stand *s)
{
    struct obj *o;
    short otyp = s->which;

    if (s->what == AN_ARTIFACT
        && !artifact_name(artiname(s->which), &otyp, FALSE))
        return;
    o = mksobj(otyp, TRUE, FALSE);
    if (s->what == AN_ARTIFACT)
        o = oname(o, artiname(s->which), ONAME_NO_FLAGS);
    if (Has_contents(o))
        delete_contents(o);
    o->blessed = o->cursed = o->otrapped = o->olocked = 0;
    if (o->oclass == WEAPON_CLASS)
        o->opoisoned = 0;
    if (o->spe < 0 && (o->oclass == WEAPON_CLASS || o->oclass == ARMOR_CLASS
                       || o->oclass == RING_CLASS || o->oclass == WAND_CLASS))
        o->spe = 0;
    o->known = o->dknown = o->bknown = o->rknown = 1;
    o->cknown = o->lknown = o->tknown = 1;
    o->owt = weight(o);
    place_object(o, s->x, s->y);
    o->otyp = otyp; /* a crysknife would be a worm tooth now */
}

static void
stand_creature(struct stand *s)
{
    struct monst *mon;

    svm.mvitals[s->which].mvflags &= ~G_GENOD;
    mon = makemon(&mons[s->which], s->x, s->y,
                  MM_NOWAIT | MM_NOCOUNTBIRTH | MM_NOGRP | MM_NOMSG
                      | MM_NOTAIL | MM_IGNOREWATER | MM_IGNORELAVA);
    if (!mon)
        return;
    mon->cham = NON_PM; /* it stays what it is, or becomes that again */
    if (mon->data != &mons[s->which])
        (void) newcham(mon, &mons[s->which], NO_NC_FLAGS);
    if (M_AP_TYPE(mon) != M_AP_NOTHING)
        seemimic(mon);
    mon->iswiz = 0;
    mon->mpeaceful = 1;
    mon->msleeping = mon->mundetected = 0;
    mon->minvis = mon->perminvis = 0;
    mon->mstrategy = 0;
    set_malign(mon);
}

/* Called as any new level is about to be made.  TRUE: it was one of these. */
boolean
clay_debug_mklev(void)
{
    int i, x, y, band, floor = u.uz.dlevel;
    coordxy ux = u.ux, uy = u.uy;
    struct rm *lev;

    if (!clay_debug_here())
        return FALSE;
    oinit();
    clear_level_structures();
    u.ux = u.uy = 0;
    for (x = 1; x <= RIGHT + 1; x++)
        for (y = 0; y < ROWNO; y++) {
            lev = &levl[x][y];
            lev->lit = 1;
            if (x == 1 || x == RIGHT + 1 || x == HALL_X + 1)
                lev->typ = VWALL;
            else
                lev->typ = ROOM;
            if (y == 0 || y == ROWNO - 1 || (y % 4 == 0 && x > HALL_X))
                lev->typ = HWALL;
        }
    for (i = 0; i < n_signs; i++)
        if (signs[i].end_floor == floor && signs[i].end_x)
            for (y = signs[i].end_y - 1; y <= signs[i].end_y + 1; y++)
                levl[signs[i].end_x][y].typ = VWALL;
    wallification(1, 0, RIGHT + 1, ROWNO - 1);
    for (band = 0; band < BANDS; band++) {
        lev = &levl[HALL_X + 1][4 * band + 2];
        lev->typ = DOOR, lev->doormask = D_NODOOR;
    }
    for (i = 0; i < n_signs; i++) {
        if (signs[i].end_floor == floor && signs[i].end_x) {
            lev = &levl[signs[i].end_x][signs[i].end_y];
            lev->typ = DOOR, lev->doormask = D_NODOOR;
        }
    }
    /* what a room is for is carved into its floor, by the way in */
    for (i = 0; i < n_signs; i++)
        if (signs[i].floor == floor)
            make_engr_at(signs[i].x, signs[i].y, signs[i].says, (char *) 0,
                         0L, ENGRAVE);
    svl.level.flags.rndmongen = 0;
    mkstairs(HALL_X, 1, 1, (struct mkroom *) 0, FALSE);
    mkstairs(HALL_X, ROWNO - 2, 0, (struct mkroom *) 0, FALSE);
    for (i = 0; i < n_stands; i++)
        if (stands[i].floor == floor) {
            if (stands[i].what == A_CREATURE)
                stand_creature(&stands[i]);
            else
                lay_thing(&stands[i]);
        }
    put_back();
    level_finalize_topology();
    u.ux = ux, u.uy = uy;
    return TRUE;
}

/* ---- getting about -------------------------------------------------- */

/* Is this the way into the test place or out of it?  Then none of what
   NetHack does between its dungeons applies. */
boolean
clay_debug_hop(d_level *to)
{
    return hopping && to->dnum != u.uz.dnum
           && (to->dnum == place || u.uz.dnum == place);
}

/* Nobody comes along, except who is ridden.  A pet waits at home: in the test
   place it would stand still, and be lost when the hero leaves. */
boolean
clay_debug_alone(struct monst *mon)
{
    return hopping && mon != u.usteed;
}

/* Where the hero comes to stand after that. */
boolean
clay_debug_spot(void)
{
    int i;

    if (!hopping)
        return FALSE;
    hopping = FALSE;
    if (clay_debug_here()) {
        u_on_newpos(HALL_X, 10);
        return TRUE;
    }
    for (i = 1; i <= n_floors; i++) {
        d_level lev;
        int ledger;

        lev.dnum = place, lev.dlevel = i;
        ledger = ledger_no(&lev);
        if (svl.level_info[ledger].flags & LFILE_EXISTS)
            delete_levelfile(ledger);
        svl.level_info[ledger].flags = 0;
    }
    put_back();
    u_on_newpos(home_at.x, home_at.y);
    return TRUE;
}

/* Straight to a square of this level, for where no way leads on foot. */
static void
leap(int x, int y)
{
    if (!isok(x, y))
        return;
    jump_to.x = x, jump_to.y = y;
    jumping = TRUE;
    assign_level(&u.utolev, &u.uz);
    u.utotype = UTOTYPE_DEFERRED;
}

/* floor: 1 the gear, 2 the creatures, 0 back to where the hero came from */
static int
hop_to(int floor)
{
    d_level to;

    if (floor) {
        found();
        if (place < 0)
            return 0;
        if (!clay_debug_here()) {
            assign_level(&home, &u.uz);
            home_at.x = u.ux, home_at.y = u.uy;
            remember();
        }
        know_all(TRUE);
        to.dnum = place;
        to.dlevel = (floor == 2) ? first_creature : 1;
        if (on_level(&to, &u.uz)) { /* there already: back to the entrance */
            leap(HALL_X, 10);
            return 1;
        }
        hopping = TRUE;
    } else {
        if (!clay_debug_here())
            return 0;
        assign_level(&to, &home);
        hopping = TRUE;
    }
    schedule_goto(&to, UTOTYPE_NONE, (char *) 0, (char *) 0);
    return 1;
}

/* deferred_goto() asks here first. */
void
clay_debug_jump(void)
{
    coord at;

    if (!jumping)
        return;
    jumping = FALSE;
    if (m_at(jump_to.x, jump_to.y)) {
        if (!enexto(&at, jump_to.x, jump_to.y, gy.youmonst.data))
            return;
        jump_to = at;
    }
    teleds(jump_to.x, jump_to.y, TELEDS_TELEPORT);
}

/* Something in the way: what is hidden is found, what is locked is not, and a
   boulder is gone. */
static void
clear_way(int x, int y)
{
    struct rm *lev;
    struct obj *rock;

    if (!isok(x, y))
        return;
    lev = &levl[x][y];
    if (lev->typ == SDOOR)
        cvt_sdoor_to_door(lev);
    else if (lev->typ == SCORR)
        lev->typ = CORR;
    if (lev->typ == DOOR) {
        if (lev->doormask & D_LOCKED)
            lev->doormask = D_CLOSED;
        lev->doormask &= ~D_TRAPPED;
    }
    while ((rock = sobj_at(BOULDER, x, y)) != 0)
        delobj(rock);
    recalc_block_point(x, y);
    newsym(x, y);
}

/* ---- seeing everything ---------------------------------------------- */

EM_JS(void, clay_told, (int x, int y, int sym, int way, int more, int obj,
                        int mon), {
    globalThis.clayTold(x, y, sym, way, more, obj, mon);
})

/* How a square can be walked on: 0 not at all, 1 it can, 2 through a door
   (never at a slant), 3 water or lava */
static int
way_of(struct rm *lev, coordxy x, coordxy y)
{
    if (lev->typ == DOOR || lev->typ == SDOOR)
        return 2;
    if (lev->typ == SCORR)
        return 1;
    if (is_pool_or_lava(x, y))
        return 3;
    return ACCESSIBLE(lev->typ) ? 1 : 0;
}

/* Every square as it is, whatever the hero knows of it.  Nothing is marked as
   seen by this.  more: 1 locked, 2 shut, 4 a boulder, 8 a trap, 16 whoever is
   there is at peace, 32 a pet, 64 hidden (a secret door or hallway) */
static void
tell_all(void)
{
    coordxy x, y;
    long dizzy = HHallucination;

    HHallucination = 0L;
    for (x = 1; x < COLNO; x++)
        for (y = 0; y < ROWNO; y++) {
            struct rm *lev = &levl[x][y];
            struct monst *mon = m_at(x, y);
            struct trap *t = t_at(x, y);
            uchar seen = lev->seenv;
            int glyph, more = 0;

            if (lev->typ == STONE && !mon && !OBJ_AT(x, y))
                continue;
            lev->seenv = SVALL;
            glyph = back_to_glyph(x, y);
            lev->seenv = seen;
            if (lev->typ == DOOR || lev->typ == SDOOR)
                more |= ((lev->doormask & D_LOCKED) ? 1 : 0)
                        | ((lev->doormask & D_CLOSED) ? 2 : 0);
            if (sobj_at(BOULDER, x, y))
                more |= 4;
            if (t)
                more |= 8;
            if (mon)
                more |= (mon->mpeaceful ? 16 : 0) | (mon->mtame ? 32 : 0);
            if (lev->typ == SDOOR || lev->typ == SCORR)
                more |= 64;
            clay_told(x, y,
                      t ? trap_to_defsym(t->ttyp)
                        : glyph_is_cmap(glyph) ? glyph_to_cmap(glyph) : S_stone,
                      way_of(lev, x, y), more,
                      OBJ_AT(x, y) ? (int) svl.level.objects[x][y]->otyp : -1,
                      mon ? (int) monsndx(mon->data) : -1);
        }
    HHallucination = dizzy;
}

/* The test place is there to be looked at: its floors are known on arrival.
   Whoever stands there is seen from anywhere, see hooks.mjs on display.c. */
static void
show_floor(void)
{
    static int shown = 0;
    int floor = clay_debug_here() ? (int) u.uz.dlevel : 0;
    struct engr *ep;
    coordxy x, y;

    if (floor == shown)
        return;
    shown = floor;
    if (!floor)
        return;
    for (x = 1; x <= RIGHT + 1; x++)
        for (y = 0; y < ROWNO; y++) {
            levl[x][y].seenv = SVALL;
            levl[x][y].waslit = 1;
            map_background(x, y, 0);
            if ((ep = engr_at(x, y)) != 0) {
                ep->erevealed = 1;
                map_engraving(ep, 0);
            }
            if (OBJ_AT(x, y))
                map_object(svl.level.objects[x][y], 0);
            newsym(x, y);
        }
}

/* ---- what the page can ask for -------------------------------------- */

enum { ASK_NOTHING, ASK_SWITCH, ASK_GO, ASK_LEAP, ASK_CLEAR, ASK_TELL,
       ASK_WHERE };
static int asked, asked_a, asked_b;

/* Called while NetHack sleeps and waits for a command.  Whatever could write
   or draw must not be done here, since the page would be called a second time
   before it has answered the first.  So it is only noted, and done as soon as
   the page has answered: see clay_debug_turn(). */
EMSCRIPTEN_KEEPALIVE int
clay_debug_do(int what, int a, int b)
{
    if (what == ASK_TELL)
        tell_all();
    else if (what == ASK_WHERE)
        return clay_debug_here() ? (int) u.uz.dlevel : 0;
    else
        asked = what, asked_a = a, asked_b = b;
    return 1;
}

/* Called by moveloop_core() each time before a command is wanted. */
void
clay_debug_turn(void)
{
    int what = asked;

    asked = ASK_NOTHING;
    if (what == ASK_SWITCH)
        switch_on(asked_a ? TRUE : FALSE);
    if (!clay_debug)
        return;
    if (what == ASK_GO && !hop_to(asked_a))
        pline(asked_a ? "There is no room for the test place."
                      : "You are not in the test place.");
    else if (what == ASK_LEAP)
        leap(asked_a, asked_b);
    else if (what == ASK_CLEAR)
        clear_way(asked_a, asked_b);
    if (what != ASK_NOTHING && u.utotype)
        deferred_goto();
    show_floor();
    keep_up();
}
