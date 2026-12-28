// Reads NetHack's record file: version points where deepest hp maxhp deaths dates uid role race gender align name,how
export function readScores(bytes) {
  if (!bytes) return [];
  return new TextDecoder('latin1').decode(bytes).split('\n').map((line) => {
    const m = /^(\d+\.\d+\.\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (\d+) (\d+) (\d+) (\d+) (\w+) (\w+) (\w+) (\w+) ([^,]*),(.*)$/.exec(line); if (!m) return null;
    const [, , points, , , deepest, , , , died, , , role, race, gender, align, name, how] = m;
    return { points: +points, deepest: +deepest, when: `${died.slice(0, 4)}-${died.slice(4, 6)}-${died.slice(6, 8)}`, role, race, gender, align, name, how: how.replace(/\t.*$/, '') };
  }).filter(Boolean);
}
