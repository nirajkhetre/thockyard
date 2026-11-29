// The live sound engine. Runs in the always-on overlay window and plays every key, click and scroll.
import { buildBank, VARIANTS } from './bank.js';
import { renderMouse, SR } from './synth.js';
import { classOf, panFor, keyHash } from '../shared/keys.js';
import { noteFor, rateFor } from './music.js';
import { Weather } from './ambience.js';
import { Score } from './score.js';
import { loadPack } from './packs.js';

const MAX_VOICES = 40;

export class Engine {
  constructor() {
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: SR }));
    this.input = ctx.createGain();
    this.low = ctx.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 260;
    this.high = ctx.createBiquadFilter(); this.high.type = 'highshelf'; this.high.frequency.value = 2800;
    this.felt = ctx.createBiquadFilter(); this.felt.type = 'lowpass'; this.felt.Q.value = 0.5;
    this.verbSend = ctx.createGain(); this.verbSend.gain.value = 0;
    this.verb = ctx.createConvolver();
    this.keys = ctx.createGain(); // volume x situation (calls, quiet hours)
    this.master = ctx.createGain();
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -8; this.limiter.knee.value = 6; this.limiter.ratio.value = 6;
    this.limiter.attack.value = 0.002; this.limiter.release.value = 0.12;

    this.input.connect(this.low).connect(this.high).connect(this.felt);
    this.felt.connect(this.keys);
    this.felt.connect(this.verbSend).connect(this.verb).connect(this.keys);
    this.keys.connect(this.master).connect(this.limiter).connect(ctx.destination);

    this.ambBus = ctx.createGain();
    this.ambBus.connect(this.master);
    this.weather = new Weather(ctx, this.ambBus);
    this.score = new Score(ctx, this.master);

    this.voices = [];
    this.rate = 1;
    this.opts = { spatial: true, release: true, mouse: true, scroll: false };
    this.cur = null; // the playing switch
    this.cache = new Map(); // id -> prepared bank
    this.mouseBank = this.prepareMouse();
    this.room = -1;
    this.setRoom(0.15);
  }

  resume() { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  // ---------- switches ----------

  toBuffers(arrs) {
    return arrs.map((a) => {
      const b = this.ctx.createBuffer(1, a.length, SR);
      b.copyToChannel(a, 0);
      return b;
    });
  }

  async prepare(spec) {
    const key = spec.id + ':' + (spec.rev || 0);
    if (this.cache.has(key)) return this.cache.get(key);
    let prepared;
    if (spec.kind === 'pack') {
      prepared = { kind: 'pack', ...(await loadPack(this.ctx, spec)) };
    } else {
      const bank = buildBank(spec);
      if (bank.kind === 'note') {
        const f0 = spec.inst.f0 || 523.25;
        prepared = { kind: 'note', notes: this.toBuffers(bank.notes), ref: 69 + 12 * Math.log2(f0 / 440) };
      } else {
        const press = {}, release = {};
        for (const cls of Object.keys(bank.press)) {
          press[cls] = this.toBuffers(bank.press[cls]);
          release[cls] = this.toBuffers(bank.release[cls]);
        }
        prepared = { kind: 'switch', press, release };
      }
    }
    prepared.id = spec.id;
    prepared.name = spec.name;
    this.cache.set(key, prepared);
    if (this.cache.size > 8) this.cache.delete(this.cache.keys().next().value);
    return prepared;
  }

  async setSwitch(spec) {
    if (!spec) return;
    this.cur = await this.prepare(spec);
  }

  prepareMouse() {
    const out = {};
    for (const k of ['left', 'right', 'middle']) {
      out[k] = { down: [1, 2, 3].map((s) => renderMouse(k, false, s)), up: [1, 2].map((s) => renderMouse(k, true, s)) };
      out[k].down = this.toBuffers(out[k].down);
      out[k].up = this.toBuffers(out[k].up);
    }
    out.wheel = this.toBuffers([1, 2, 3].map((s) => renderMouse('wheel', false, s)));
    return out;
  }

  // ---------- playing ----------

  voice(buffer, pan = 0, rate = 1, gain = 1, dest = this.input) {
    if (!buffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    let node = src.connect(g);
    if (pan && this.opts.spatial) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      node = node.connect(p);
    }
    node.connect(dest);
    src.start();
    const v = { src, at: ctx.currentTime };
    this.voices.push(v);
    src.onended = () => {
      const i = this.voices.indexOf(v);
      if (i >= 0) this.voices.splice(i, 1);
      src.disconnect(); g.disconnect();
    };
    if (this.voices.length > MAX_VOICES) {
      const old = this.voices.shift();
      try { old.src.stop(); } catch { /* already done */ }
    }
  }

  /** A key went down (down=true) or came up. Returns the note played in note mode. */
  key(code, down, sw = this.cur) {
    if (!sw) return null;
    this.resume();
    const pan = panFor(code) * 0.7;
    const jitter = 1 + (Math.random() - 0.5) * 0.024;
    const gain = 0.93 + Math.random() * 0.14;
    let note = null;
    if (sw.kind === 'note') {
      if (!down) return null;
      const chord = this.score.enabled ? this.score.chord() : null;
      note = noteFor(chord, code, this.score.key);
      const buf = sw.notes[Math.floor(Math.random() * sw.notes.length)];
      this.voice(buf, pan * 0.8, rateFor(note, sw.ref), gain * 0.9);
      if (this.score.enabled) this.score.touch();
    } else if (sw.kind === 'pack') {
      const set = sw.map.get(code) || sw.fallback;
      const buf = down ? set.down : set.up;
      if (!buf || (!down && !this.opts.release)) return null;
      this.voice(buf, pan, jitter * this.rate, gain);
    } else {
      const cls = classOf(code);
      if (!down && !this.opts.release) return null;
      const v = (keyHash(code) + (Math.random() < 0.3 ? 1 : 0)) % VARIANTS;
      const buf = (down ? sw.press : sw.release)[cls][v];
      this.voice(buf, pan, jitter * this.rate, gain);
    }
    if (down && this.score.enabled && sw.kind !== 'note') note = this.score.play(code);
    return note;
  }

  mouse(button, down, x01 = 0.5) {
    if (!this.opts.mouse) return;
    this.resume();
    const kind = button === 2 ? 'right' : button === 3 ? 'middle' : 'left';
    const set = this.mouseBank[kind][down ? 'down' : 'up'];
    this.voice(set[Math.floor(Math.random() * set.length)], (x01 * 2 - 1) * 0.8, 1 + (Math.random() - 0.5) * 0.03, 0.55, this.keys);
  }

  wheel(x01 = 0.5) {
    if (!this.opts.scroll) return;
    const now = this.ctx.currentTime;
    if (now - (this.lastWheel || 0) < 0.035) return;
    this.lastWheel = now;
    const set = this.mouseBank.wheel;
    this.voice(set[Math.floor(Math.random() * set.length)], (x01 * 2 - 1) * 0.8, 1 + (Math.random() - 0.5) * 0.08, 0.4, this.keys);
  }

  // ---------- shaping ----------

  /** x: -1 thock .. 1 clack. y: -1 felt .. 1 open. */
  setTone(x = 0, y = 0) {
    const t = this.ctx.currentTime;
    this.rate = Math.pow(2, x * 0.22);
    this.low.gain.setTargetAtTime(-x * 6, t, 0.03);
    this.high.gain.setTargetAtTime(x * 6, t, 0.03);
    const f = y < 0 ? 9000 * Math.pow(1400 / 9000, -y) : 9000 * Math.pow(20000 / 9000, y);
    this.felt.frequency.setTargetAtTime(Math.min(20000, f), t, 0.03);
    this.toneY = y;
    this.updateVerb();
  }

  setRoom(room) {
    room = Math.max(0, Math.min(1, room));
    if (Math.abs(room - this.room) < 0.02) return;
    this.room = room;
    this.verb.buffer = makeImpulse(this.ctx, 0.25 + room * 1.4, 2.2 - room * 0.8);
    this.updateVerb();
  }

  updateVerb() {
    const wet = 0.04 + this.room * 0.32 + Math.max(0, this.toneY || 0) * 0.1;
    this.verbSend.gain.setTargetAtTime(wet, this.ctx.currentTime, 0.05);
  }

  /** volume 0..1 from the user; situation 0..1 from calls, quiet hours and app rules. */
  setLevels(volume, situation = 1) {
    const t = this.ctx.currentTime;
    this.situation = situation;
    this.master.gain.setTargetAtTime(Math.pow(volume, 1.6) * 1.4, t, 0.04);
    if (!this.auditioning) this.keys.gain.setTargetAtTime(situation, t, 0.08);
  }

  /** Try a switch from the app: always audible for a moment, whatever the rules say. */
  async audition(spec, code, down) {
    const sw = await this.prepare(spec);
    this.auditioning = true;
    this.keys.gain.setTargetAtTime(1, this.ctx.currentTime, 0.005);
    clearTimeout(this.audTimer);
    this.audTimer = setTimeout(() => {
      this.auditioning = false;
      this.keys.gain.setTargetAtTime(this.situation ?? 1, this.ctx.currentTime, 0.1);
    }, 2500);
    return this.key(code, down, sw);
  }

  setOptions(o) { Object.assign(this.opts, o); }

  async setOutput(deviceId) {
    if (typeof this.ctx.setSinkId !== 'function') return;
    try { await this.ctx.setSinkId(deviceId && deviceId !== 'default' ? deviceId : ''); } catch { /* device went away */ }
  }
}

/** A stereo room tail: decaying noise, darker as it goes. */
function makeImpulse(ctx, seconds, decay) {
  const len = Math.round(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const k = i / len;
      const coef = 0.25 + 0.7 * k; // later reflections are duller
      lp += ((Math.random() * 2 - 1) - lp) * (1 - coef);
      d[i] = lp * Math.pow(1 - k, decay) * (i < 90 ? i / 90 : 1);
    }
    // a few early reflections
    for (let e = 0; e < 6; e++) {
      const at = Math.round((0.004 + Math.random() * 0.03) * ctx.sampleRate);
      if (at < len) d[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - e * 0.06);
    }
  }
  return buf;
}
