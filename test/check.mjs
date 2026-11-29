// node test/check.mjs  - renders every switch and checks the sound and the data around it.
import { SWITCHES } from '../src/engine/switches.js';
import { buildBank } from '../src/engine/bank.js';
import { centroid, punchOf, peakOf, renderMouse, SR } from '../src/engine/synth.js';
import { encodeShare, decodeShare, DEFAULT_PARTS } from '../src/engine/parts.js';
import { panFor, classOf, isPrintable, BOARD } from '../src/shared/keys.js';
import { chordAt, noteFor, PROGRESSIONS } from '../src/engine/music.js';
import { encodeWav } from '../src/engine/wav.js';
import { t40 } from './tone.mjs';

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('  FAIL', msg); } };
const verbose = process.argv.includes('-v');

console.log('switches');
const rows = [];
for (const s of SWITCHES) {
  const t0 = performance.now();
  const bank = buildBank(s);
  const ms = performance.now() - t0;
  const all = bank.kind === 'note' ? bank.notes : Object.values(bank.press).flat().concat(Object.values(bank.release).flat());
  for (const b of all) {
    ok(b.length > 100, `${s.id}: empty buffer`);
    ok(b.every(Number.isFinite), `${s.id}: NaN in buffer`);
    ok(peakOf(b) <= 1.0001, `${s.id}: clips (${peakOf(b).toFixed(2)})`);
  }
  const a = bank.kind === 'note' ? bank.notes[0] : bank.press.alpha[0];
  const row = { id: s.id, ms: Math.round(ms), len: Math.round((a.length / SR) * 1000), c: Math.round(centroid(a)), punch: punchOf(a).toFixed(3) };
  if (bank.kind === 'switch') {
    row.rel = (punchOf(bank.release.alpha[0]) / punchOf(a)).toFixed(2);
    row.space = (punchOf(bank.press.space[0]) / punchOf(a)).toFixed(2);
    row.cs = Math.round(centroid(bank.press.space[0]));
  }
  rows.push(row);
  ok(ms < 400, `${s.id}: slow render ${ms.toFixed(0)} ms`);
}
if (verbose) console.table(rows);
const c = Object.fromEntries(rows.map((r) => [r.id, r.c]));
ok(c['deep-cocoa'] < c['ink-brass'], `thock should be darker than brass (${c['deep-cocoa']} vs ${c['ink-brass']})`);
ok(c['cloud-nine'] < c['bluebird'], `cloud nine should be darker than bluebird`);
ok(c['deep-cocoa'] < c['silver-bullet'], `deep cocoa darker than silver bullet`);
const r = Object.fromEntries(rows.map((x) => [x.id, x]));
ok(+r['library'].rel < +r['marble-run'].rel, 'silent switch releases quieter');
ok(rows.filter((x) => x.cs).every((x) => x.cs < x.c * 1.15), 'space bars are not brighter than letters');
// A keystroke is over in a few dozen ms. A long ringing tail is what made v0.1 sound like a marimba.
for (const s of SWITCHES.filter((x) => x.kind === 'switch' && x.family !== 'vintage' && x.parts.lube > 0.5)) {
  const t = t40(buildBank(s).press.alpha[0]);
  ok(t < 90, `${s.id} rings too long: ${t} ms to -40 dB`);
}
console.log(`  ${SWITCHES.length} switches, slowest ${Math.max(...rows.map((x) => x.ms))} ms`);

console.log('mouse');
for (const k of ['left', 'right', 'middle', 'wheel']) {
  const b = renderMouse(k, false, 1);
  ok(b.every(Number.isFinite) && peakOf(b) > 0.05, `mouse ${k}`);
}

console.log('share codes');
const code = encodeShare('Velvet Anvil', { ...DEFAULT_PARTS, plate: 'brass', caps: 'ceramic', spring: 0.8, color: '#ff7a1a' });
const back = decodeShare(code);
ok(back && back.name === 'Velvet Anvil' && back.parts.plate === 'brass' && back.parts.caps === 'ceramic', `round trip ${code}`);
ok(Math.abs(back.parts.spring - 0.8) < 0.03, 'spring survives');
ok(decodeShare('nonsense') === null, 'rejects junk');

console.log('keys');
ok(panFor(16) < -0.5 && panFor(25) > 0.3, 'Q is left, P is right');
ok(Math.abs(panFor(57)) < 0.25, 'space is near the middle');
ok(classOf(57) === 'space' && classOf(28) === 'enter' && classOf(42) === 'mod' && classOf(30) === 'alpha', 'classes');
ok(isPrintable(30) && !isPrintable(42), 'printable');
ok(BOARD.every((row) => Math.abs(row.reduce((s, k) => s + (k[2] || 1), 0) - 16) < 0.01), 'every row is 16 units');

console.log('music');
for (const p of Object.keys(PROGRESSIONS)) {
  const ch = chordAt(p, 0, 0);
  ok(ch.notes.length >= 3, `progression ${p}`);
  const n = noteFor(ch, 16, 'C');
  ok(n >= 48 && n <= 96, `note in range for ${p}: ${n}`);
}

console.log('wav');
const wav = encodeWav([new Float32Array([0, 0.5, -0.5, 1])], SR);
ok(wav.length === 44 + 8 && String.fromCharCode(...wav.slice(0, 4)) === 'RIFF', 'wav header');

console.log(fails ? `\n${fails} FAILED` : '\nALL GOOD');
process.exit(fails ? 1 : 0);
