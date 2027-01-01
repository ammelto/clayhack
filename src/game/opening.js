// How a game with a tutorial begins. NetHack builds the real first level, has its note read there, and only then sends the hero on to the tutorial. So the note is put away for the player before anybody has seen it, and nothing is
// shown until the hero is where they are to begin. There they get the note to read, and then the turn that NetHack is waiting for.
export class Opening {
  constructor() { this.events = []; this.notes = []; }
  // What the engine said. null: that was a note, which is to be answered with nothing. Otherwise all the turns the player gets in its place, one after another.
  hear(m) {
    if (m.ask.kind === 'text') { this.events.push(...m.events); this.notes.push(m.ask); return null; } if (!this.notes.length) return [m];
    const said = (e) => e.t === 'message';      // what is said to the hero there, such as the first sign, waits until the note is read
    return [...this.notes.map((ask, i) => ({ ...m, events: i ? [] : [...this.events, ...m.events.filter((e) => !said(e))], ask })), { ...m, events: m.events.filter(said) }];
  }
}
