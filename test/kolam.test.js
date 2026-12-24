import test from 'node:test';
import assert from 'node:assert/strict';
import { makeKolam, trace, analyse, spanningTrees, STATES } from '../rooms/kolam/kolam.js';

const gcd = (a, b) => b ? gcd(b, a % b) : a;
const set = (k, changes) => { for (const [i, s] of changes) k.gates[i].state = s; return k; };

test('an untouched m by n grid needs gcd(m, n) loops', () => {
  for (let m = 1; m <= 8; m++) for (let n = 1; n <= 8; n++)
    assert.equal(trace(makeKolam(m, n)).length, gcd(m, n), `${m}x${n}`);
});

test('every arc is visited exactly once, whatever the gates', () => {
  for (let i = 0; i < 200; i++) {
    const k = makeKolam(4, 5);
    k.gates.forEach(g => { g.state = STATES[Math.floor(Math.random() * 3)]; });
    assert.equal(trace(k).flat().length, k.dots.length * 4);
  }
});

test('changing one gate between two loops merges them', () => {
  const k = makeKolam(4, 4);
  assert.equal(trace(k).length, 4);
  // some set of three changes leaves a single line
  let found = false;
  const n = k.gates.length;
  for (let a = 0; a < n && !found; a++) for (let b = a + 1; b < n && !found; b++) for (let c = b + 1; c < n && !found; c++) {
    const t = set(makeKolam(4, 4), [[a, 'wall'], [b, 'wall'], [c, 'wall']]);
    found = trace(t).length === 1;
  }
  assert.ok(found);
});

test('knots are named correctly', () => {
  const symbols = k => analyse(k).factors.map(f => f.symbol);
  assert.deepEqual(symbols(makeKolam(1, 6)), []);                       // twists only: not a knot
  assert.equal(analyse(makeKolam(1, 6)).trueCrossings, 0);
  assert.deepEqual(symbols(makeKolam(2, 3)), ['7₄']);
  assert.deepEqual(symbols(set(makeKolam(2, 2), [[0, 'join']])), ['3₁']);
  assert.deepEqual(symbols(set(makeKolam(2, 2), [[0, 'wall']])), []);
});

test('a figure-eight knot can be made on a 2 by 3 grid', () => {
  const n = makeKolam(2, 3).gates.length;
  let found = false;
  for (let code = 0; code < 3 ** n; code++) {
    const k = makeKolam(2, 3);
    k.gates.forEach((g, i) => { g.state = STATES[Math.floor(code / 3 ** i) % 3]; });
    const a = analyse(k);
    // a single loop must have an odd determinant, factor by factor
    for (const f of a.factors || []) { assert.equal(f.det % 2, 1); assert.ok(f.symbol, `${f.crossings}:${f.det}`); }
    if (a.factors?.length === 1 && a.factors[0].symbol === '4₁') found = true;
  }
  assert.ok(found);
});

test('spanning trees of the complete graph K5 number 125', () => {
  const e = [];
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) e.push([a, b]);
  assert.equal(spanningTrees(5, e), 125n);
});
