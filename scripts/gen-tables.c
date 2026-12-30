/* Prints NetHack's own monster, object and terrain tables as JSON.
 * Linked against the engine's monst.o, objects.o and drawing.o, so the names
 * can never drift from the build they describe. */
#include "hack.h"

extern void monst_globals_init(void);
extern void objects_globals_init(void);

static const struct { int idx; const char *name; int pad; } syms[] = {
#define DUMP_ENUMS_PCHAR
#include "defsym.h"
#undef DUMP_ENUMS_PCHAR
};

static void
str(const char *s)
{
    putchar('"');
    for (; s && *s; s++) {
        if (*s == '"' || *s == '\\')
            putchar('\\');
        putchar(*s);
    }
    putchar('"');
}

/* What a glyph stands for, and which monster, object or symbol it is. */
static int
kind_of(int g, int *idx)
{
#define R(OFF, N, K) \
    if (g >= (OFF) && g < (OFF) + (N)) { *idx = g - (OFF); return K; }
    R(GLYPH_MON_MALE_OFF, NUMMONS, 1)
    R(GLYPH_MON_FEM_OFF, NUMMONS, 1)
    R(GLYPH_PET_MALE_OFF, NUMMONS, 2)
    R(GLYPH_PET_FEM_OFF, NUMMONS, 2)
    R(GLYPH_DETECT_MALE_OFF, NUMMONS, 3)
    R(GLYPH_DETECT_FEM_OFF, NUMMONS, 3)
    R(GLYPH_RIDDEN_MALE_OFF, NUMMONS, 4)
    R(GLYPH_RIDDEN_FEM_OFF, NUMMONS, 4)
    R(GLYPH_BODY_OFF, NUMMONS, 5)
    R(GLYPH_BODY_PILETOP_OFF, NUMMONS, 5)
    R(GLYPH_STATUE_MALE_OFF, NUMMONS, 6)
    R(GLYPH_STATUE_FEM_OFF, NUMMONS, 6)
    R(GLYPH_STATUE_MALE_PILETOP_OFF, NUMMONS, 6)
    R(GLYPH_STATUE_FEM_PILETOP_OFF, NUMMONS, 6)
    R(GLYPH_OBJ_OFF, NUM_OBJECTS, 7)
    R(GLYPH_OBJ_PILETOP_OFF, NUM_OBJECTS, 7)
    R(GLYPH_INVIS_OFF, 1, 8)
    R(GLYPH_WARNING_OFF, WARNCOUNT, 9)
    R(GLYPH_SWALLOW_OFF, NUMMONS << 3, 10)
    R(GLYPH_UNEXPLORED_OFF, 1, 11)
    R(GLYPH_NOTHING_OFF, 1, 12)
    *idx = 0;
    return 0; /* terrain and effects: the symbol index says which */
}

#define SEFFECTS_AUTOMAP
static const struct { int id; const char *name; } sounds[] = {
#include "seffects.h"
};
#undef SEFFECTS_AUTOMAP

/* How a creature gets about: 0 it flies or floats, 1 on feet, 2 on its belly. */
static int
gait_of(const struct permonst *p)
{
    return (is_flyer(p) || is_floater(p)) ? 0
           : (slithy(p) || nolimbs(p)) ? 2 : 1;
}

/* Whether the player may not be able to tell two things apart: they have the
 * same description, or NetHack deals out the descriptions of their kind anew
 * for each game (obj_shuffle_range in o_init.c; what else is dealt out there
 * all weighs the same). */
static int
alike(int i, int j)
{
    static const int dealt[][2] = {
        { HELMET, HELM_OF_TELEPATHY },
        { LEATHER_GLOVES, GAUNTLETS_OF_DEXTERITY },
        { CLOAK_OF_PROTECTION, CLOAK_OF_DISPLACEMENT },
        { SPEED_BOOTS, LEVITATION_BOOTS },
    };
    int k;

    for (k = 0; k < (int) SIZE(dealt); k++)
        if (i >= dealt[k][0] && i <= dealt[k][1]
            && j >= dealt[k][0] && j <= dealt[k][1])
            return 1;
    return i == j
           || (objects[i].oc_class == objects[j].oc_class
               && obj_descr[i].oc_descr && obj_descr[j].oc_descr
               && !strcmp(obj_descr[i].oc_descr, obj_descr[j].oc_descr));
}

/* How hard a thing comes down: its weight, or a quarter of that if it is made
 * of something soft. Things that look alike count as the lightest of them, or
 * a loadstone would give itself away. */
static int
heft_of(int i)
{
    int j, w, least = -1;

    for (j = 0; j < NUM_OBJECTS; j++) {
        if (!alike(i, j))
            continue;
        w = (int) objects[j].oc_weight;
        if (objects[j].oc_material <= LEATHER)
            w /= 4;
        if (least < 0 || w < least)
            least = w;
    }
    return least;
}

int
main(void)
{
    int i, g, k, idx = 0, pk = -1, pidx = -2, first = 1;

    monst_globals_init();
    objects_globals_init();
    printf("{\"version\":\"%d.%d.%d\",\"maxGlyph\":%d,\n\"monsters\":[",
           VERSION_MAJOR, VERSION_MINOR, PATCHLEVEL, MAX_GLYPH);
    for (i = 0; i < NUMMONS; i++) {
        printf("%s\n[", i ? "," : "");
        str(mons[i].pmnames[NEUTRAL]);
        printf(",%d,%d,%d,[", (int) mons[i].mlet, (int) mons[i].mcolor,
               (int) mons[i].msize);
        /* how it attacks, for the animation: AT_BITE and so on */
        for (k = 0, g = 0; k < NATTK; k++)
            if (mons[i].mattk[k].aatyp != AT_NONE
                && mons[i].mattk[k].aatyp != AT_BOOM)
                printf("%s%d", g++ ? "," : "", (int) mons[i].mattk[k].aatyp);
        printf("],%d,%d]", gait_of(&mons[i]), (int) mons[i].difficulty);
    }
    printf("],\n\"objects\":[");
    for (i = 0; i < NUM_OBJECTS; i++) {
        printf("%s\n[", i ? "," : "");
        str(obj_descr[i].oc_name);
        printf(",%d,%d]", (int) objects[i].oc_class, heft_of(i));
    }
    printf("],\n\"symbols\":[");
    for (i = 0; i < (int) SIZE(syms); i++) {
        printf("%s\n[%d,", i ? "," : "", syms[i].idx);
        str(syms[i].name);
        putchar(',');
        str(defsyms[syms[i].idx].explanation);
        putchar(']');
    }
    /* sound effects, by number */
    printf("],\n\"sounds\":[");
    for (i = 0; i < (int) SIZE(sounds); i++) {
        printf("%s", i ? "," : "");
        str(sounds[i].name);
    }
    /* runs of consecutive glyphs: [first glyph, kind, first index] */
    printf("],\n\"runs\":[");
    for (g = 0; g < MAX_GLYPH; g++) {
        k = kind_of(g, &idx);
        if (k != pk || (k && idx != pidx + 1)) {
            printf("%s[%d,%d,%d]", first ? "" : ",", g, k, idx);
            first = 0;
        }
        pk = k;
        pidx = idx;
    }
    printf("]}\n");
    return 0;
}
