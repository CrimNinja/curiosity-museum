import { DICE, duel, counterTo, roll, rollMaybeLoaded, suspicion } from './dice.js';
import { openRoom, hangQuests } from '../../js/room-shell.js';

openRoom('dice');
const $ = s => document.querySelector(s);
const pct = x => `${Math.round(x * 100)}%`;
const sureness = x => x > .99 ? 'over 99%' : x < .01 ? 'under 1%' : pct(x);
const COLOUR = { crow: '#7d5bb0', toad: '#0f5c60', moth: '#b03a26', viper: '#f7f0dc', plain: '#fffdf8', mine: '#74200f' };

const win = hangQuests('dice', [
  { id: 'ring', title: 'Close the ring', ask: 'Find out who beats whom, until the four arrows around the outside are all drawn.',
    hint: 'Take each die in turn and roll it 100 times against whatever the house picks.',
    why: 'Crow beats Toad, Toad beats Moth, Moth beats Viper, and Viper beats Crow, each about two times in three. “Beats” goes round in a circle, so no die is best. The statistician Bradley Efron designed this set.' },
  { id: 'turn-the-curse', title: 'Turn the curse around', ask: 'Beat the house: finish ahead after at least 100 rolls against one die.',
    hint: 'The house isn’t lucky. It has the advantage of seeing your choice. Take that away.',
    why: 'The curse was never in the dice. It lies in choosing first. Whoever picks second can always find the die that wins.' },
  { id: 'liar', title: 'Name the liar', ask: 'Accuse the weighted die, and be right.',
    hint: 'Ten rolls of a fair die often look suspicious. Compare the sixes after a hundred or so.',
    why: 'A few rolls are mostly noise. As they pile up, a fair die’s bars settle level while the liar’s sixes stay tall. Statisticians call this the law of large numbers.' },
  { id: 'liar-three', title: 'Three in a row', ask: 'Catch three liars in a row, with new dice each time.',
    hint: 'Luck gets you three in a row once in 27 tries. Ask the detective how sure the evidence makes them.',
    why: 'You stopped guessing and started weighing evidence. The detective uses Bayes’ rule: every roll nudges belief toward the die that explains it better. Being certain takes forever; being sure enough doesn’t.' },
  { id: 'forge', title: 'Forge a rival', ask: 'Make a die with exactly 18 spots that is favoured against at least two of the house dice.',
    hint: 'You only need to win by one spot. Where are you wasting them?',
    why: 'The average roll isn’t what wins. Your die averages 3, the same as the Toad. What matters is how often you’re higher, so spots spent on winning by a mile are wasted.' },
]);

const PIPS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const face = (n, colour, label = true) => {
  const ink = ['#fffdf8', '#f7f0dc'].includes(colour) ? '#35122c' : '#fffdf8';
  return `<svg class="die" viewBox="0 0 60 60" ${label ? `role="img" aria-label="${n}"` : 'aria-hidden="true"'}><rect width="60" height="60" rx="12" fill="${colour}"/><path d="M0 46V48Q0 60 12 60H48Q60 60 60 48V46Q60 55 48 55H12Q0 55 0 46Z" fill="#0003"/>${
    PIPS[n].map(p => `<circle cx="${15 + (p % 3) * 15}" cy="${14 + Math.floor(p / 3) * 15}" r="5.4" fill="${ink}"/>`).join('')}</svg>`;
};

// ---- Table one: the four dice ----
const records = {};           // "i,j" with i < j: [wins for i, wins for j]
let you = null, house = null, houseFirst = false, last = null, score = [0, 0], said = '';

$('#picks').innerHTML = DICE.map((d, i) => `<button type="button" data-i="${i}" aria-label="${d.name}: ${d.faces.join(', ')}"><b>${d.name}</b><span class="net">${d.faces.map(f => face(f, COLOUR[d.id], false)).join('')}</span></button>`).join('');

function choose(i) {
  you = i;
  if (!houseFirst) house = counterTo(i);
  score = [0, 0]; last = null;
  said = houseFirst ? `The house is stuck with the ${DICE[house].name}. You chose after seeing it.` : `The house looks at your ${DICE[i].name}, smiles, and takes the ${DICE[house].name}.`;
  drawTable();
}

function play(times) {
  let r;
  for (let n = 0; n < times; n++) {
    r = [roll(DICE[you].faces), roll(DICE[house].faces)];
    const w = r[0] > r[1] ? 0 : 1;      // these four dice can never tie
    score[w]++;
    const key = [you, house].sort().join(',');
    (records[key] ??= [0, 0])[(w === 0 ? you : house) < (w === 0 ? house : you) ? 0 : 1]++;
  }
  last = r;
  const total = score[0] + score[1], share = score[0] / total;
  said = total === 1 ? (score[0] ? 'First blood to you. One roll proves very little.' : 'The house takes it. One roll proves very little, of course.')
    : `After ${total} rolls you’ve won ${pct(share)}.${total < 100 ? '' : share > .5 ? ' The house would like to choose last again.' : ' Perhaps a different die would do better?'}`;
  drawTable();
  if (houseFirst && total >= 100 && share > .5) win('turn-the-curse');
  if ([0, 1, 2, 3].every(i => known(i, (i + 1) % 4))) win('ring');
}

const known = (i, j) => { const r = records[[i, j].sort().join(',')]; return r && r[0] + r[1] >= 100 ? r : null; };

function drawTable() {
  document.querySelectorAll('#picks button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === you);
    b.disabled = houseFirst && i === house;
  });
  const ready = you !== null;
  $('#you-name').textContent = ready ? `You: ${DICE[you].name}` : 'You: choose a die';
  $('#house-name').textContent = house !== null ? `House: ${DICE[house].name}` : 'House: waiting';
  const show = (i, n) => i === null ? face(0, '#73325f', false) : face(last ? last[n] : Math.max(...DICE[i].faces), COLOUR[DICE[i].id]);
  $('#you-die').innerHTML = show(you, 0);
  $('#house-die').innerHTML = show(house, 1);
  $('#you-wins').textContent = score[0];
  $('#house-wins').textContent = score[1];
  const total = score[0] + score[1];
  $('#share').style.width = pct(total ? score[0] / total : .5);
  $('#verdict').textContent = said;
  $('#roll1').disabled = $('#roll100').disabled = !ready;
  $('#order').setAttribute('aria-pressed', houseFirst);
  drawRing();
}

function drawRing() {
  const at = [[200, 62], [338, 200], [200, 338], [62, 200]];
  let count = 0, arrows = '';
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const outer = (j - i) % 2 === 1, r = known(i, j);
    const [a, b] = r && r[1] > r[0] ? [j, i] : [i, j];
    const [x1, y1] = at[a], [x2, y2] = at[b], len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const p = [x1 + ux * 50, y1 + uy * 50], q = [x2 - ux * 54, y2 - uy * 54];
    if (!r) { if (outer) arrows += `<path d="M${p}L${q}" stroke="#35122c" stroke-opacity=".35" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>`; continue; }
    if (outer) count++;
    const t = outer ? .5 : (i === 0 ? .3 : .7);
    const mx = p[0] + (q[0] - p[0]) * t, my = p[1] + (q[1] - p[1]) * t;
    arrows += `<path d="M${p}L${q}" stroke="#35122c" stroke-width="7"/><path d="M${q[0] + ux * 12} ${q[1] + uy * 12}L${q[0] - uy * 13} ${q[1] + ux * 13}L${q[0] + uy * 13} ${q[1] - ux * 13}Z" fill="#35122c"/>
      <text class="odds" x="${mx}" y="${my + 6}">${pct(Math.max(...r) / (r[0] + r[1]))}</text>`;
  }
  $('#ring').innerHTML = arrows + DICE.map((d, i) => `<g transform="translate(${at[i][0] - 27} ${at[i][1] - 27}) scale(.9)">${face(Math.max(...d.faces), COLOUR[d.id], false).replace('<svg', '<svg width="60" height="60"')}</g>
    <text x="${at[i][0]}" y="${at[i][1] + (i === 0 ? -38 : 48)}">${d.name}</text>`).join('');
  $('#ring-text').textContent = count === 4 ? 'The ring is closed. Every die loses to another.'
    : `Who usually beats whom. An arrow appears once a pair has met 100 times. ${count} of 4 drawn around the ring.`;
}

$('#picks').onclick = e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); };
$('#roll1').onclick = () => play(1);
$('#roll100').onclick = () => play(100);
$('#order').onclick = () => {
  houseFirst = !houseFirst;
  you = null; last = null; score = [0, 0];
  house = houseFirst ? Math.floor(Math.random() * 4) : null;
  said = houseFirst ? `The house grumbles and takes the ${DICE[house].name}. Your move.` : 'Take any die you like.';
  drawTable();
};

// ---- Table two: the liar ----
let liar, tallies, closed, scales = false, streak = 0;
const LETTERS = ['Left', 'Middle', 'Right'];

function newCase() {
  liar = Math.floor(Math.random() * 3);
  tallies = [0, 1, 2].map(() => Array(6).fill(0));
  closed = false;
  $('#case').textContent = 'Three dice, no evidence yet.';
  drawSuspects();
}
const total = t => t.reduce((a, b) => a + b);

function drawSuspects() {
  const belief = suspicion(tallies), top = Math.max(.34, ...tallies.map(t => Math.max(...t) / (total(t) || 1)));
  $('#suspects').innerHTML = tallies.map((t, i) => {
    const n = total(t);
    return `<div class="suspect"><h3><span>${LETTERS[i]} die<br><span class="quiet">${n} rolls${n ? `, ${pct(t[5] / n)} sixes` : ''}</span></span>${face(t.last || 6, closed && i === liar ? '#f7b52c' : COLOUR.plain)}</h3>
      <div class="bars" role="img" aria-label="Rolls of 1 to 6: ${t.join(', ')}">${t.map((c, f) => `<div><i style="height:${n ? c / n / top * 100 : 0}%"></i><span>${f + 1}</span></div>`).join('')}</div>
      ${scales ? `<div><div class="belief"><i style="width:${belief[i] * 100}%"></i></div><span class="quiet">Detective: ${sureness(belief[i])} likely the liar</span></div>` : ''}
      <div class="row"><button type="button" data-roll="${i},10" ${closed ? 'disabled' : ''}>Roll 10</button><button type="button" data-roll="${i},50" ${closed ? 'disabled' : ''}>Roll 50</button><button type="button" class="ghost" data-accuse="${i}" ${closed ? 'disabled' : ''}>Accuse</button></div></div>`;
  }).join('');
  $('#scales').setAttribute('aria-pressed', scales);
}

$('#suspects').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.roll) {
    const [i, n] = b.dataset.roll.split(',').map(Number);
    for (let k = 0; k < n; k++) { const f = rollMaybeLoaded(i === liar); tallies[i][f - 1]++; tallies[i].last = f; }
    $('#case').textContent = `${tallies.reduce((s, t) => s + total(t), 0)} rolls so far. Sure enough to accuse?`;
    drawSuspects();
    document.querySelector(`[data-roll="${b.dataset.roll}"]`).focus({ preventScroll: true });
    return;
  }
  const i = +b.dataset.accuse, sure = suspicion(tallies)[i], rolls = tallies.reduce((s, t) => s + total(t), 0);
  closed = true;
  const weigh = rolls ? `On ${rolls} rolls of evidence, that die was ${sureness(sure)} likely to be the liar.` : 'You hadn’t rolled at all, so that was a one-in-three guess.';
  if (i === liar) {
    streak++;
    $('#case').textContent = `Caught it. ${weigh}${streak > 1 ? ` That’s ${streak} in a row.` : ''}`;
    win('liar');
    if (streak >= 3) win('liar-three');
  } else {
    streak = 0;
    $('#case').textContent = `Wrong die. It was the ${LETTERS[liar].toLowerCase()} one. ${weigh}`;
  }
  drawSuspects();
  $('#new-liar').focus({ preventScroll: true });
};
$('#new-liar').onclick = newCase;
$('#scales').onclick = () => { scales = !scales; drawSuspects(); };

// ---- Table three: the forge ----
const mine = [6, 5, 4, 2, 1, 0];
function drawForge(focus) {
  $('#faces').innerHTML = mine.map((n, i) => `<button type="button" data-f="${i}" aria-label="Face ${i + 1}: ${n} spots">${face(n, COLOUR.mine, false)}</button>`).join('');
  if (focus !== undefined) $(`[data-f="${focus}"]`).focus({ preventScroll: true });
  const spots = total(mine), results = DICE.map(d => duel(mine, d.faces));
  $('#spots').textContent = spots === 18 ? '18 spots. Balanced.' : `${spots} spots: ${spots < 18 ? `${18 - spots} left to spend` : `${spots - 18} too many`}.`;
  $('#odds').innerHTML = results.map((r, i) => `<div class="odd"><b>${DICE[i].name}</b><div class="share"><i style="width:${r.win / .36}%"></i><u style="width:${r.draw / .36}%"></u></div>
    <span>You win ${r.win} of 36, lose ${r.lose}${r.draw ? `, tie ${r.draw}` : ''}.${r.win > r.lose ? ' You’re favoured.' : ''}</span></div>`).join('');
  if (spots === 18 && results.filter(r => r.win > r.lose).length >= 2) win('forge');
}
$('#faces').onclick = e => { const b = e.target.closest('button'); if (b) { mine[b.dataset.f] = (mine[b.dataset.f] + 1) % 7; drawForge(b.dataset.f); } };

choose(0);
newCase();
drawForge();
