// Four dice with no best die (Bradley Efron's set), and one die that lies.

export const DICE = [
  { id: 'crow', name: 'Crow', faces: [4, 4, 4, 4, 0, 0] },
  { id: 'toad', name: 'Toad', faces: [3, 3, 3, 3, 3, 3] },
  { id: 'moth', name: 'Moth', faces: [6, 6, 2, 2, 2, 2] },
  { id: 'viper', name: 'Viper', faces: [5, 5, 5, 1, 1, 1] },
];

// Out of the 36 equally likely pairs, how many does each side win?
export function duel(a, b) {
  let win = 0, lose = 0;
  for (const x of a) for (const y of b) { if (x > y) win++; else if (x < y) lose++; }
  return { win, lose, draw: 36 - win - lose };
}

// The die in DICE that beats this one most often.
export function counterTo(i) {
  let best = 0;
  DICE.forEach((d, j) => { if (duel(d.faces, DICE[i].faces).win > duel(DICE[best].faces, DICE[i].faces).win) best = j; });
  return best;
}

export const roll = (faces, rng = Math.random) => faces[Math.floor(rng() * faces.length)];

// ---- The liar ----
export const SIX_CHANCE = 1 / 3;   // the loaded die shows six twice as often as it should

export function rollMaybeLoaded(loaded, rng = Math.random) {
  if (!loaded) return 1 + Math.floor(rng() * 6);
  return rng() < SIX_CHANCE ? 6 : 1 + Math.floor(rng() * 5);
}

// Bayes: given each die's tally (counts of faces 1..6), how likely is each to be the loaded one?
export function suspicion(tallies) {
  const other = (1 - SIX_CHANCE) / 5;
  const logs = tallies.map(t => t.reduce((s, count, i) => s + count * Math.log((i === 5 ? SIX_CHANCE : other) * 6), 0));
  const top = Math.max(...logs), w = logs.map(l => Math.exp(l - top)), sum = w.reduce((a, b) => a + b);
  return w.map(x => x / sum);
}
