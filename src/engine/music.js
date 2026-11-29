// Score mode: typing plays notes that always fit the chord underneath.
import { panFor, rowFor } from '../shared/keys.js';

const QUALITY = {
  maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], dom7: [0, 4, 7, 10], sus2: [0, 2, 7], add9: [0, 4, 7, 14],
};
const SUFFIX = { maj: '', min: 'm', maj7: 'maj7', min7: 'm7', dom7: '7', sus2: 'sus2', add9: 'add9' };

// [semitones above the key, quality]
export const PROGRESSIONS = {
  sunny: { name: 'Sunny', chords: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']] },
  dreamy: { name: 'Dreamy', chords: [[0, 'maj7'], [5, 'maj7'], [4, 'min7'], [9, 'min7']] },
  lofi: { name: 'Lo-fi', chords: [[2, 'min7'], [7, 'dom7'], [0, 'maj7'], [9, 'min7']] },
  night: { name: 'Night', chords: [[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'sus2']] },
};

export const KEYS = { C: 0, D: 2, Eb: 3, E: 4, F: 5, G: 7, A: 9, Bb: 10 };
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function chordAt(progId, index, key = 'C') {
  const prog = PROGRESSIONS[progId] || PROGRESSIONS.sunny;
  const [deg, q] = prog.chords[((index % prog.chords.length) + prog.chords.length) % prog.chords.length];
  const root = 48 + ((KEYS[key] ?? 0) + deg) % 12;
  return { name: NAMES[root % 12] + SUFFIX[q], root, notes: QUALITY[q].map((i) => root + i), quality: q };
}

const PENTA = [0, 2, 4, 7, 9];

/** A melody note for a key: left keys low, right keys high, top rows a little higher. */
export function noteFor(chord, code, key = 'C') {
  const x = (panFor(code) + 1) / 2;
  const row = rowFor(code);
  const pool = [];
  const base = 60 + (KEYS[key] ?? 0);
  if (chord) {
    for (let o = 0; o < 2; o++) for (const n of chord.notes) pool.push(((n % 12) + 60 + o * 12));
    // passing notes from the pentatonic make lines move more freely
    for (const p of [2, 9]) pool.push(base + p + 12);
  } else {
    for (let o = 0; o < 2; o++) for (const p of PENTA) pool.push(base + p + o * 12);
  }
  pool.sort((a, b) => a - b);
  const uniq = [...new Set(pool)];
  const i = Math.round(x * (uniq.length - 1));
  let n = uniq[Math.max(0, Math.min(uniq.length - 1, i))];
  if (row === 0) n += 12;
  if (row === 4) n -= 12;
  while (n > 91) n -= 12;
  while (n < 48) n += 12;
  return n;
}

export const rateFor = (midi, ref = 72) => Math.pow(2, (midi - ref) / 12);
export const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
export const noteName = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
