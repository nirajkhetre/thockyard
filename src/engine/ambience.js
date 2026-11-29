// Living weather: soundscapes made from noise and tiny events, that follow how fast you type.
// Rain gets heavier when you sprint and eases off when you stop to think.

export const WEATHERS = [
  { id: 'rain', name: 'Rain', note: 'On a tin roof, heavier as you speed up' },
  { id: 'ocean', name: 'Ocean', note: 'Swells that grow with your pace' },
  { id: 'fire', name: 'Fire', note: 'Crackles faster when you do' },
  { id: 'night', name: 'Night', note: 'Crickets, wind, the odd owl' },
  { id: 'vinyl', name: 'Vinyl', note: 'A record that ran out' },
  { id: 'brown', name: 'Brown noise', note: 'Plain, deep, steady' },
];

function noise(ctx, kind, seconds = 4) {
  const len = Math.round(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * 0.5;
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
    // crossfade the loop point
    const f = Math.round(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) {
      const k = i / f;
      d[len - f + i] = d[len - f + i] * (1 - k) + d[i] * k;
    }
  }
  return buf;
}

function blipBuffer(ctx, fn, seconds) {
  const len = Math.round(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = fn(i / ctx.sampleRate, i);
  return buf;
}

export class Weather {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(out);
    this.layer = null;
    this.kind = null;
    this.level = 0.5;
    this.living = true;
    this.target = 0.35;
    this.intensity = 0.35;
    this.noise = null;
    setInterval(() => this.tick(), 100);
  }

  buffers() {
    if (!this.noise) {
      const c = this.ctx;
      this.noise = { white: noise(c, 'white'), pink: noise(c, 'pink'), brown: noise(c, 'brown', 6) };
      this.drops = Array.from({ length: 10 }, () => {
        const f = 1400 + Math.random() * 2800;
        return blipBuffer(c, (t) => Math.sin(2 * Math.PI * f * t * (1 - t * 6)) * Math.exp(-t / 0.012) * 0.6 + (Math.random() * 2 - 1) * Math.exp(-t / 0.0015) * 0.3, 0.07);
      });
      this.crackles = Array.from({ length: 12 }, (_, i) => {
        const f = i < 9 ? 1800 + Math.random() * 3000 : 500 + Math.random() * 300;
        const len = i < 9 ? 0.0012 + Math.random() * 0.003 : 0.012;
        return blipBuffer(c, (t) => ((Math.random() * 2 - 1) * 0.7 + Math.sin(2 * Math.PI * f * t) * 0.5) * Math.exp(-t / len), len * 8);
      });
      this.chirp = blipBuffer(c, (t) => {
        const pulse = t % 0.04 < 0.026 ? Math.sin((Math.PI * (t % 0.04)) / 0.026) : 0;
        return Math.sin(2 * Math.PI * 4500 * t) * pulse * (t < 0.12 ? 1 : 0) * 0.5;
      }, 0.13);
      this.hoot = blipBuffer(c, (t) => {
        const a = (t < 0.35 ? Math.sin((Math.PI * t) / 0.35) : 0) + (t > 0.55 && t < 1.15 ? Math.sin((Math.PI * (t - 0.55)) / 0.6) * 0.8 : 0);
        return Math.sin(2 * Math.PI * (t < 0.5 ? 380 : 360) * t) * a * 0.35;
      }, 1.2);
    }
    return this.noise;
  }

  /** kind null turns it off. */
  set({ kind, volume = this.level, living = this.living }) {
    this.level = volume;
    this.living = living;
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(Math.pow(volume, 1.5) * 1.2, t, 0.2);
    if (kind === this.kind) return;
    if (this.layer) this.layer.stop();
    this.layer = null;
    this.kind = kind || null;
    if (!kind) return;
    this.buffers();
    const make = LAYERS[kind];
    if (make) this.layer = make(this);
  }

  /** Words per minute from the main process. */
  pace(wpm, typing) {
    if (!this.living) { this.target = 0.4; return; }
    this.target = typing ? Math.min(1, 0.3 + (wpm / 100) * 0.7) : 0.22;
  }

  tick() {
    if (!this.layer) return;
    const k = this.target > this.intensity ? 0.03 : 0.012; // build fast, settle slowly
    this.intensity += (this.target - this.intensity) * k;
    this.layer.update(this.intensity, 0.1);
  }

  /** A looping, already playing source. Connect it where it should go. */
  loop(buf) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start(0, Math.random() * buf.duration);
    return s;
  }

  shot(buf, dest, gain, pan = 0, rate = 1, when = 0) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    s.connect(g).connect(p).connect(dest);
    s.start(c.currentTime + when);
    s.onended = () => { s.disconnect(); g.disconnect(); p.disconnect(); };
  }

  // A bus that fades in, and fades out and disconnects on stop.
  bus() {
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, c.currentTime, 0.6);
    g.connect(this.out);
    const nodes = [];
    const timers = [];
    return {
      g, nodes, timers,
      stop: () => {
        g.gain.setTargetAtTime(0, c.currentTime, 0.4);
        timers.forEach(clearInterval);
        setTimeout(() => { nodes.forEach((n) => { try { n.stop?.(); } catch { /* */ } n.disconnect(); }); g.disconnect(); }, 2500);
      },
    };
  }

  filter(type, f, q = 0.7) {
    const b = this.ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    return b;
  }

  gain(v) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  /** Random events at `rate()` per second, scheduled in small steps. */
  every(bus, rate, fire) {
    const step = 0.05;
    bus.timers.push(setInterval(() => {
      const n = rate() * step;
      let k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      while (k-- > 0) fire(Math.random() * step);
    }, step * 1000));
  }
}

const LAYERS = {
  rain(w) {
    const b = w.bus();
    const hiss = w.gain(0.2), body = w.gain(0.2);
    const n1 = w.loop(w.noise.pink);
    n1.connect(w.filter('highpass', 700)).connect(w.filter('lowpass', 7000)).connect(hiss).connect(b.g);
    const n2 = w.loop(w.noise.brown);
    n2.connect(w.filter('lowpass', 650)).connect(body).connect(b.g);
    b.nodes.push(n1, n2, hiss, body);
    let I = 0.4;
    w.every(b, () => 5 + I * 70, (when) => w.shot(w.drops[Math.floor(Math.random() * 10)], b.g, 0.02 + Math.random() * 0.09 * (0.5 + I), Math.random() * 1.6 - 0.8, 0.8 + Math.random() * 0.5, when));
    return {
      stop: b.stop,
      update(i, dt) {
        I = i;
        const t = w.ctx.currentTime;
        hiss.gain.setTargetAtTime(0.08 + i * 0.34, t, 0.4);
        body.gain.setTargetAtTime(0.1 + i * 0.3, t, 0.4);
      },
    };
  },

  ocean(w) {
    const b = w.bus();
    const low = w.filter('lowpass', 500, 0.5), lowG = w.gain(0.2);
    const foam = w.filter('bandpass', 2400, 0.5), foamG = w.gain(0);
    const n1 = w.loop(w.noise.brown); n1.connect(low).connect(lowG).connect(b.g);
    const n2 = w.loop(w.noise.pink); n2.connect(foam).connect(foamG).connect(b.g);
    b.nodes.push(n1, n2, low, lowG, foam, foamG);
    const t0 = w.ctx.currentTime;
    return {
      stop: b.stop,
      update(i) {
        const t = w.ctx.currentTime - t0;
        const wave = Math.pow(0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 9.5) * 0.7 + 0.15 * Math.sin((t * 2 * Math.PI) / 13.7 + 1), 2);
        const depth = 0.45 + i * 0.8;
        const now = w.ctx.currentTime;
        low.frequency.setTargetAtTime(280 + 1100 * wave * depth, now, 0.3);
        lowG.gain.setTargetAtTime(0.12 + 0.45 * wave * depth, now, 0.3);
        foamG.gain.setTargetAtTime(0.02 + 0.22 * Math.pow(wave, 3) * depth, now, 0.25);
      },
    };
  },

  fire(w) {
    const b = w.bus();
    const roar = w.filter('lowpass', 380), roarG = w.gain(0.3);
    const n1 = w.loop(w.noise.brown); n1.connect(roar).connect(roarG).connect(b.g);
    const hiss = w.filter('bandpass', 3200, 0.6), hissG = w.gain(0.025);
    const n2 = w.loop(w.noise.pink); n2.connect(hiss).connect(hissG).connect(b.g);
    b.nodes.push(n1, n2, roar, roarG, hiss, hissG);
    let I = 0.4, burst = 0;
    w.every(b, () => (2 + I * 26) * (burst > 0 ? 3 : 1), (when) => {
      if (Math.random() < 0.02) burst = 8;
      burst = Math.max(0, burst - 1);
      const pop = Math.random() < 0.08;
      const buf = w.crackles[pop ? 9 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 9)];
      w.shot(buf, b.g, (pop ? 0.25 : 0.08 + Math.random() * 0.14), Math.random() * 1.2 - 0.6, 0.8 + Math.random() * 0.5, when);
    });
    let flick = 0;
    return {
      stop: b.stop,
      update(i) {
        I = i;
        flick += (Math.random() - 0.5) * 0.2;
        flick *= 0.92;
        const t = w.ctx.currentTime;
        roarG.gain.setTargetAtTime(0.22 + i * 0.25 + flick * 0.1, t, 0.15);
        roar.frequency.setTargetAtTime(320 + i * 200 + flick * 80, t, 0.15);
      },
    };
  },

  night(w) {
    const b = w.bus();
    const wind = w.filter('bandpass', 420, 0.6), windG = w.gain(0.05);
    const n1 = w.loop(w.noise.pink); n1.connect(wind).connect(windG).connect(b.g);
    b.nodes.push(n1, wind, windG);
    const crickets = [
      { rate: 1.02, pan: -0.6, every: 0.9 }, { rate: 0.94, pan: 0.5, every: 1.15 },
      { rate: 1.1, pan: 0.1, every: 1.35 }, { rate: 0.88, pan: -0.2, every: 0.75 },
    ].map((c) => ({ ...c, next: Math.random() }));
    let I = 0.4;
    b.timers.push(setInterval(() => {
      const voices = 1 + Math.round(I * 3);
      crickets.slice(0, voices).forEach((c) => {
        c.next -= 0.05;
        if (c.next <= 0) {
          w.shot(w.chirp, b.g, 0.05 + Math.random() * 0.03, c.pan, c.rate);
          c.next = c.every * (0.85 + Math.random() * 0.3);
        }
      });
      if (Math.random() < 0.05 / 30) w.shot(w.hoot, b.g, 0.5, Math.random() * 1.4 - 0.7, 0.95 + Math.random() * 0.1);
    }, 50));
    return {
      stop: b.stop,
      update(i) {
        I = i;
        const t = w.ctx.currentTime;
        windG.gain.setTargetAtTime(0.03 + 0.05 * (0.5 + 0.5 * Math.sin(t / 3.7)), t, 0.5);
      },
    };
  },

  vinyl(w) {
    const b = w.bus();
    const surf = w.filter('bandpass', 3800, 0.4), surfG = w.gain(0.035);
    const n1 = w.loop(w.noise.pink); n1.connect(surf).connect(surfG).connect(b.g);
    const rumble = w.filter('lowpass', 90), rumbleG = w.gain(0.12);
    const n2 = w.loop(w.noise.brown); n2.connect(rumble).connect(rumbleG).connect(b.g);
    b.nodes.push(n1, n2, surf, surfG, rumble, rumbleG);
    let I = 0.4;
    w.every(b, () => 3 + I * 14, (when) => w.shot(w.crackles[Math.floor(Math.random() * 9)], b.g, 0.04 + Math.random() * 0.1, Math.random() * 0.6 - 0.3, 0.6 + Math.random() * 0.4, when));
    // the run-out groove: a soft thump every 1.8 s (33 rpm)
    b.timers.push(setInterval(() => w.shot(w.crackles[10], b.g, 0.12, 0, 0.35), 1800));
    return { stop: b.stop, update(i) { I = i; } };
  },

  brown(w) {
    const b = w.bus();
    const lp = w.filter('lowpass', 900), g = w.gain(0.4);
    const n = w.loop(w.noise.brown); n.connect(lp).connect(g).connect(b.g);
    b.nodes.push(n, lp, g);
    return {
      stop: b.stop,
      update(i) { lp.frequency.setTargetAtTime(450 + i * 900, w.ctx.currentTime, 0.5); },
    };
  },
};
