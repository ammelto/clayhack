/* clayevent.h -- ClayHack addition (2026-12-28), not part of NetHack 5.0.1.  */
/* NetHack may be freely redistributed.  See license for details. */

/*
 * Tells the 3D view which creature is which, who attacked or killed whom,
 * what the hero takes off the floor, who throws something, and what that hit
 * or whether it came apart.
 * It only ever reports creatures the hero can already perceive, and it makes
 * no difference to the rules or to the game's random numbers.
 * In any build other than WebAssembly these macros do nothing.
 */
#ifndef CLAYEVENT_H
#define CLAYEVENT_H

#if defined(SHIM_GRAPHICS) && defined(__EMSCRIPTEN__)
extern void clay_cell(coordxy, coordxy, int);
extern void clay_attack(struct monst *, struct monst *, boolean);
extern void clay_death(struct monst *);
extern void clay_pickup(struct obj *);
extern void clay_throw(struct monst *);
extern void clay_missile(struct obj *, struct monst *, coordxy, coordxy,
                         boolean);
#else
#define clay_cell(x, y, glyph)
#define clay_attack(magr, mdef, hit)
#define clay_death(mon)
#define clay_pickup(obj)
#define clay_throw(mon)
#define clay_missile(obj, mdef, x, y, broke)
#endif

#endif /* CLAYEVENT_H */
