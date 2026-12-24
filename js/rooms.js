// Every room in the museum, in walking order. Add an entry here and the lobby
// grows a doorway, the sign grows a link and the ticket grows a row of stamps.
// `quests` lists the ids of the room's stamps; `door` is what a visitor glimpses
// through the doorway, drawn on a 200 x 280 canvas.
import { makeKolam, trace, loopPath } from '../rooms/kolam/kolam.js';
import { shapeAt } from '../rooms/strings/string.js';

const kolamDoor = () => {
  const k = makeKolam(5, 3);
  const path = trace(k).map(l => loopPath(k, l, 46)).join('');
  return `<rect width="200" height="280" fill="#9c2f20"/><path d="M0 0H200V40H0Z" fill="#74200f"/>
    <g transform="translate(31 45)"><path d="${path}" fill="none" stroke="#fffdf8" stroke-width="5"/>
    ${k.dots.map(d => `<circle cx="${(d.c + .5) * 46}" cy="${(d.r + .5) * 46}" r="4.5" fill="#f7b52c"/>`).join('')}</g>`;
};

const die = (x, y, s, turn, [front, top, side], pips) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">
  <path d="M-40-20 0-42 40-20 0 2Z" fill="${top}"/><path d="M-40-20 0 2V48L-40 26Z" fill="${front}"/><path d="M40-20 0 2V48L40 26Z" fill="${side}"/>
  <g fill="#fffdf8">${pips.map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="5" ry="6"/>`).join('')}<ellipse cx="0" cy="-20" rx="8" ry="4.5"/></g></g>`;
const diceDoor = () => `<rect width="200" height="280" fill="#f7b52c"/><path d="M0 205H200V280H0Z" fill="#dd8f16"/>
  <ellipse cx="112" cy="238" rx="74" ry="13" fill="#a9610a"/>
  ${die(100, 190, 1.35, 0, ['#4a1d3f', '#73325f', '#2f0f29'], [[-28, -4], [-12, 26], [-20, 11], [12, 12], [28, 4], [12, 34], [28, 26]])}
  ${die(118, 82, .95, 24, ['#9c2f20', '#c9503a', '#74200f'], [[-20, 4], [-20, 22], [20, 14]])}`;

const stringsDoor = () => {
  const strings = [0, 1, 2, 3, 4, 5].map(i => {
    const x = 60 + i * 16;
    if (i !== 2) return `<path d="M${x} 0V280" stroke="#f3dca2" stroke-width="${4 - i * .5}"/>`;
    const side = sign => Array.from({ length: 41 }, (_, j) => `${j ? 'L' : 'M'}${(x + sign * 9 * shapeAt(j / 40, 0, .5)).toFixed(1)} ${j * 7}`).join('');
    return `<path d="${side(1)}${side(-1)}" fill="none" stroke="#fffdf8" stroke-width="2.5"/>`;
  }).join('');
  return `<rect width="200" height="280" fill="#d98a3d"/><path d="M0 0H200V74H0Z" fill="#3b1a14"/><path d="M0 24H200M0 50H200" stroke="#d8c9a8" stroke-width="3"/>
    <circle cx="100" cy="164" r="66" fill="#8a4316"/><circle cx="100" cy="164" r="57" fill="none" stroke="#f3dca2" stroke-width="3" stroke-dasharray="7 5"/>
    <circle cx="100" cy="164" r="48" fill="#2a1420"/>${strings}`;
};

export const ROOMS = [
  {
    id: 'kolam', name: 'The kolam floor', short: 'Kolam', teaches: 'Knots, and a hidden rule about numbers',
    invite: 'Loop one line around every dot.', colour: '#9c2f20', door: kolamDoor,
    quests: ['one-line', 'rule', 'three-changes', 'trefoil', 'figure-eight'],
  },
  {
    id: 'dice', name: 'The cursed dice', short: 'Dice', teaches: 'Probability, and how to catch a liar',
    invite: 'Pick the best die. There isn’t one.', colour: '#4a1d3f', door: diceDoor,
    quests: ['ring', 'turn-the-curse', 'liar', 'liar-three', 'forge'],
  },
  {
    id: 'strings', name: 'The long string', short: 'String', teaches: 'Sound, and the fractions inside it',
    invite: 'Pull a guitar string and watch it slowly.', colour: '#0f5c60', door: stringsDoor,
    quests: ['octave', 'fifth', 'hush', 'ghost', 'by-ear'],
  },
];
