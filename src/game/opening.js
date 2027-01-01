// How a game with a tutorial begins. NetHack builds the real first level, has its note read there, and only then sends the hero on to the tutorial. So the note is put away for the player before anybody has seen it, and nothing is
// shown until the hero is where they are to begin. The note is about the quest, so they get it where that begins: when they come out of the tutorial, whichever way, and stand on the real first level.
export class Opening {
  constructor() { this.events = []; this.notes = []; this.begun = false; this.place = ''; }
  get done() { return this.begun && !this.notes.length; }
  // What the engine said. null: that was the note, which is to be answered with nothing. Otherwise the turns the player gets in its place, one after another.
  hear(m) {
    this.place = m.events.findLast((e) => e.t === 'level')?.name || this.place;
    if (!this.begun) { if (m.ask.kind === 'text') { this.events.push(...m.events); this.notes.push(m.ask); return null; } this.begun = true; m = { ...m, events: [...this.events, ...m.events] }; }
    if (!this.notes.length || /^Tutorial/.test(this.place)) return [m];
    const said = (e) => e.t === 'message', notes = this.notes; this.notes = [];      // what is said to the hero on the way there waits until the note is read
    return [...notes.map((ask, i) => ({ ...m, events: i ? [] : m.events.filter((e) => !said(e)), ask })), { ...m, events: m.events.filter(said) }];
  }
}
