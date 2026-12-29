/* clayevent.h -- ClayHack addition (2026-12-28), not part of NetHack 5.0.1.  */
/* NetHack may be freely redistributed.  See license for details. */

/*
 * Tells the 3D view which creature is which, who attacked or killed whom,
 * and what the hero takes off the floor.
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
#else
#define clay_cell(x, y, glyph)
#define clay_attack(magr, mdef, hit)
#define clay_death(mon)
#define clay_pickup(obj)
#endif

#endif /* CLAYEVENT_H */
