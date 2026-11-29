// thockyard synthesizer. Pure DSP: no Web Audio, no DOM, so it runs in Node tests too.
// Every sound is built from physics-shaped parts: a bottom-out transient, damped resonant
// modes for plate, case and keycap, a stem thump, a spring ping, and stabilizer rattle.

export const SR = 48000;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function biquad(type, f, q, sr) {
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
  const cw = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; }
  else if (type === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; }
  else { b0 = alpha; b1 = 0; b2 = -alpha; }
  const a0 = 1 + alpha;
  const a1 = (-2 * cw) / a0;
  const a2 = (1 - alpha) / a0;
  b0 /= a0; b1 /= a0; b2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/** A damped sine (one resonant mode), rendered with a rotating phasor. */
export function addMode(buf, startSec, f, amp, decayMs, sr = SR, phase = 0, attackMs = 0.12) {
  if (!(f > 20) || f > sr * 0.45 || !amp || !(decayMs > 0)) return;
  const n0 = Math.max(0, Math.round(startSec * sr));
  const tau = (decayMs / 1000) * sr;
  const len = Math.min(buf.length - n0, Math.ceil(tau * 7));
  const w = (2 * Math.PI * f) / sr;
  const c = Math.cos(w), s = Math.sin(w);
  const r = Math.exp(-1 / tau);
  const att = Math.max(1, Math.round((attackMs / 1000) * sr));
  let re = Math.cos(phase), im = Math.sin(phase), env = amp;
  for (let i = 0; i < len; i++) {
    buf[n0 + i] += env * (i < att ? i / att : 1) * im;
    const nre = re * c - im * s;
    im = re * s + im * c;
    re = nre;
    env *= r;
  }
}

/** A sine whose pitch falls from f0 to f1: the body "thump" of a key landing. */
function addThump(buf, startSec, f0, f1, glideMs, amp, decayMs, sr = SR) {
  if (!amp || !(decayMs > 0)) return;
  const n0 = Math.round(startSec * sr);
  const tau = (decayMs / 1000) * sr;
  const len = Math.min(buf.length - n0, Math.ceil(tau * 7));
  const g = (glideMs / 1000) * sr;
  const att = Math.round(0.0003 * sr);
  let ph = 0, env = amp;
  const r = Math.exp(-1 / tau);
  for (let i = 0; i < len; i++) {
    const f = f1 + (f0 - f1) * Math.exp(-i / g);
    ph += (2 * Math.PI * f) / sr;
    buf[n0 + i] += env * (i < att ? i / att : 1) * Math.sin(ph);
    env *= r;
  }
}

/** Filtered noise burst: the instant of contact. */
function addNoise(buf, startSec, durMs, amp, fc, q, rand, sr = SR, type = 'bp', stages = 2) {
  if (!amp || !(durMs > 0)) return;
  const n0 = Math.max(0, Math.round(startSec * sr));
  const tau = (durMs / 1000) * sr;
  const len = Math.min(buf.length - n0, Math.ceil(tau * 6) + 8);
  const filt = biquad(type, fc, q, sr);
  const filt2 = stages > 1 ? biquad(type, fc, q, sr) : (x) => x;
  const att = Math.max(1, Math.round(0.00008 * sr));
  // narrow filters pass less energy; give some of it back
  const gain = type === 'bp' ? 1.6 * Math.sqrt(q) : 1;
  let env = amp * gain;
  const r = Math.exp(-1 / tau);
  for (let i = 0; i < len; i++) {
    const x = (rand() * 2 - 1) * env * (i < att ? i / att : 1);
    buf[n0 + i] += filt2(filt(x));
    env *= r;
  }
}

/** Noise that swells across a window: the scratch of an unlubed stem travelling. */
function addSwell(buf, startSec, durMs, amp, fc, q, rand, sr = SR) {
  if (!amp || !(durMs > 0)) return;
  const n0 = Math.max(0, Math.round(startSec * sr));
  const len = Math.min(buf.length - n0, Math.round((durMs / 1000) * sr));
  const filt = biquad('bp', fc, q, sr);
  for (let i = 0; i < len; i++) {
    const k = i / len;
    const env = Math.sin(Math.PI * k) * (0.6 + 0.4 * rand());
    buf[n0 + i] += filt((rand() * 2 - 1) * env) * amp * 2;
  }
}

function finish(buf, sr, lp = 18000, hp = 32) {
  const h = biquad('hp', hp, 0.7, sr);
  const l = lp < sr * 0.44 ? biquad('lp', lp, 0.707, sr) : null;
  for (let i = 0; i < buf.length; i++) buf[i] = l ? l(h(buf[i])) : h(buf[i]);
  // trim what's 50 dB under the peak (inaudible next to the click) and fade the tail
  let peak = 0;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  const floor = Math.max(2e-5, peak * 0.003);
  let end = buf.length;
  while (end > 64 && Math.abs(buf[end - 1]) < floor) end--;
  end = Math.min(buf.length, end + Math.round(0.003 * sr));
  const out = buf.slice(0, end);
  const fade = Math.min(out.length, Math.round(0.008 * sr));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

// Each key class lands a little differently: bigger keys are lower, longer and carry stabilizers.
export const CLASS_SHAPE = {
  alpha: { f: 1, dec: 1, thump: 1, stab: 0, level: 1, travel: 0 },
  mod: { f: 0.93, dec: 1.08, thump: 1.1, stab: 0.3, level: 1.04, travel: 0.2 },
  back: { f: 0.9, dec: 1.15, thump: 1.15, stab: 0.55, level: 1.12, travel: 0.3 },
  enter: { f: 0.86, dec: 1.2, thump: 1.2, stab: 0.65, level: 1.2, travel: 0.4 },
  space: { f: 0.7, dec: 1.45, thump: 1.35, stab: 1, level: 1.32, travel: 0.9 },
};

/**
 * Render one switch sound.
 * @param {object} d   DSP parameters from parts.derive()
 * @param {string} cls key class
 * @param {boolean} up release (true) or press (false)
 * @param {number} seed variation seed
 */
export function renderSwitch(d, cls, up, seed, sr = SR) {
  const rand = mulberry32(seed * 7919 + (up ? 104729 : 0) + cls.length * 31);
  const shape = CLASS_SHAPE[cls] || CLASS_SHAPE.alpha;
  const j = (amt) => 1 + (rand() * 2 - 1) * amt; // jitter
  const buf = new Float32Array(Math.round(sr * (cls === 'space' ? 0.5 : 0.36)));
  const F = shape.f * j(0.025);
  const dec = shape.dec;
  const tilt = up ? d.rel.bright : 1;
  const relAmp = up ? d.rel.amp : 1;

  if (!up) {
    const T = (d.travel + shape.travel + (rand() - 0.5) * 0.8) / 1000;
    // the fingertip landing on the cap, a moment before the stem bottoms out
    addNoise(buf, 0, 0.9, 0.12 * j(0.3), 1100 * F, 0.6, rand, sr, 'bp', 1);
    // scratch while the stem travels
    if (d.scratch) addSwell(buf, 0, T * 1000, d.scratch * j(0.3), 2600 * j(0.15), 0.9, rand, sr);
    // tactile bump, part way down
    if (d.bump) {
      const tb = T * 0.32;
      addNoise(buf, tb, 0.9, d.bump * 0.5 * j(0.15), 1500 * F, 1.1, rand, sr);
      addMode(buf, tb, 1050 * F * j(0.05), d.bump * 0.35, 3.5, sr, rand() * 6);
    }
    // click jacket snap
    if (d.click) {
      const tc = T * 0.45;
      const cf = (d.clickF || 4600) * j(0.04);
      addNoise(buf, tc, 0.55, d.click * j(0.1), cf, 1.6, rand, sr);
      addMode(buf, tc, cf * 1.13, d.click * 0.55, d.clickDec || 4, sr, rand() * 6);
      addMode(buf, tc, cf * 0.68, d.click * 0.3, (d.clickDec || 4) * 1.6, sr, rand() * 6);
      addNoise(buf, tc + 0.0009, 0.4, d.click * 0.45, cf * 1.2, 1.4, rand, sr);
    }
    impact(buf, T, d, F, dec, shape, 1, 1, rand, sr, j);
    if (shape.stab) stabilizer(buf, T, d, F, shape.stab, 1, rand, sr, j);
    if (d.bell && cls === 'enter') typewriterBell(buf, T + 0.035, rand, sr);
  } else {
    const T = 0.0006 + rand() * 0.0006;
    if (d.click) {
      const cf = (d.clickF || 4600) * 0.93 * j(0.04);
      addNoise(buf, T, 0.5, d.click * 0.55 * j(0.1), cf, 1.5, rand, sr);
      addMode(buf, T, cf * 1.1, d.click * 0.3, (d.clickDec || 4) * 0.8, sr, rand() * 6);
    }
    impact(buf, T + (d.click ? 0.002 : 0), d, F * tilt, dec * 0.62, shape, relAmp, 0.5, rand, sr, j);
    if (shape.stab) stabilizer(buf, T, d, F * tilt, shape.stab, 0.55, rand, sr, j);
  }
  return finish(buf, sr, d.lp);
}

// A real keystroke is short and noisy: a crack, a thud, and the board's resonances, all gone in
// a few dozen milliseconds. Resonances are bands of noise, not tones; tones are what make a
// struck bar or a piano, and an earlier version rang like one.
function impact(buf, T, d, F, dec, shape, amp, thumpScale, rand, sr, j) {
  const tr = d.tr;
  // the crack of plastic on plastic
  addNoise(buf, T, tr.dur * j(0.15), tr.amp * amp * j(0.1), tr.f * F * j(0.08), tr.q, rand, sr, 'bp', 1);
  if (d.tick) addNoise(buf, T, 0.22, d.tick * amp * j(0.15), 5200 * j(0.1), 0.7, rand, sr, 'hp', 1);
  // the low body: a thud under ~300 Hz, felt more than heard, one cycle of punch on top
  const th = d.thump.amp * shape.thump * amp * thumpScale * j(0.1);
  addNoise(buf, T, d.thump.dec * 0.3 * dec, th * 1.1, d.thump.f * F * 1.7, 0.7, rand, sr, 'lp', 2);
  addThump(buf, T, d.thump.f * F * 1.8, d.thump.f * F, 2.5, th * 0.5, 5 * dec, sr);
  // plate, keycap and case colour the noise
  for (const m of d.modes) addNoise(buf, T, m.dec * 0.5 * dec * j(0.1), m.amp * amp * j(0.15), m.f * F * j(0.03), m.q || 2.5, rand, sr, 'bp', 1);
  if (d.hollow.amp) addNoise(buf, T + 0.0004, d.hollow.dec * 0.35 * dec, d.hollow.amp * amp * j(0.12), d.hollow.f * Math.sqrt(F) * j(0.03), 2.2, rand, sr, 'bp', 1);
  // bare aluminium cases and dry springs really do ring, so those stay as quiet tones
  if (d.ring) addMode(buf, T, d.ring.f * j(0.01), d.ring.amp * amp * 0.6, d.ring.dec, sr, rand() * 6.28);
  if (d.ping.amp) {
    const pf = d.ping.f * j(0.01);
    const pa = d.ping.amp * (thumpScale < 1 ? 1.25 : 1) * j(0.2);
    addMode(buf, T + 0.001, pf, pa, d.ping.dec, sr, rand() * 6.28, 1.5);
    addMode(buf, T + 0.001, pf * 1.004, pa * 0.7, d.ping.dec * 0.9, sr, rand() * 6.28, 1.5);
  }
}

function stabilizer(buf, T, d, F, stab, amp, rand, sr, j) {
  // the second wire end lands a moment later
  const t2 = T + 0.0015 + rand() * 0.002;
  addNoise(buf, t2, d.tr.dur * 0.8, d.tr.amp * 0.45 * stab * amp, d.tr.f * F * 0.8, d.tr.q, rand, sr, 'bp', 1);
  for (const m of d.modes.slice(0, 2)) addNoise(buf, t2, m.dec * 0.4, m.amp * 0.35 * stab * amp, m.f * F * 0.97, m.q || 2.5, rand, sr, 'bp', 1);
  // wire rattle: tiny metal ticks
  const n = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const t = T + 0.004 + rand() * 0.012;
    const f = 2200 + rand() * 1600;
    addMode(buf, t, f, d.rattle * stab * amp * 0.4 * j(0.4), 1.5 + rand() * 2, sr, rand() * 6.28, 0.05);
    addNoise(buf, t, 0.3, d.rattle * stab * amp * 0.3, f, 2, rand, sr);
  }
}

function typewriterBell(buf, t, rand, sr) {
  const f = 2093;
  addMode(buf, t, f, 0.42, 900, sr, 0, 0.3);
  addMode(buf, t, f * 2.76, 0.16, 420, sr, 1, 0.3);
  addMode(buf, t, f * 5.4, 0.06, 180, sr, 2, 0.3);
  addMode(buf, t, f * 1.003, 0.2, 800, sr, 3, 0.3);
}

/** A pitched note (mallets, tines, glass, felt piano) at the reference pitch f0. */
export function renderNote(inst, seed, sr = SR) {
  const rand = mulberry32(seed * 104723 + 17);
  const j = (amt) => 1 + (rand() * 2 - 1) * amt;
  const f0 = inst.f0 || 523.25;
  if (inst.blip) return renderBlip(inst, f0, rand, sr);
  const longest = Math.max(...inst.partials.map((p) => p[2]));
  const buf = new Float32Array(Math.round(sr * Math.min(2.6, (longest / 1000) * 5 + 0.05)));
  const m = inst.mallet;
  if (m) addNoise(buf, 0, m.dur, m.amp * j(0.1), m.f * j(0.05), m.q || 0.9, rand, sr);
  for (const [ratio, amp, decay] of inst.partials) {
    addMode(buf, 0.0004, f0 * ratio * j(0.002), amp * j(0.06), decay * j(0.05), sr, rand() * 6.28, inst.attack || 0.4);
  }
  if (inst.thump) addThump(buf, 0, f0 * 0.5, f0 * 0.25, 6, inst.thump, 30, sr);
  return finish(buf, sr, inst.lp || 16000, 40);
}

function renderBlip(inst, f0, rand, sr) {
  const b = inst.blip;
  const len = Math.round(((b.dur + b.decay * 4) / 1000) * sr);
  const buf = new Float32Array(len);
  let ph = 0;
  const tau = (b.decay / 1000) * sr;
  const durN = (b.dur / 1000) * sr;
  for (let i = 0; i < len; i++) {
    const k = Math.min(1, i / durN);
    let f = f0 * b.f0 * Math.pow(b.f1 / b.f0, b.curve ? k * k : k);
    if (b.step && i > durN * 0.35) f *= 2;
    ph += f / sr;
    let s;
    const p = ph % 1;
    if (b.wave === 'square') s = p < 0.5 ? 0.6 : -0.6;
    else if (b.wave === 'tri') s = 4 * Math.abs(p - 0.5) - 1;
    else s = Math.sin(2 * Math.PI * ph);
    const env = (i < 48 ? i / 48 : 1) * (i < durN ? 1 : Math.exp(-(i - durN) / tau));
    buf[i] = s * env * (b.amp || 0.8);
  }
  if (b.noise) addNoise(buf, 0, 2, b.noise, 3000, 0.7, rand, sr);
  return finish(buf, sr, inst.lp || 12000, 60);
}

/** Mouse microswitch: left, right, middle press/release, and a scroll tick. */
export function renderMouse(kind, up, seed, sr = SR) {
  const rand = mulberry32(seed * 3301 + (up ? 77 : 0) + kind.length);
  const buf = new Float32Array(Math.round(sr * 0.08));
  if (kind === 'wheel') {
    addNoise(buf, 0, 0.35, 0.35, 3200 + rand() * 300, 1.4, rand, sr);
    addMode(buf, 0, 2900 + rand() * 200, 0.18, 1.6, sr, rand() * 6);
    return finish(buf, sr, 12000, 300);
  }
  const f = (kind === 'right' ? 0.93 : kind === 'middle' ? 0.82 : 1) * (up ? 1.12 : 1);
  const a = up ? 0.55 : 1;
  addNoise(buf, 0, 0.45, 0.9 * a, 3600 * f, 1.2, rand, sr);
  addMode(buf, 0, 5200 * f * (1 + (rand() - 0.5) * 0.04), 0.45 * a, 2.8, sr, rand() * 6);
  addMode(buf, 0, 2100 * f, 0.3 * a, 5.5, sr, rand() * 6);
  addMode(buf, 0.0002, 880 * f, 0.22 * a, 7, sr, rand() * 6);
  return finish(buf, sr, 15000, 200);
}

export function peakOf(buf) {
  let p = 0;
  for (let i = 0; i < buf.length; i++) p = Math.max(p, Math.abs(buf[i]));
  return p;
}

/** RMS over the first ms of a buffer: a decent stand-in for how loud a click feels. */
export function punchOf(buf, sr = SR, ms = 40) {
  const n = Math.min(buf.length, Math.round((ms / 1000) * sr));
  let s = 0;
  for (let i = 0; i < n; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / Math.max(1, n));
}

/** Gentle saturation: untouched when quiet, never past `ceiling`. */
export function soften(buf, ceiling = 0.9) {
  for (let i = 0; i < buf.length; i++) buf[i] = ceiling * Math.tanh(buf[i] / ceiling);
  return buf;
}

/** Spectral centroid in Hz (rough brightness), for tests and labels. */
export function centroid(buf, sr = SR) {
  const N = 2048;
  const n = Math.min(N, buf.length);
  let num = 0, den = 0;
  for (let k = 1; k < N / 2; k += 2) {
    let re = 0, im = 0;
    const w = (2 * Math.PI * k) / N;
    for (let i = 0; i < n; i++) {
      const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      re += buf[i] * hann * Math.cos(w * i);
      im -= buf[i] * hann * Math.sin(w * i);
    }
    const mag = Math.hypot(re, im);
    num += mag * ((k * sr) / N);
    den += mag;
  }
  return den ? num / den : 0;
}
