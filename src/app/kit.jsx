// Controls, all built like the things on a keyboard enthusiast's desk.
import { useRef, useState, useEffect } from 'react';
import { BOARD, MODS } from '../shared/keys.js';

export function Cap({ children, kind = '', size = '', className = '', ...rest }) {
  return <button type="button" className={`cap ${kind} ${size} ${className}`} {...rest}>{children}</button>;
}

/** A rotary knob, like the encoder on a custom board: drag, scroll or use the arrow keys. */
export function Knob({ value, onChange, label, size = 92 }) {
  const from = useRef(null);
  const clamp = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
  return (
    <div className="knob-wrap">
      <div className="knob" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}
        style={{ width: size, height: size, '--v': value, '--a': `${-135 + value * 270}deg` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, v: value }; }}
        onPointerMove={(e) => { const f = from.current; if (f) onChange(clamp(f.v + (f.y - e.clientY + e.clientX - f.x) / 220)); }}
        onPointerUp={() => { from.current = null; }}
        onWheel={(e) => onChange(clamp(value - Math.sign(e.deltaY) * 0.04))}
        onKeyDown={(e) => { const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); onChange(clamp(value + d)); } }}>
        <div className="knob-cap"><i /></div>
      </div>
      <span className="eyebrow">{label} <span className="knob-val">{Math.round(value * 100)}</span></span>
    </div>
  );
}

/** A keycap with an LED: the on/off switches. */
export function LedCap({ on, label, note, onChange }) {
  return (
    <Cap className={`toggle-cap ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on}>
      <span className="top"><span>{label}</span><span className={`led ${on ? 'on' : ''}`} /></span>
      {note && <small>{note}</small>}
    </Cap>
  );
}

export function Slider({ value, onChange, min = 0, max = 1, step = 0.01, left, right, label, format }) {
  const p = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider">
      {(label || left || right) && (
        <span className="labels">
          <span>{label ? <b>{label}</b> : left}</span>
          <span>{format ? format(value) : right}</span>
        </span>
      )}
      <input type="range" min={min} max={max} step={step} value={value} style={{ '--p': `${p}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))} />
      {label && (left || right) && <span className="labels"><span>{left}</span><span>{right}</span></span>}
    </label>
  );
}

export function Segmented({ options, value, onChange, size = '' }) {
  return (
    <div className="seg" role="radiogroup">
      {options.map((o) => (
        <Cap key={String(o.id)} size={size} className={o.id === value ? 'on' : ''} role="radio" aria-checked={o.id === value}
          title={o.note || ''} onClick={() => onChange(o.id)}>{o.name}</Cap>
      ))}
    </div>
  );
}

const ACCENT = new Set([1, 28]);

/** The on-screen board. `lit` lights pressed keys, `heat` (code -> 0..1) colours a heatmap. */
export function Keyboard({ lit, heat, small = false, onKey }) {
  return (
    <div className={`kb ${small ? 'small' : ''}`}>
      {BOARD.map((row, r) => (
        <div className="krow" key={r}>
          {row.map(([code, label, w = 1]) => {
            const h = heat ? heat[code] || 0 : null;
            const cls = ['key', MODS.has(code) || code === 14 || code > 3600 ? 'mod' : '', ACCENT.has(code) && !heat ? 'acc' : '', lit?.has(code) ? 'down' : '', h != null ? 'heat' : ''].join(' ');
            return (
              <div key={code} className={cls} style={{ '--w': w, ...(h != null ? { '--h': `${Math.round(h * 100)}%` } : {}) }}
                onPointerDown={onKey ? () => onKey(code, true) : undefined}
                onPointerUp={onKey ? () => onKey(code, false) : undefined}
                onPointerLeave={onKey ? (e) => { if (e.buttons) onKey(code, false); } : undefined}
                title={h != null ? `${label || 'space'}` : undefined}>
                {label}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Drag the dot: left thock, right clack, up open, down felt. */
export function TonePad({ x, y, onChange }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1)));
    onChange(Math.round(nx * 100) / 100, Math.round(ny * 100) / 100);
  };
  return (
    <div ref={ref} className={`pad ${drag ? 'drag' : ''}`} style={{ '--px': `${(x + 1) * 50}%`, '--py': `${(1 - y) * 50}%` }}
      onPointerDown={(e) => { ref.current.setPointerCapture(e.pointerId); setDrag(true); move(e); }}
      onPointerMove={(e) => drag && move(e)}
      onPointerUp={() => setDrag(false)}
      onDoubleClick={() => onChange(0, 0)}>
      <span className="edge l">thock</span><span className="edge r">clack</span>
      <span className="edge t">open</span><span className="edge b">felt</span>
      <span className="dot" />
    </div>
  );
}

export function toneWords(x, y) {
  const a = x < -0.55 ? 'Deep thock' : x < -0.15 ? 'Creamy' : x < 0.2 ? 'Natural' : x < 0.6 ? 'Poppy' : 'Glass clack';
  const b = y < -0.5 ? 'wrapped in felt' : y < -0.15 ? 'a little muted' : y < 0.25 ? 'in the room' : y < 0.6 ? 'opened up' : 'in a big room';
  return [a, b];
}

/** Keeps a value in sync with an animation frame, for smooth live numbers. */
export function useTween(target, speed = 0.18) {
  const [v, setV] = useState(target);
  useEffect(() => {
    let raf;
    const step = () => {
      setV((cur) => {
        const n = cur + (target - cur) * speed;
        if (Math.abs(n - target) < 0.5) return target;
        raf = requestAnimationFrame(step);
        return n;
      });
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, speed]);
  return v;
}
