// The mathematics of a sikku kolam: one looping line woven around a grid of dots.
//
// Between every two neighbouring dots there is a "gate" in one of three states:
//   cross: two strands cross there
//   wall:  the strands turn back, so the dots are kept apart
//   join:  the strands run alongside, so the dots share one bubble
//
// Seen as a graph (dots = vertices, crossings = edges, walls = deleted edges,
// joins = contracted edges) the kolam is the "medial" drawing of that graph.
// Weave it over-under and it is an alternating knot, which lets us name it exactly.

export const STATES = ['cross', 'wall', 'join'];
// Quadrants around a dot
const NE = 0, NW = 1, SW = 2, SE = 3;
// Which two sides each quadrant's arc runs between
const SIDES = [['E', 'N'], ['N', 'W'], ['W', 'S'], ['S', 'E']];

export function makeKolam(rows, cols, shape = 'rect') {
  const dots = [], at = new Map();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (shape === 'diamond' && Math.abs(r - (rows - 1) / 2) + Math.abs(c - (cols - 1) / 2) > (rows - 1) / 2) continue;
    at.set(`${r},${c}`, dots.length);
    dots.push({ r, c });
  }
  const gates = [];
  dots.forEach(({ r, c }, a) => {
    const right = at.get(`${r},${c + 1}`), down = at.get(`${r + 1},${c}`);
    if (right !== undefined) gates.push({ a, b: right, dir: 'h', state: 'cross' });
    if (down !== undefined) gates.push({ a, b: down, dir: 'v', state: 'cross' });
  });
  return { rows, cols, shape, dots, gates };
}

// How the four arc-ends meeting at a gate are paired. The first pair passes over.
function pairs({ a, b, dir, state }) {
  if (dir === 'h') return {
    cross: [[[a, SE], [b, NW]], [[a, NE], [b, SW]]],
    wall: [[[a, NE], [a, SE]], [[b, NW], [b, SW]]],
    join: [[[a, NE], [b, NW]], [[a, SE], [b, SW]]],
  }[state];
  return {
    cross: [[[a, SW], [b, NE]], [[a, SE], [b, NW]]],
    wall: [[[a, SW], [a, SE]], [[b, NW], [b, NE]]],
    join: [[[a, SW], [b, NW]], [[a, SE], [b, NE]]],
  }[state];
}

const sideOf = (gate, dot) => gate.dir === 'h' ? (dot === gate.a ? 'E' : 'W') : (dot === gate.a ? 'S' : 'N');

// Follow the line. Returns loops, each a list of arcs { dot, quad, from, to }.
export function trace(kolam) {
  const links = new Map();
  const key = (dot, quad, side) => `${dot}|${quad}|${side}`;
  const link = (p, q) => { links.set(key(...p), q); links.set(key(...q), p); };
  const gated = new Set();
  for (const gate of kolam.gates) {
    gated.add(`${gate.a}|${sideOf(gate, gate.a)}`).add(`${gate.b}|${sideOf(gate, gate.b)}`);
    for (const [[d1, q1], [d2, q2]] of pairs(gate)) link([d1, q1, sideOf(gate, d1)], [d2, q2, sideOf(gate, d2)]);
  }
  // Sides facing the outside always turn back
  kolam.dots.forEach((_, d) => {
    for (const [side, q1, q2] of [['N', NE, NW], ['W', NW, SW], ['S', SW, SE], ['E', SE, NE]])
      if (!gated.has(`${d}|${side}`)) link([d, q1, side], [d, q2, side]);
  });
  const seen = new Set(), loops = [];
  kolam.dots.forEach((_, d) => {
    for (let q = 0; q < 4; q++) {
      if (seen.has(`${d}|${q}`)) continue;
      const loop = [];
      let dot = d, quad = q, from = SIDES[q][0];
      while (!seen.has(`${dot}|${quad}`)) {
        seen.add(`${dot}|${quad}`);
        const to = SIDES[quad].find(s => s !== from);
        loop.push({ dot, quad, from, to });
        [dot, quad, from] = links.get(key(dot, quad, to));
      }
      loops.push(loop);
    }
  });
  return loops;
}

// ---- Naming the knot ----

// Spanning trees of a multigraph, by Kirchhoff's theorem (exact, using BigInt).
export function spanningTrees(n, edges) {
  if (n < 2) return 1n;
  const m = Array.from({ length: n }, () => Array(n).fill(0n));
  for (const [a, b] of edges) if (a !== b) { m[a][a]++; m[b][b]++; m[a][b]--; m[b][a]--; }
  const k = n - 1;
  let prev = 1n, sign = 1n;
  for (let i = 0; i < k; i++) {               // Bareiss elimination
    if (m[i][i] === 0n) {
      const swap = m.findIndex((row, j) => j > i && j < k && row[i] !== 0n);
      if (swap < 0) return 0n;
      [m[i], m[swap]] = [m[swap], m[i]];
      sign = -sign;
    }
    for (let r = i + 1; r < k; r++) for (let c = i + 1; c < k; c++)
      m[r][c] = (m[r][c] * m[i][i] - m[r][i] * m[i][c]) / prev;
    prev = m[i][i];
  }
  return sign * prev;
}

// Split a graph's edges into blocks (pieces with no single cut vertex).
function blocks(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b], i) => { if (a !== b) { adj[a].push([b, i]); adj[b].push([a, i]); } });
  const num = Array(n).fill(0), low = Array(n).fill(0), stack = [], out = [];
  let count = 0;
  const visit = (v, via) => {
    num[v] = low[v] = ++count;
    for (const [w, i] of adj[v]) {
      if (i === via) continue;
      if (!num[w]) {
        stack.push(i);
        visit(w, i);
        low[v] = Math.min(low[v], low[w]);
        if (low[w] >= num[v]) out.push(stack.splice(stack.indexOf(i)));
      } else if (num[w] < num[v]) { stack.push(i); low[v] = Math.min(low[v], num[w]); }
    }
  };
  for (let v = 0; v < n; v++) if (!num[v]) visit(v, -1);
  return out;
}

// Prime knots up to 7 crossings are all alternating, and "crossings:determinant" tells them apart.
const NAMES = {
  '3:3': ['3₁', 'the trefoil'], '4:5': ['4₁', 'the figure-eight knot'],
  '5:5': ['5₁', 'the cinquefoil'], '5:7': ['5₂', 'the three-twist knot'],
  '6:9': ['6₁', 'the stevedore knot'], '6:11': ['6₂'], '6:13': ['6₃'],
  '7:7': ['7₁', 'the septafoil'], '7:11': ['7₂'], '7:13': ['7₃'],
  '7:15': ['7₄', 'the endless knot of Buddhist art'], '7:17': ['7₅'], '7:19': ['7₆'], '7:21': ['7₇'],
};

export function analyse(kolam) {
  const loops = trace(kolam);
  const crossings = kolam.gates.filter(g => g.state === 'cross').length;
  const changes = kolam.gates.length - crossings;
  const result = { loops, crossings, changes, trueCrossings: null, factors: null };
  if (loops.length !== 1) return result;
  // Contract the joins
  const parent = kolam.dots.map((_, i) => i);
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
  for (const g of kolam.gates) if (g.state === 'join') parent[find(g.a)] = find(g.b);
  const edges = kolam.gates.filter(g => g.state === 'cross').map(g => [find(g.a), find(g.b)]);
  // In an alternating drawing only bridges and self-loops are removable twists,
  // so the crossings that survive are the fewest possible (a theorem from 1987).
  result.factors = blocks(kolam.dots.length, edges).filter(b => b.length > 1).map(b => {
    const ids = [...new Set(b.flatMap(i => edges[i]))];
    const det = spanningTrees(ids.length, b.map(i => edges[i].map(v => ids.indexOf(v))));
    const [symbol, name] = NAMES[`${b.length}:${det}`] || [];
    return { crossings: b.length, det: Number(det), symbol, name };
  });
  result.trueCrossings = result.factors.reduce((sum, f) => sum + f.crossings, 0);
  return result;
}

// ---- Drawing ----

const DIR = { E: [1, 0], N: [0, -1], W: [-1, 0], S: [0, 1] };

// One arc as a cubic Bézier: [p0, p1, p2, p3]
export function arcCurve(kolam, states, { dot, quad, from, to }, size) {
  const h = size / 2, { r, c } = kolam.dots[dot];
  const ox = (c + .5) * size, oy = (r + .5) * size;
  const [qx, qy] = [[1, -1], [-1, -1], [-1, 1], [1, 1]][quad];
  const end = side => {
    const [dx, dy] = DIR[side], state = states.get(`${dot}|${side}`) || 'wall';
    // the direction pointing back into this quadrant's arc
    const ix = dx ? 0 : qx, iy = dy ? 0 : qy;
    if (state === 'wall') return { p: [dx * h * .74, dy * h * .74], t: [ix, iy] };
    if (state === 'join') return { p: [dx * h + ix * h * .42, dy * h + iy * h * .42], t: [-dx, -dy] };
    return { p: [dx * h, dy * h], t: [(ix - dx) * Math.SQRT1_2, (iy - dy) * Math.SQRT1_2] };
  };
  const a = end(from), b = end(to);
  const k = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) * .4;
  const shift = ([x, y]) => [ox + x, oy + y];
  return [a.p, [a.p[0] + a.t[0] * k, a.p[1] + a.t[1] * k], [b.p[0] + b.t[0] * k, b.p[1] + b.t[1] * k], b.p].map(shift);
}

export function gateStates(kolam) {
  const m = new Map();
  for (const g of kolam.gates) { m.set(`${g.a}|${sideOf(g, g.a)}`, g.state); m.set(`${g.b}|${sideOf(g, g.b)}`, g.state); }
  return m;
}

const n = x => +x.toFixed(2);
const pt = p => `${n(p[0])} ${n(p[1])}`;

export function loopPath(kolam, loop, size) {
  const states = gateStates(kolam);
  return loop.map((arc, i) => {
    const [p0, p1, p2, p3] = arcCurve(kolam, states, arc, size);
    return `${i ? '' : `M${pt(p0)}`}C${pt(p1)} ${pt(p2)} ${pt(p3)}`;
  }).join('') + 'Z';
}

// The short stretch of the strand that passes over at a crossing.
export function overPath(kolam, gate, size, reach = .24) {
  const states = gateStates(kolam);
  const halves = pairs(gate)[0].map(([dot, quad]) => {
    const side = sideOf(gate, dot);
    const c = arcCurve(kolam, states, { dot, quad, from: side, to: SIDES[quad].find(s => s !== side) }, size);
    const mix = (a, b) => [a[0] + (b[0] - a[0]) * reach, a[1] + (b[1] - a[1]) * reach];
    const a = mix(c[0], c[1]), b = mix(c[1], c[2]), d = mix(c[2], c[3]), e = mix(a, b), f = mix(b, d);
    return [c[0], a, e, mix(e, f)];
  });
  const [x, y] = halves;
  return `M${pt(x[3])}C${pt(x[2])} ${pt(x[1])} ${pt(x[0])}C${pt(y[1])} ${pt(y[2])} ${pt(y[3])}`;
}

export const overDot = gate => pairs(gate)[0][0];   // [dot, quadrant] of an arc on the over strand
