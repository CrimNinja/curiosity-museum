import test from 'node:test';
import assert from 'node:assert/strict';
import { harmonic, shapeAt, noteFor, fretLength, sweetFor, pluckSamples, OPEN_HZ } from '../rooms/strings/string.js';

test('plucking the middle silences every even wave', () => {
  for (const n of [2, 4, 6, 8]) assert.ok(Math.abs(harmonic(n, .5)) < 1e-12);
  assert.ok(harmonic(1, .5) > .8);
});

test('the waves add back up to the triangle that was pulled', () => {
  assert.ok(Math.abs(shapeAt(.25, 0, .25) - 1) < .07);
  assert.ok(Math.abs(shapeAt(.625, 0, .25) - .5) < .02);
});

test('notes and frets', () => {
  assert.deepEqual(noteFor(OPEN_HZ), { name: 'A', off: 0 });
  assert.deepEqual(noteFor(OPEN_HZ * 1.5), { name: 'E', off: 2 });
  assert.equal(noteFor(OPEN_HZ / fretLength(3)).name, 'C');
  assert.equal(fretLength(12), .5);
  assert.equal(sweetFor(.5).name, 'octave');
  assert.equal(sweetFor(.55), undefined);
});

test('the sound has the right pitch and never clips badly', () => {
  const { samples, peak } = pluckSamples({ hz: 220, p: .2, seconds: 1 });
  assert.ok(samples.every(Number.isFinite));
  assert.ok(peak > .05 && peak <= 1, `peak ${peak}`);
  // strongest self-similarity at one period
  const score = lag => { let s = 0; for (let i = 2000; i < 12000; i++) s += samples[i] * samples[i + lag]; return s; };
  let best = 100; for (let lag = 100; lag < 300; lag++) if (score(lag) > score(best)) best = lag;
  assert.ok(Math.abs(best - 44100 / 220) <= 1, `lag ${best}`);
});
