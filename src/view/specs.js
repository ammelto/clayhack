// What a thing in a room is called on the shelf of models (models/shelf.js). It is apart from room.js because it is needed before anything else is there (start.js), and so nothing big may be imported here.
export const BENCH = 4.6;      // how high a table is
export const PLY = 0.12;      // how thick the board is that a finished piece stands on
export const specOf = (t) => (t.statue ? { kind: 'statue', name: t.statue, letter: '?', color: 7 } : t.creature ? { kind: 'creature', name: t.creature, letter: '@', color: 7, ...(t.level && { level: t.level }) } : t.object ? { kind: 'object', name: t.object, cls: t.cls || 'tool', color: t.color ?? 6 } : t.sym ? { kind: 'terrain', sym: t.sym, color: 7, variant: t.variant || 0 } : { kind: 'prop', name: t.name });
