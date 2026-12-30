// What tells one creature from another: "the silhouette tells you the family, and the signature tells you which one."
//
//   family       whose outline it has. Everyone of a family is built on one body
//   signature    the one thing nobody else of the family has, also when it is small and fired:
//     kind       what sort of thing that is: 'face', 'colour', 'hat', 'held', 'worn' or 'part'
//     what       which one, in a word or two. Within a family no two share it
//
// Only creatures that have their new shape (models/form) are in here, and those that are next. It grows until it holds everyone.
const is = (family, kind, what) => ({ family, signature: { kind, what } });

export const IDENTITY = {
  newt: is('lizard', 'part', 'crest'),
  gnome: is('small folk', 'hat', 'folded cap'),
  'mind flayer': is('robed folk', 'face', 'tentacles'),
  'master mind flayer': is('robed folk', 'hat', 'crown over tentacles'),
  tourist: is('hero', 'held', 'camera'),
  archeologist: is('hero', 'hat', 'fedora'),
  barbarian: is('hero', 'part', 'bare chest'),
  'cave dweller': is('hero', 'held', 'club'),
  healer: is('hero', 'worn', 'stethoscope'),
  knight: is('hero', 'hat', 'plume'),
  monk: is('hero', 'held', 'bare fists'),
  cleric: is('hero', 'hat', 'mitre'),
  ranger: is('hero', 'held', 'bow'),
  rogue: is('hero', 'face', 'cloth over the nose'),
  samurai: is('hero', 'hat', 'crescent'),
  valkyrie: is('hero', 'hat', 'wings'),
  wizard: is('hero', 'hat', 'tall and pointed'),
  ...Object.fromEntries(['gray', 'gold', 'silver', 'red', 'white', 'orange', 'black', 'blue', 'green', 'yellow'].map((c) => [`${c} dragon`, is('dragon', 'colour', c)])),
};
export const identityOf = (name) => IDENTITY[name] || null;
