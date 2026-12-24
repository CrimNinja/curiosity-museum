import { OPEN_HZ, cents, fretLength, harmonic, noteFor, pluckSamples, shapeAt, sweetFor, SWEET } from './string.js';
import { openRoom, hangQuests, calm } from '../../js/room-shell.js';

openRoom('strings');
const $ = s => document.querySelector(s);
const WAVES = 8;

const win = hangQuests('strings', [
  { id: 'octave', title: 'The same note, higher', ask: 'Pluck a note that sounds like the open string’s own child: the same note, one octave up.',
    hint: 'Try a very simple fraction of the string.',
    why: 'Half the string swings twice as fast. Double the speed is so close a match that nearly every musical tradition treats the two as the same note. On a guitar, it’s the twelfth fret.' },
  { id: 'fifth', title: 'The sweetest neighbour', ask: 'Leave exactly two thirds of the string free, and pluck it.',
    hint: 'Move the finger one third of the way along. The readout tells you when you land on a simple fraction.',
    why: 'This is a perfect fifth. The two notes line up every third swing of one and second swing of the other, and ears enjoy small numbers. Stories credit Pythagoras with noticing.' },
  { id: 'hush', title: 'Hush the even waves', ask: 'Pluck so that waves 2, 4, 6 and 8 all vanish, without tapping any of them off.',
    hint: 'Wave 2 has a point that never moves. What if you pulled the string right there?',
    why: 'Every even wave stands still at the middle. Pulling there can’t set it moving, so only odd waves sound, and the note turns hollow, a little like a clarinet.' },
  { id: 'ghost', title: 'The note that isn’t there', ask: 'Silence wave 1, the deepest, then pluck. Which note do you hear?',
    hint: 'Leave waves 2 to 8 on. Hum the note you hear, then switch wave 1 back on and compare.',
    why: 'Most people still hear the same note. The gaps between the other waves point to it, and your brain fills it in. Small phone speakers rely on this trick to suggest bass they can’t play.' },
  { id: 'by-ear', title: 'Trust your ear', ask: 'Listen to a mystery note, then slide the finger and pluck until yours matches.',
    extra: '<div class="row"><button type="button" id="mystery">Play the mystery note</button><span id="heard" role="status"></span></div>',
    hint: 'Overshoot on purpose, then come back. Halving the gap each time gets you there in about six plucks.',
    why: 'You tuned by ear, as players did long before electronic tuners. The frets are set so each step multiplies the speed by the same amount, about 1.06.' },
]);

let finger = 0, where = .22, muted = new Set(), pull = 0, dragging = null, pluckedAt = null, struck = { p: .22, length: 1, pull: 1 };
let mystery = null;
const length = () => 1 - finger;

// ---- Sound ----
let audio, voice;
function sound(hz, p, silent = new Set()) {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const { samples } = pluckSamples({ hz, p, muted: silent, rate: audio.sampleRate });
  const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
  buffer.copyToChannel(samples, 0);
  if (voice) { voice.gain.gain.setTargetAtTime(0, audio.currentTime, .015); }
  const src = audio.createBufferSource(), gain = audio.createGain();
  src.buffer = buffer;
  src.connect(gain).connect(audio.destination);
  src.start();
  voice = { gain };
}

function pluck(height = 1) {
  struck = { p: where, length: length(), pull: height };
  pluckedAt = performance.now();
  try { sound(OPEN_HZ / length(), where, muted); } catch { /* no audio device: the picture still works */ }
  const sweet = sweetFor(length());
  if (sweet?.name === 'octave') win('octave');
  if (sweet?.name === 'fifth') win('fifth');
  if (Math.abs(where - .5) < .006 && !muted.size) win('hush');
  if (muted.has(1) && muted.size === 1) win('ghost');
  if (mystery !== null) {
    const off = cents(mystery / length());   // above zero: this pluck is too high
    if (Math.abs(off) < 25) { $('#heard').textContent = 'That’s the one.'; win('by-ear'); mystery = null; }
    else $('#heard').textContent = `${Math.abs(off) < 120 ? 'Very close, but too' : 'Too'} ${off > 0 ? 'high' : 'low'}.`;
  }
  wake();
}

// ---- Picture ----
const canvas = $('#string'), ctx = canvas.getContext('2d');
let W, H, dpr, raf = 0;
const pad = () => Math.max(26, W * .05);
const xAt = f => pad() + f * (W - 2 * pad());
const fAt = x => (x - pad()) / (W - 2 * pad());

function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  paint();
}

function paint(now = performance.now()) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const mid = H * .5, reach = H * .34;
  // frets, with the inlaid markers a guitar has
  for (let f = 1; f <= 20; f++) {
    ctx.fillStyle = '#b9a98a';
    ctx.fillRect(xAt(1 - fretLength(f)) - 1.5, 0, 3, H);
    if ([3, 5, 7, 9, 12, 15, 17, 19].includes(f)) {
      ctx.fillStyle = '#fffdf866';
      const x = xAt(1 - (fretLength(f) + fretLength(f - 1)) / 2);
      for (const y of f === 12 ? [H * .2, H * .8] : [H * .8]) { ctx.beginPath(); ctx.arc(x, y, Math.min(6, W / 130), 0, 7); ctx.fill(); }
    }
  }
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(xAt(0) - 6, 0, 6, H);
  ctx.fillRect(xAt(1), 0, 6, H);

  const x0 = xAt(finger), x1 = xAt(1), n = 160;
  let y = () => 0, swinging = false;
  if (dragging === 'string') y = s => (s < where ? s / where : (1 - s) / (1 - where)) * pull;
  else if (pluckedAt !== null) {
    const t = (now - pluckedAt) / 1000;
    if (t < 4.5) {
      swinging = true;
      const cycles = t * OPEN_HZ / 100 / struck.length;      // one hundredth of true speed
      const { p, pull: height } = struck;
      y = s => shapeAt(s, cycles, p, muted, t * .7) * height * reach * Math.min(1, (4.5 - t) * 2);
      if (!calm) {
        ctx.strokeStyle = '#f7b52c3d'; ctx.lineWidth = 2;   // where it has just been
        for (let g = 1; g <= 5; g++) stroke(s => shapeAt(s, Math.max(0, cycles - g * .035), p, muted, t * .7) * height * reach * Math.min(1, (4.5 - t) * 2));
      }
    } else pluckedAt = null;
  }
  function stroke(fn) {
    ctx.beginPath();
    ctx.moveTo(xAt(0), mid);
    for (let i = 0; i <= n; i++) ctx.lineTo(x0 + (x1 - x0) * i / n, mid + fn(i / n));
    ctx.stroke();
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1a0a07'; ctx.lineWidth = 5; ctx.save(); ctx.translate(0, 5); stroke(y); ctx.restore();
  ctx.strokeStyle = '#fbe3a4'; ctx.lineWidth = 4; stroke(y);

  // the finger
  ctx.fillStyle = '#d9932a'; ctx.beginPath(); ctx.roundRect(x0 - 13, mid - 46, 26, 62, 13); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.roundRect(x0 - 8, mid - 40, 7, 40, 4); ctx.fill();
  // where the pluck will land
  if (!swinging && !dragging) {
    const px = x0 + (x1 - x0) * where;
    ctx.fillStyle = '#58bdb3'; ctx.beginPath(); ctx.arc(px, mid, 9, 0, 7); ctx.fill();
    ctx.font = '700 16px "Anek Latin", sans-serif'; ctx.fillStyle = '#fffdf8';
    ctx.textAlign = px > W - 90 ? 'right' : px < 90 ? 'left' : 'center';
    ctx.fillText('Pull here', px, mid + 38);
  }
  return swinging;
}

function wake() {
  cancelAnimationFrame(raf);
  const step = now => { if (paint(now) || dragging) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}

// ---- Readouts ----
$('#waves').innerHTML = Array.from({ length: WAVES }, (_, i) => {
  const d = Array.from({ length: 41 }, (_, j) => `${j ? 'L' : 'M'}${j * 2.5} ${(16 - 12 * Math.sin((i + 1) * Math.PI * j / 40)).toFixed(1)}`).join('');
  return `<button type="button" data-n="${i + 1}"><span class="level"><i></i></span><svg viewBox="0 0 100 32" preserveAspectRatio="none" height="26" aria-hidden="true"><path d="${d}"/></svg><span>${i + 1}</span></button>`;
}).join('');

function read() {
  const hz = OPEN_HZ / length(), note = noteFor(hz), sweet = sweetFor(length());
  $('#note').textContent = note.name;
  const cent = note.off ? `, ${Math.abs(note.off)} cents ${note.off > 0 ? 'above' : 'below'} the piano’s` : '';
  $('#ratio').textContent = `${sweet && sweet.bottom > 1 ? `Exactly ${sweet.top}/${sweet.bottom} of the string: ${/^[aeiou]/.test(sweet.name) ? 'an' : 'a'} ${sweet.name}.` : length() === 1 ? 'The whole string.' : `${(length() * 100).toFixed(1)}% of the string.`} ${Math.round(hz)} swings a second${cent}.`;
  const strength = n => Math.abs(harmonic(n, where)) * n;
  const top = Math.max(...Array.from({ length: WAVES }, (_, i) => strength(i + 1)));
  document.querySelectorAll('#waves button').forEach(b => {
    const n = +b.dataset.n, s = strength(n) / top;
    b.querySelector('i').style.height = `${s < .001 ? 0 : s * 100}%`;
    b.setAttribute('aria-pressed', !muted.has(n));
    b.setAttribute('aria-label', `Wave ${n}, ${Math.round(s * 100)}% as strong as the loudest`);
  });
  $('#finger').value = finger;
  $('#finger').setAttribute('aria-valuetext', `${(length() * 100).toFixed(1)}% of the string left free`);
  $('#where').value = where;
}

function setFinger(f) {
  finger = Math.min(.7, Math.max(0, f));
  const near = SWEET.find(s => Math.abs(s.top / s.bottom - length()) < .006);
  if (near) finger = 1 - near.top / near.bottom;
  read();
}
function setWhere(p) {
  where = Math.min(.96, Math.max(.04, p));
  if (Math.abs(where - .5) < .015) where = .5;
  read();
}

// ---- Hands ----
canvas.addEventListener('pointerdown', e => {
  const x = e.offsetX;
  dragging = Math.abs(x - xAt(finger)) < 26 && Math.abs(e.offsetY - H / 2) < 70 ? 'finger' : x > xAt(finger) ? 'string' : null;
  if (!dragging) return;
  canvas.setPointerCapture(e.pointerId);
  if (dragging === 'string') { setWhere((fAt(x) - finger) / length()); pull = 0; }
  pluckedAt = null;
  wake();
});
canvas.addEventListener('pointermove', e => {
  if (dragging === 'finger') setFinger(fAt(e.offsetX));
  if (dragging === 'string') { setWhere((fAt(e.offsetX) - finger) / length()); pull = Math.max(-H * .34, Math.min(H * .34, e.offsetY - H / 2)); }
});
const release = e => {
  const was = dragging;
  dragging = null;
  if (was === 'string' && e.type === 'pointerup') { const h = pull / (H * .34); pluck(Math.abs(h) < .15 ? .6 : h); }
  wake();
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
$('#finger').oninput = e => { setFinger(+e.target.value); pluckedAt = null; wake(); };
$('#where').oninput = e => { setWhere(+e.target.value); pluckedAt = null; wake(); };
$('#pluck').onclick = () => pluck(-.9);
$('#waves').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const n = +b.dataset.n;
  muted.has(n) ? muted.delete(n) : muted.add(n);
  read();
  if (!(muted.has(1) && muted.size === 1)) pluck(-.9); else wake();
};
let target = null;
$('#mystery').onclick = () => {
  if (mystery === null) { let next; do next = fretLength(1 + Math.floor(Math.random() * 12)); while (next === target); mystery = target = next; }
  $('#heard').textContent = 'Now find it.';
  sound(OPEN_HZ / mystery, .22);
};

new ResizeObserver(resize).observe(canvas);
document.fonts?.ready.then(() => paint());
read();
