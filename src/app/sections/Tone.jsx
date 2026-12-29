import { useEffect, useRef } from 'react';
import { api } from '../api.js';
import { Range, Seg, Words, toneWords, useCast } from '../kit.jsx';

const SPOTS = [
  { id: 'thock', name: 'Deep thock', x: -0.85, y: 0 }, { id: 'cream', name: 'Creamy', x: -0.35, y: -0.05 }, { id: 'plain', name: 'Natural', x: 0, y: 0 },
  { id: 'pop', name: 'Poppy', x: 0.42, y: 0.1 }, { id: 'glass', name: 'Glass clack', x: 0.9, y: 0.15 }, { id: 'felt', name: 'Felt', x: -0.1, y: -0.9 }, { id: 'open', name: 'Wide open', x: 0.05, y: 0.85 },
];
const roomWord = (v) => (v < 0.2 ? 'Close' : v < 0.5 ? 'Studio' : v < 0.8 ? 'Hall' : 'Cathedral');
const lim = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;

export default function Tone({ on, s, set, stage, cast }) {
  const { x, y } = s.tone;
  const drag = useRef(null);
  const [word, room] = toneWords(x, y);
  useCast(on, cast, {});
  useEffect(() => { if (on) { stage?.go('tone'); } }, [on, stage]);
  useEffect(() => { if (on) stage?.tone(x, y, s.room); }, [on, stage, x, y, s.room]);

  const play = (down) => { stage?.key(-1, down); api.send('audition', { id: s.switchId, code: 34, down }); };
  const tap = () => { play(true); setTimeout(() => play(false), 95); };
  const to = (nx, ny) => set({ tone: { x: lim(nx), y: lim(ny) } });
  const unit = () => { if (!stage) return 90; const a = stage.project(0, 1.5, 0), b = stage.project(1, 1.5, 0); return Math.abs(b[0] - a[0]) || 90; };
  // The keycap stays under your finger, and speaks up each time the sound has really moved.
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { px: e.clientX, py: e.clientY, x, y, lx: x, ly: y, u: unit(), held: true }; play(true); };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const nx = lim(d.x + (e.clientX - d.px) / (d.u * 3.3)), ny = lim(d.y - (e.clientY - d.py) / (d.u * 1.35));
    if (d.held && Math.hypot(e.clientX - d.px, e.clientY - d.py) > 6) { d.held = false; play(false); }
    to(nx, ny);
    if (Math.hypot(nx - d.lx, ny - d.ly) > 0.2) { d.lx = nx; d.ly = ny; tap(); }
  };
  const up = () => { const d = drag.current; drag.current = null; if (!d) return; if (d.held) play(false); else tap(); };
  const near = (v) => ({ '--near': Math.max(0, Math.min(1, v)) });
  const spot = SPOTS.find((p) => Math.abs(p.x - x) < 0.02 && Math.abs(p.y - y) < 0.02);
  return (<>
    <div className="pad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => to(0, 0)} />
    <Words title={word}>{room}</Words>
    <span className="edge w" style={near(-x)}>Thock</span><span className="edge e" style={near(x)}>Clack</span>
    <span className="edge n" style={near(y)}>Open</span><span className="edge s" style={near(-y)}>Felt</span>
    <div className="sr"><Range label="Thock to clack" min={-1} value={x} onChange={(v) => to(v, y)} /><Range label="Felt to open" min={-1} value={y} onChange={(v) => to(x, v)} /></div>
    <div className="dock between" style={{ '--n': 2 }}>
      <Seg label="Tone" options={SPOTS} value={spot?.id} onChange={(id) => { const p = SPOTS.find((q) => q.id === id); to(p.x, p.y); setTimeout(tap, 260); }} />
    </div>
    <div className="corner r" style={{ '--n': 3 }}><label>{roomWord(s.room)}<Range label="Room" value={s.room} text={roomWord(s.room)} onChange={(v) => set({ room: v })} /></label></div>
  </>);
}
