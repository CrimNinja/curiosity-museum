// The physics of a plucked string.

export const OPEN_HZ = 110;   // the guitar's A string
export const PARTIALS = 24;

// A string pulled into a triangle at fraction p (0 to 1) is a sum of sine waves.
// This is the strength of wave n, for a pull of height 1.
export function harmonic(n, p) {
  return 2 * Math.sin(n * Math.PI * p) / (n * n * Math.PI * Math.PI * p * (1 - p));
}

// Height of the string at x (0 to 1) after `cycles` swings of the slowest wave.
export function shapeAt(x, cycles, p, muted = new Set(), damp = 0) {
  let y = 0;
  for (let n = 1; n <= PARTIALS; n++) {
    if (muted.has(n)) continue;
    y += harmonic(n, p) * Math.sin(n * Math.PI * x) * Math.cos(2 * Math.PI * n * cycles) * Math.exp(-damp * (.6 + .4 * n));
  }
  return y;
}

const NOTES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯'];
export const cents = ratio => 1200 * Math.log2(ratio);
export function noteFor(hz) {
  const semis = cents(hz / OPEN_HZ) / 100, near = Math.round(semis);
  return { name: NOTES[((near % 12) + 12) % 12], off: Math.round((semis - near) * 100) };
}

// Fractions of the string whose note sits sweetly with the open string
export const SWEET = [
  { top: 1, bottom: 1, name: 'open string' },
  { top: 5, bottom: 6, name: 'minor third' },
  { top: 4, bottom: 5, name: 'major third' },
  { top: 3, bottom: 4, name: 'fourth' },
  { top: 2, bottom: 3, name: 'fifth' },
  { top: 3, bottom: 5, name: 'major sixth' },
  { top: 1, bottom: 2, name: 'octave' },
];
export const sweetFor = (length, tol = .0025) => SWEET.find(s => Math.abs(s.top / s.bottom - length) < tol);

export const fretLength = fret => 2 ** (-fret / 12);

// Samples of the plucked note. Higher waves fade sooner, as they do on a real string.
export function pluckSamples({ hz, p, muted = new Set(), rate = 44100, seconds = 2.6 }) {
  const out = new Float32Array(Math.floor(rate * seconds));
  for (let n = 1; n <= PARTIALS; n++) {
    const f = hz * n;
    if (muted.has(n) || f > rate / 2.2) continue;
    // Loudness follows the string's speed, so each wave is weighted by n
    const amp = harmonic(n, p) * n, w = 2 * Math.PI * f / rate, decay = Math.exp(-(1.1 + .42 * n) / rate);
    const k = 2 * Math.cos(w) * decay, d2 = decay * decay;
    let y1 = 0, y2 = -amp * Math.sin(w) / decay;
    for (let i = 0; i < out.length; i++) { const y = k * y1 - d2 * y2; out[i] += y; y2 = y1; y1 = y; }
  }
  const attack = rate * .003, release = rate * .05;
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, i / attack, (out.length - i) / release);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  // One fixed scale, so silencing waves really does make the note quieter
  const scale = .22;
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] * scale));
  return { samples: out, peak: peak * scale };
}
