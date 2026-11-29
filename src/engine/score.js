// Score: a music layer on top of any switch. A soft chord pad follows your typing, and every
// key plays a note that fits the chord, placed by where the key sits on the board.
import { buildBank } from './bank.js';
import { SWITCH_MAP } from './switches.js';
import { chordAt, noteFor, rateFor, hz } from './music.js';
import { SR } from './synth.js';

const CHORD_SECONDS = 4.8; // of actual typing, not wall clock
const IDLE_STOP = 5;

export class Score {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.6;
    this.out.connect(out);
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 1100;
    this.padFilter.connect(this.out);
    this.enabled = false;
    this.inst = null;
    this.instId = null;
    this.prog = 'sunny';
    this.key = 'C';
    this.index = 0;
    this.active = 0;
    this.lastTouch = -10;
    this.lastNote = 0;
    this.pad = null;
    this.onChord = () => {};
    setInterval(() => this.tick(), 200);
  }

  set({ enabled = this.enabled, instrument = this.instId || 'marimba', prog = this.prog, key = this.key, blend }) {
    this.enabled = enabled;
    if (blend != null) this.out.gain.setTargetAtTime(Math.pow(blend, 1.3) * 1.1, this.ctx.currentTime, 0.1);
    const changed = prog !== this.prog || key !== this.key;
    this.prog = prog;
    this.key = key;
    if (instrument !== this.instId) this.load(instrument);
    if (!enabled) this.stopPad();
    else if (changed && this.pad) { this.stopPad(); this.startPad(); }
    if (changed) this.onChord(this.chord().name);
  }

  load(id) {
    const spec = SWITCH_MAP.get(id);
    if (!spec || spec.kind !== 'note') return;
    const bank = buildBank(spec);
    const f0 = spec.inst.f0 || 523.25;
    this.inst = {
      ref: 69 + 12 * Math.log2(f0 / 440),
      notes: bank.notes.map((a) => {
        const b = this.ctx.createBuffer(1, a.length, SR);
        b.copyToChannel(a, 0);
        return b;
      }),
    };
    this.instId = id;
  }

  chord() { return chordAt(this.prog, this.index, this.key); }

  /** Someone typed: keep the pad alive. */
  touch() {
    this.lastTouch = this.ctx.currentTime;
    if (this.enabled && !this.pad) this.startPad();
  }

  /** Play a note for this key. Returns the MIDI note, or null if skipped. */
  play(code) {
    this.touch();
    if (!this.inst) return null;
    const now = this.ctx.currentTime;
    const gap = now - this.lastNote;
    // Fast typing would turn into a blur, so thin it out: every note when slow, about half when racing.
    if (gap < 0.06 && Math.random() < 0.6) return null;
    this.lastNote = now;
    const midi = noteFor(this.chord(), code, this.key);
    const src = this.ctx.createBufferSource();
    src.buffer = this.inst.notes[Math.floor(Math.random() * this.inst.notes.length)];
    src.playbackRate.value = rateFor(midi, this.inst.ref);
    const g = this.ctx.createGain();
    g.gain.value = (gap < 0.12 ? 0.45 : 0.7) * (0.85 + Math.random() * 0.3);
    src.connect(g).connect(this.out);
    src.start();
    src.onended = () => { src.disconnect(); g.disconnect(); };
    return midi;
  }

  tick() {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTouch < 1.2) {
      this.active += 0.2;
      if (this.active >= CHORD_SECONDS) {
        this.active = 0;
        this.index++;
        if (this.pad) { this.stopPad(); this.startPad(); }
        this.onChord(this.chord().name);
      }
    }
    if (this.pad && now - this.lastTouch > IDLE_STOP) this.stopPad();
  }

  startPad() {
    const ctx = this.ctx;
    const chord = this.chord();
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(0.055, ctx.currentTime, 0.7);
    bus.connect(this.padFilter);
    const oscs = [];
    chord.notes.forEach((n, i) => {
      const midi = i === 0 ? n - 12 : n;
      for (const [type, cents, amp] of [['triangle', -5, 0.6], ['sawtooth', 6, 0.18]]) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = hz(midi);
        o.detune.value = cents;
        const g = ctx.createGain();
        g.gain.value = amp * (i === 0 ? 1.1 : 0.8);
        o.connect(g).connect(bus);
        o.start();
        oscs.push(o, g);
      }
    });
    this.pad = { bus, oscs };
    this.onChord(chord.name);
  }

  stopPad() {
    const pad = this.pad;
    if (!pad) return;
    this.pad = null;
    pad.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.9);
    setTimeout(() => {
      pad.oscs.forEach((o) => { try { o.stop?.(); } catch { /* */ } o.disconnect(); });
      pad.bus.disconnect();
    }, 5000);
  }
}
