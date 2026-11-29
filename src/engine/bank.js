// Builds the set of samples one switch needs: every key class, several variations each,
// press and release, all levelled to the same loudness. Pure functions, no Web Audio.

import { renderSwitch, renderNote, punchOf, soften, peakOf, SR, CLASS_SHAPE } from './synth.js';
import { derive } from './parts.js';
import { CLASSES } from '../shared/keys.js';

export const VARIANTS = 5;
const TARGET = 0.15; // RMS of an average key's first 40 ms

export function buildBank(spec, sr = SR) {
  if (spec.kind === 'note') {
    const notes = [];
    for (let v = 0; v < 3; v++) notes.push(renderNote(spec.inst, v + 1, sr));
    const g = TARGET * 1.1 / Math.max(1e-6, avg(notes.map((b) => punchOf(b, sr))));
    notes.forEach((b) => level(b, g));
    return { kind: 'note', notes, sr };
  }
  const d = derive(spec.parts, spec.tweak);
  const press = {}, release = {};
  for (const cls of CLASSES) {
    press[cls] = [];
    release[cls] = [];
    for (let v = 0; v < VARIANTS; v++) {
      press[cls].push(renderSwitch(d, cls, false, v + 1, sr));
      release[cls].push(renderSwitch(d, cls, true, v + 1, sr));
    }
  }
  // Level each key class on its own, so a big key is always a touch louder than a letter
  // but never twice as loud, whatever the parts. Releases keep their ratio to the press.
  for (const cls of CLASSES) {
    const g = (TARGET * d.level * CLASS_SHAPE[cls].level) / Math.max(1e-6, avg(press[cls].map((b) => punchOf(b, sr))));
    press[cls].forEach((b) => level(b, g));
    release[cls].forEach((b) => level(b, g));
  }
  return { kind: 'switch', press, release, sr, dsp: d };
}

function level(buf, g) {
  for (let i = 0; i < buf.length; i++) buf[i] *= g;
  if (peakOf(buf) > 0.6) soften(buf, 0.92);
  return buf;
}

const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
