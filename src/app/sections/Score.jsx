import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { LedCap, Segmented, Slider, Cap } from '../kit.jsx';
import { SCORE_INSTRUMENTS, SWITCH_MAP } from '../../engine/switches.js';
import { PROGRESSIONS, KEYS, noteName } from '../../engine/music.js';

export default function Score({ s, set, live, go }) {
  const sc = s.score;
  const [chord, setChord] = useState('C');
  const notes = useRef([]);
  const canvas = useRef(null);
  const wake = useRef(null);

  useEffect(() => {
    const offC = api.on('chord', setChord);
    const offN = api.on('note', (n) => {
      notes.current.push({ n, t: performance.now() });
      if (notes.current.length > 200) notes.current.shift();
      wake.current?.();
    });
    return () => { offC(); offN(); };
  }, []);

  // A piano roll that only animates while there's something to show.
  useEffect(() => {
    let raf = 0;
    let running = false;
    const draw = () => {
      const c = canvas.current;
      if (!c) return;
      const dpr = devicePixelRatio || 1;
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
      const g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const css = getComputedStyle(document.documentElement);
      const accent = css.getPropertyValue('--accent').trim(), line = css.getPropertyValue('--line').trim(), hair = css.getPropertyValue('--hair').trim();
      g.strokeStyle = hair;
      g.lineWidth = 1;
      for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, (h / 8) * i); g.lineTo(w, (h / 8) * i); g.stroke(); }
      const now = performance.now();
      const span = 6000;
      notes.current = notes.current.filter((x) => now - x.t < span);
      for (const x of notes.current) {
        const age = (now - x.t) / span;
        const px = w - age * w - 18;
        const py = h - ((x.n - 46) / 50) * h;
        g.globalAlpha = 1 - age * 0.7;
        g.fillStyle = accent;
        g.strokeStyle = line;
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(px, py - 7, 26, 14, 5);
        g.fill();
        g.stroke();
      }
      g.globalAlpha = 1;
      running = notes.current.length > 0;
      if (running) raf = requestAnimationFrame(draw);
    };
    wake.current = () => { if (!running) { running = true; raf = requestAnimationFrame(draw); } };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); wake.current = null; };
  }, []);

  const last = notes.current[notes.current.length - 1];
  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Score</h1>
          <p>Your typing, in tune. A soft chord follows you while you type, and every key plays a note that fits it: left keys low, right keys high. Stop typing and the music lets go.</p>
        </div>
      </div>
      <section className="plate score-hero rise" style={{ '--i': 1 }}>
        <div className={`chord oled ${sc.enabled && live.typing ? 'live' : ''}`}><span className="ring" /><b>{chord}</b></div>
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="row">
            <LedCap on={sc.enabled} label={sc.enabled ? 'Score is on' : 'Score is off'} note="Plays over any switch" onChange={(v) => set({ score: { enabled: v } })} />
            <div className="grow" />
            <span className="eyebrow">{last ? `last note ${noteName(last.n)}` : 'type to play'}</span>
          </div>
          <canvas ref={canvas} className="roll oled" />
        </div>
      </section>
      <div className="two">
        <section className="plate rise" style={{ '--i': 2, display: 'grid', gap: 18 }}>
          <div><div className="eyebrow" style={{ marginBottom: 10 }}>Instrument</div>
            <Segmented size="small" value={sc.instrument} onChange={(v) => set({ score: { instrument: v } })} options={SCORE_INSTRUMENTS.map((id) => ({ id, name: SWITCH_MAP.get(id).name }))} /></div>
          <div><div className="eyebrow" style={{ marginBottom: 10 }}>Mood</div>
            <Segmented size="small" value={sc.prog} onChange={(v) => set({ score: { prog: v } })} options={Object.entries(PROGRESSIONS).map(([id, p]) => ({ id, name: p.name }))} /></div>
          <div><div className="eyebrow" style={{ marginBottom: 10 }}>Key</div>
            <Segmented size="small" value={sc.key} onChange={(v) => set({ score: { key: v } })} options={Object.keys(KEYS).map((k) => ({ id: k, name: k }))} /></div>
        </section>
        <section className="plate rise" style={{ '--i': 3, display: 'grid', gap: 18, alignContent: 'start' }}>
          <Slider label="Music" value={sc.blend} onChange={(v) => set({ score: { blend: v } })} left="under the keys" right="over the keys" format={(v) => `${Math.round(v * 100)}%`} />
          <p className="sub" style={{ margin: 0 }}>Want the keys themselves to be the instrument? Pick a playful switch like Marimba or Kalimba. With Score on, their notes follow the chords too.</p>
          <div><Cap size="small" onClick={() => go('switches')}>Browse playful switches</Cap></div>
        </section>
      </div>
    </div>
  );
}
