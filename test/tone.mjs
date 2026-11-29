// node test/tone.mjs  - how "keyboard-like" each switch is: real keystrokes are short and noisy,
// a struck bar or string is long and tonal. Prints decay time and tail flatness per switch.
import { SWITCHES } from '../src/engine/switches.js';
import { buildBank } from '../src/engine/bank.js';
import { SR } from '../src/engine/synth.js';

/** ms from the peak until the 2 ms RMS envelope is 40 dB down. */
export function t40(buf, sr = SR) {
  const w = Math.round(sr * 0.002);
  const env = [];
  for (let i = 0; i + w <= buf.length; i += w) {
    let s = 0;
    for (let k = 0; k < w; k++) s += buf[i + k] ** 2;
    env.push(Math.sqrt(s / w));
  }
  const pk = env.indexOf(Math.max(...env));
  let i = pk;
  while (i < env.length && env[i] > env[pk] * 0.01) i++;
  return (i - pk) * 2;
}

/** Spectral flatness (0 = pure tone, ~0.6 = white noise) of the tail 12-60 ms after the peak, 150 Hz-8 kHz. */
export function tailFlatness(buf, sr = SR) {
  let pk = 0;
  for (let i = 0; i < buf.length; i++) if (Math.abs(buf[i]) > Math.abs(buf[pk])) pk = i;
  const a = pk + Math.round(sr * 0.012), N = 2048;
  const seg = new Float32Array(N);
  for (let i = 0; i < N && a + i < buf.length; i++) seg[i] = buf[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  let logSum = 0, sum = 0, n = 0;
  for (let k = Math.ceil((150 * N) / sr); k < (8000 * N) / sr; k++) {
    let re = 0, im = 0;
    for (let i = 0; i < N; i++) { const p = (2 * Math.PI * k * i) / N; re += seg[i] * Math.cos(p); im -= seg[i] * Math.sin(p); }
    const m = re * re + im * im + 1e-20;
    logSum += Math.log(m); sum += m; n++;
  }
  return Math.exp(logSum / n) / (sum / n);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const rows = SWITCHES.filter((s) => s.kind === 'switch').map((s) => {
    const b = buildBank(s);
    const a = b.press.alpha[0];
    return { id: s.id, t40: t40(a), flat: +tailFlatness(a).toFixed(3), relT40: t40(b.release.alpha[0]) };
  });
  console.table(rows);
}
