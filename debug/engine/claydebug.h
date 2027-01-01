/* ClayHack's debug mode.  Only ever compiled into the engine of a debug build:
   see debug/README.md.  hooks.mjs puts the calls where they belong. */
#ifndef CLAYDEBUG_H
#define CLAYDEBUG_H

extern int clay_debug; /* the mode is on */
extern void clay_debug_turn(void);
extern boolean clay_debug_here(void);
extern boolean clay_debug_still(struct monst *);
extern boolean clay_debug_hop(d_level *);
extern boolean clay_debug_alone(struct monst *);
extern boolean clay_debug_spot(void);
extern void clay_debug_jump(void);
extern boolean clay_debug_mklev(void);

#endif
