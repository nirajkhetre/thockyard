// Typing pace and flow, plus the daily numbers kept on this computer.
// Counts presses and which physical keys were pressed. Never characters, never words.

const WINDOW = 8000; // ms of history used for words per minute
const PAUSE = 1500; // a gap longer than this starts a new burst

export class Pace {
  constructor() {
    this.times = []; // printable presses (ms)
    this.gaps = []; // recent inter-key intervals (ms)
    this.last = 0;
    this.burstStart = 0;
    this.zoneSince = 0;
  }

  press(now, printable) {
    if (now - this.last > PAUSE) { this.burstStart = now; this.gaps = []; }
    else this.gaps.push(now - this.last);
    if (this.gaps.length > 30) this.gaps.shift();
    this.last = now;
    if (printable) this.times.push(now);
    while (this.times.length && now - this.times[0] > WINDOW) this.times.shift();
  }

  typing(now) { return now - this.last < PAUSE; }

  wpm(now) {
    while (this.times.length && now - this.times[0] > WINDOW) this.times.shift();
    if (!this.times.length || !this.typing(now)) return 0;
    const span = Math.max(2500, Math.min(WINDOW, now - Math.max(this.burstStart, this.times[0])));
    return Math.round((this.times.length / 5) / (span / 60000));
  }

  /** 0..100: fast enough and steady enough. Steadiness is the evenness of your rhythm. */
  flow(now) {
    const wpm = this.wpm(now);
    if (this.gaps.length < 8 || !wpm) return 0;
    const g = this.gaps.slice(-20);
    const mean = g.reduce((a, b) => a + b, 0) / g.length;
    const sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) ** 2, 0) / g.length);
    const steady = Math.max(0, 1 - sd / mean / 1.2);
    const speed = Math.min(1, wpm / 75);
    return Math.round((speed * 0.55 + steady * 0.45) * 100);
  }

  /** Bars for the island: the last few gaps, scaled 0..1 (short gap = tall bar). */
  bars(n = 12) {
    const g = this.gaps.slice(-n);
    while (g.length < n) g.unshift(PAUSE);
    return g.map((x) => Math.max(0.08, Math.min(1, 1 - (x - 40) / 600)));
  }
}

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function emptyStats() {
  return { days: {}, total: { presses: 0, clicks: 0, bestWpm: 0, flowSec: 0 }, since: dayKey() };
}

export class Ledger {
  constructor(data) {
    this.data = data && data.days ? data : emptyStats();
    this.dirty = false;
  }

  today() {
    const k = dayKey();
    return (this.data.days[k] ||= { presses: 0, chars: 0, clicks: 0, bestWpm: 0, flowSec: 0, keys: {}, hours: Array(24).fill(0) });
  }

  key(code, printable) {
    const t = this.today();
    t.presses++;
    if (printable) t.chars++;
    t.keys[code] = (t.keys[code] || 0) + 1;
    t.hours[new Date().getHours()]++;
    this.data.total.presses++;
    this.dirty = true;
  }

  click() { this.today().clicks++; this.data.total.clicks++; this.dirty = true; }

  wpm(w) {
    const t = this.today();
    if (w > t.bestWpm) { t.bestWpm = w; this.dirty = true; }
    if (w > this.data.total.bestWpm) this.data.total.bestWpm = w;
  }

  flowTick(sec) { this.today().flowSec += sec; this.data.total.flowSec += sec; this.dirty = true; }

  /** What the Fingerprint page shows. */
  summary(days = 14) {
    const out = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = dayKey(d);
      const v = this.data.days[k];
      out.push({ day: k, presses: v?.presses || 0, bestWpm: v?.bestWpm || 0, flowSec: v?.flowSec || 0 });
    }
    const allKeys = {};
    for (const v of Object.values(this.data.days)) for (const [c, n] of Object.entries(v.keys || {})) allKeys[c] = (allKeys[c] || 0) + n;
    const t = this.today();
    return { today: { ...t }, days: out, total: this.data.total, allKeys, since: this.data.since };
  }

  prune(keepDays = 400) {
    const keys = Object.keys(this.data.days).sort();
    while (keys.length > keepDays) delete this.data.days[keys.shift()];
  }
}
