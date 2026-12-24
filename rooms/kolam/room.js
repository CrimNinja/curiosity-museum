import { makeKolam, analyse, loopPath, overPath, overDot, trace, STATES } from './kolam.js';
import { openRoom, hangQuests, calm } from '../../js/room-shell.js';

openRoom('kolam');
const $ = s => document.querySelector(s);
const SIZE = 80, MAX = 7;
const COLOURS = ['#fffdf8', '#f7b52c', '#58bdb3', '#f59a86', '#b9d870', '#d9b3ef', '#9fd0f5'];

const win = hangQuests('kolam', [
  { id: 'one-line', title: 'One line, many dots', ask: 'Find a grid at least 2 by 2 that one line can loop without changing any crossing.',
    hint: 'Keep three rows and change only the columns.',
    why: 'The line leaves at a slant and bounces off the edges like a ball on a table. In some grids it visits every dot before it gets home. In others it gets home early, and a new line must begin.' },
  { id: 'rule', title: 'Call it before you draw it', ask: 'How many loops would a grid of 12 rows and 18 columns need? It’s too big for this floor, so you’ll need the pattern.',
    extra: '<form class="row" id="guess"><input id="answer" type="number" inputmode="numeric" min="1" aria-label="Number of loops"><button>Check</button><span role="status"></span></form>',
    hint: 'Fill in the chart, especially 2 by 4, 4 by 6 and 3 by 6. What do the two numbers share?',
    why: 'Six: the largest number that divides both 12 and 18. The kolam has been finding greatest common divisors all along. One line is enough exactly when the two sides share no factor but 1.' },
  { id: 'three-changes', title: 'Rescue the square', ask: 'A 4 by 4 grid needs four loops. Join them into one by changing just three crossings.',
    hint: 'Change a crossing where two different colours meet. What happens to the two colours?',
    why: 'Opening a crossing between two loops fuses them into one. Four loops need three fusings, just as linking four islands takes three bridges.' },
  { id: 'trefoil', title: 'Tie the simplest knot', ask: 'Make a single line that is truly knotted, with only three crossings left.',
    hint: 'Start with 2 by 2 and change one crossing. Tap it twice: the two ways of opening it do different things.',
    why: 'This is the trefoil. No amount of tugging will undo it, and no real knot has fewer crossings.' },
  { id: 'figure-eight', title: 'Tie the climber’s knot', ask: 'Make the figure-eight knot, the only knot whose simplest form has four crossings.',
    hint: 'Start with 2 by 3. Leave the middle pair alone. Merge dots with a second tap: two pairs on the left, one on the right.',
    why: 'Climbers tie into their ropes with this shape. Its mirror image is itself, which the trefoil cannot claim: left and right trefoils are different knots.' },
]);

let kolam, history = [], shape = 'rect';
const tried = new Set();

function build(rows, cols) {
  if (shape === 'diamond') { rows = cols = Math.max(3, rows - (rows % 2 ? 0 : 1)); }
  kolam = makeKolam(rows, cols, shape);
  history = [];
  draw();
}

function knotLine(a) {
  if (a.loops.length > 1) return 'Each colour is a separate loop.';
  if (!a.crossings) return 'One plain ring, with nothing to untangle.';
  if (!a.trueCrossings) return `Weave it over and under in rope, then pull: all ${a.crossings === 1 ? 'of it falls' : `${a.crossings} crossings fall`} open. It isn’t a knot.`;
  if (a.factors.length > 1) return `In rope this is ${a.factors.length} knots tied on one string, with ${a.trueCrossings} crossings that can’t be pulled out.`;
  const [f] = a.factors, extra = a.crossings - a.trueCrossings;
  const slack = extra ? ` ${extra} other ${extra === 1 ? 'crossing is just a twist' : 'crossings are just twists'}.` : '';
  if (f.symbol) return `In rope this is a true knot: ${f.name ? `${f.name}, ` : ''}listed as ${f.symbol}.${slack}`;
  return `In rope this is a true knot that needs at least ${f.crossings} crossings.${slack}`;
}

const WORDS = { cross: 'crossing', wall: 'turned back', join: 'dots joined' };

function draw(focus) {
  const a = analyse(kolam), svg = $('#kolam');
  svg.classList.remove('pouring');
  const cx = kolam.cols * SIZE, cy = kolam.rows * SIZE;
  svg.setAttribute('viewBox', `-6 -6 ${cx + 12} ${cy + 12}`);
  const colourOf = new Map();
  a.loops.forEach((l, i) => l.forEach(arc => colourOf.set(`${arc.dot}|${arc.quad}`, COLOURS[i % COLOURS.length])));
  svg.innerHTML = kolam.dots.map(d => `<circle class="dot" cx="${(d.c + .5) * SIZE}" cy="${(d.r + .5) * SIZE}" r="6"/>`).join('')
    + a.loops.map((l, i) => `<path class="line" pathLength="1" d="${loopPath(kolam, l, SIZE)}" stroke="${COLOURS[i % COLOURS.length]}"/>`).join('')
    + kolam.gates.filter(g => g.state === 'cross').map(g => {
      return `<path class="halo" d="${overPath(kolam, g, SIZE, .2)}"/><path class="line over" d="${overPath(kolam, g, SIZE, .26)}" stroke="${colourOf.get(overDot(g).join('|'))}"/>`;
    }).join('')
    + kolam.gates.map((g, i) => {
      const { r, c } = kolam.dots[g.a], x = (c + (g.dir === 'h' ? 1 : .5)) * SIZE, y = (r + (g.dir === 'v' ? 1 : .5)) * SIZE;
      return `<g class="gate" role="button" tabindex="0" data-gate="${i}" aria-label="Row ${r + 1}, column ${c + 1}, ${g.dir === 'h' ? 'right' : 'below'}: ${WORDS[g.state]}"><circle cx="${x}" cy="${y}" r="${SIZE * .3}"/></g>`;
    }).join('');
  if (focus !== undefined) svg.querySelector(`[data-gate="${focus}"]`)?.focus({ preventScroll: true });

  $('#count').textContent = a.loops.length === 1 ? 'One single line' : `${a.loops.length} loops`;
  $('#knot').textContent = knotLine(a);
  $('#rows').textContent = kolam.rows;
  $('#cols').textContent = kolam.cols;
  $('#undo').disabled = !history.length;
  $('#reset').disabled = !a.changes;
  document.querySelectorAll('[data-step]').forEach(b => {
    const [side, by] = b.dataset.step.split(',');
    const to = kolam[side] + by * (shape === 'diamond' ? 2 : 1);
    b.disabled = to < (shape === 'diamond' ? 3 : 1) || to > MAX;
  });

  const plain = shape === 'rect' && !a.changes;
  if (plain) { tried.add(`${kolam.rows},${kolam.cols}`).add(`${kolam.cols},${kolam.rows}`); }
  drawChart();

  if (plain && a.loops.length === 1 && Math.min(kolam.rows, kolam.cols) > 1) win('one-line');
  if (shape === 'rect' && kolam.rows === 4 && kolam.cols === 4 && a.loops.length === 1 && a.changes === 3) win('three-changes');
  if (a.crossings === 3 && a.trueCrossings === 3) win('trefoil');
  if (a.factors?.length === 1 && a.factors[0].symbol === '4₁') win('figure-eight');
}

function drawChart() {
  const n = [...Array(MAX)].map((_, i) => i + 1);
  $('#chart').innerHTML = `<div role="row"><span role="columnheader"><span class="sr">Rows by columns</span></span>${n.map(c => `<span role="columnheader">${c}</span>`).join('')}</div>`
    + n.map(r => `<div role="row"><span role="rowheader">${r}</span>${n.map(c => {
      const known = tried.has(`${r},${c}`), loops = known ? trace(makeKolam(r, c)).length : 0;
      const here = shape === 'rect' && kolam.rows === r && kolam.cols === c;
      return `<span role="cell" style="display:block"><button style="width:100%" data-grid="${r},${c}" class="${known ? (loops === 1 ? 'one' : 'many') : ''} ${here ? 'here' : ''}" aria-label="${r} by ${c}: ${known ? `${loops} loop${loops > 1 ? 's' : ''}` : 'not tried'}">${known ? loops : ''}</button></span>`;
    }).join('')}</div>`).join('');
}

function turn(i) {
  const g = kolam.gates[i];
  history.push([i, g.state]);
  g.state = STATES[(STATES.indexOf(g.state) + 1) % 3];
  draw(i);
}

$('#kolam').addEventListener('click', e => { const g = e.target.closest('[data-gate]'); if (g) turn(+g.dataset.gate); });
$('#kolam').addEventListener('keydown', e => {
  const g = e.target.closest('[data-gate]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); turn(+g.dataset.gate); }
});
document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
  const [side, by] = b.dataset.step.split(','), next = { rows: kolam.rows, cols: kolam.cols };
  next[side] += by * (shape === 'diamond' ? 2 : 1);
  if (shape === 'diamond') next.rows = next.cols = next[side];
  build(next.rows, next.cols);
}));
$('#chart').addEventListener('click', e => {
  const b = e.target.closest('[data-grid]');
  if (!b) return;
  setShape('rect');
  build(...b.dataset.grid.split(',').map(Number));
  document.querySelector(`[data-grid="${b.dataset.grid}"]`).focus({ preventScroll: true });
});
function setShape(s) { shape = s; $('#diamond').setAttribute('aria-pressed', s === 'diamond'); }
$('#diamond').onclick = () => { setShape(shape === 'rect' ? 'diamond' : 'rect'); build(kolam.rows, kolam.cols); };
$('#undo').onclick = () => { const [i, s] = history.pop(); kolam.gates[i].state = s; draw(); };
$('#reset').onclick = () => build(kolam.rows, kolam.cols);

// Draw each loop as a hand would, one after another
$('#pour').onclick = async () => {
  if (calm) { $('#count').textContent = 'Drawing is still, as your device asks for less motion.'; return; }
  const svg = $('#kolam'), lines = [...svg.querySelectorAll('.line:not(.over)')], loops = trace(kolam);
  svg.classList.add('pouring');
  lines.forEach(l => { l.style.strokeDasharray = '1'; l.style.strokeDashoffset = '1'; });
  $('#pour').disabled = true;
  for (const [i, l] of lines.entries()) {
    if (!l.isConnected) break;
    await l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: Math.min(9000, 300 + loops[i].length * 90), easing: 'ease-in-out' }).finished.catch(() => {});
    l.style.strokeDasharray = l.style.strokeDashoffset = '';
  }
  svg.classList.remove('pouring');
  $('#pour').disabled = false;
};

$('#guess').onsubmit = e => {
  e.preventDefault();
  const v = Number($('#answer').value);
  $('#guess [role=status]').textContent = v === 6 ? 'Yes, six.' : v ? 'Not that many. Try smaller grids and look for the pattern.' : '';
  if (v === 6) win('rule');
};

build(3, 3);
