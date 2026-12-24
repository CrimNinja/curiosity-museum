import { ROOMS } from './rooms.js';
import { hasStamp, clearStamps, FLOWER } from './stamps.js';
import { makeKolam, trace, loopPath } from '../rooms/kolam/kolam.js';

const $ = s => document.querySelector(s);

// A carved teak doorway around whatever the room shows
const doorway = (room, i) => `<svg viewBox="0 0 280 330" aria-hidden="true">
  <path d="M0 330V44Q0 24 20 24H260Q280 24 280 44V330Z" fill="#4b2415"/>
  <path d="M0 330V44Q0 24 20 24H34V330Z" fill="#6d3a22"/>
  <path d="M12 0H268L280 26H0Z" fill="#6d3a22"/><path d="M0 26H280V34H0Z" fill="#33170c"/>
  ${Array.from({ length: 9 }, (_, n) => `<circle cx="${28 + n * 28}" cy="13" r="6" fill="#f7b52c"/>`).join('')}
  <g transform="translate(40 50)"><clipPath id="arch${i}"><path d="M0 280V60Q0 34 26 30Q78 26 100 0Q122 26 174 30Q200 34 200 60V280Z"/></clipPath>
  <g clip-path="url(#arch${i})">${room.door()}<path class="glow" d="M0 0H200V280H0Z" fill="#2a1420"/><path d="M0 0H12V280H0Z" fill="#2a142055"/></g></g></svg>`;

$('#rooms').innerHTML = ROOMS.map((r, i) => `<a href="rooms/${r.id}/"><span class="label"><b>${r.name}</b><span>${r.invite}</span></span>${doorway(r, i)}</a>`).join('');

// The threshold kolam: 4 by 19 dots share no common factor, so it is a single line
const k = makeKolam(4, 19), size = 60;
$('#threshold').setAttribute('viewBox', `0 0 ${19 * size} ${4 * size}`);
$('#threshold').innerHTML = k.dots.map(d => `<circle cx="${(d.c + .5) * size}" cy="${(d.r + .5) * size}" r="5"/>`).join('')
  + trace(k).map(l => `<path pathLength="1" d="${loopPath(k, l, size)}"/>`).join('');

function drawTicket() {
  const total = ROOMS.reduce((s, r) => s + r.quests.length, 0);
  const got = ROOMS.reduce((s, r) => s + r.quests.filter(q => hasStamp(r.id, q)).length, 0);
  $('#tally').textContent = got === 0 ? `Each room hides ${ROOMS[0].quests.length} things to find. Find one and your ticket is stamped.`
    : got === total ? `All ${total} stamps. Now go and show somebody.` : `${got} of ${total} stamps so far.`;
  $('#fresh').hidden = got === 0;
  $('#stamps').innerHTML = ROOMS.map(r => `<a href="rooms/${r.id}/" style="--accent:${r.colour}"><span><b>${r.name}</b><br>${r.teaches}</span>
    <span class="set" role="img" aria-label="${r.quests.filter(q => hasStamp(r.id, q)).length} of ${r.quests.length} stamps">${r.quests.map(q => `<span class="stamp ${hasStamp(r.id, q) ? 'won' : ''}">${FLOWER}</span>`).join('')}</span></a>`).join('');
}
$('#fresh').onclick = () => { clearStamps(); drawTicket(); };
drawTicket();
addEventListener('pageshow', drawTicket);
