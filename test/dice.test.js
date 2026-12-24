import test from 'node:test';
import assert from 'node:assert/strict';
import { DICE, duel, counterTo, suspicion, rollMaybeLoaded } from '../rooms/dice/dice.js';

test('each die beats the next around the ring, exactly two times in three', () => {
  DICE.forEach((d, i) => assert.deepEqual(duel(d.faces, DICE[(i + 1) % 4].faces), { win: 24, lose: 12, draw: 0 }));
});

test('the house always has a counter', () => {
  DICE.forEach((_, i) => assert.equal(counterTo(i), (i + 3) % 4));
});

test('the forge quest is possible: spots adding to 18 that beat two house dice', () => {
  const beaten = f => DICE.filter(d => { const r = duel(f, d.faces); return r.win > r.lose; }).length;
  assert.ok(beaten([4, 4, 4, 4, 1, 1]) >= 2);
});

test('with no rolls every die is equally suspect', () => {
  suspicion([0, 1, 2].map(() => Array(6).fill(0))).forEach(p => assert.ok(Math.abs(p - 1 / 3) < 1e-12));
});

test('plenty of evidence convicts the right die', () => {
  let right = 0;
  for (let t = 0; t < 100; t++) {
    const tallies = [0, 1, 2].map(i => { const c = Array(6).fill(0); for (let n = 0; n < 300; n++) c[rollMaybeLoaded(i === 1) - 1]++; return c; });
    const s = suspicion(tallies);
    if (s[1] === Math.max(...s)) right++;
  }
  assert.ok(right >= 97, `${right}`);
});
