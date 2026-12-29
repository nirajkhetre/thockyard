// The controls. They all move the way a key does: down a little, then back.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
export const Icon = {
  min: () => <svg viewBox="0 0 11 11" {...stroke} strokeWidth="1.2"><path d="M1 5.5h9" /></svg>,
  max: () => <svg viewBox="0 0 11 11" {...stroke} strokeWidth="1.2"><rect x="1.2" y="1.2" width="8.6" height="8.6" rx="2" /></svg>,
  close: () => <svg viewBox="0 0 11 11" {...stroke} strokeWidth="1.2"><path d="m1.2 1.2 8.6 8.6m0-8.6L1.2 9.8" /></svg>,
  back: () => <svg viewBox="0 0 8 13" {...stroke}><path d="M6.5 1.5l-5 5 5 5" /></svg>,
  dice: () => <svg viewBox="0 0 18 18" {...stroke}><path d="M15.5 9A6.5 6.5 0 1 1 13 3.9M13.4 1v3.2h-3.2" /></svg>,
};

/** A keycap over its board. It goes down when a key does. */
export function Logo({ size = 26 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path className="lcap" d="M4.7 14.2 7.4 5.6A3.6 3.6 0 0 1 10.8 3h6.4a3.6 3.6 0 0 1 3.4 2.6l2.7 8.6A2.2 2.2 0 0 1 21.2 17H6.8a2.2 2.2 0 0 1-2.1-2.8Z" />
      <rect x="2.5" y="21" width="23" height="4.4" rx="2.2" />
    </svg>
  );
}

/** One choice out of a few. The thumb slides under the one you pick. */
export function Seg({ options, value, onChange, small = false, label, onHover }) {
  const box = useRef(null);
  const [thumb, setThumb] = useState(null);
  const at = options.findIndex((o) => o.id === value);
  useLayoutEffect(() => {
    const measure = () => { const b = box.current?.querySelectorAll('button')[at]; setThumb(b ? { x: b.offsetLeft, w: b.offsetWidth } : null); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [at, options.map((o) => o.name).join()]);
  useEffect(() => { box.current?.querySelectorAll('button')[at]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }, [at]);
  const onKeyDown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (Math.max(0, at) + d + options.length) % options.length;
    onChange(options[n].id);
    box.current.querySelectorAll('button')[n].focus();
  };
  return (
    <div className={`seg ${small ? 'small' : ''}`} role="radiogroup" aria-label={label} ref={box} onKeyDown={onKeyDown}>
      <i className="thumb" style={thumb ? { width: thumb.w, transform: `translateX(${thumb.x}px)` } : { opacity: 0 }} />
      {options.map((o, i) => (
        <button key={String(o.id)} type="button" role="radio" aria-checked={i === at} tabIndex={i === Math.max(0, at) ? 0 : -1}
          onPointerEnter={onHover ? () => onHover(o.id) : undefined} onClick={() => onChange(o.id)}>
          {o.dot && <i className="dot" style={{ background: o.dot }} />}<span>{o.name}</span>
        </button>
      ))}
    </div>
  );
}

export const Sw = ({ on, onChange, label }) => <input type="checkbox" role="switch" className="sw" checked={!!on} aria-label={label} onChange={(e) => onChange(e.target.checked)} />;

export function Range({ value, onChange, label, min = 0, max = 1, step = 0.01, wide = false, text }) {
  return (
    <input type="range" className={wide ? 'wide' : ''} min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={text}
      style={{ '--p': `${((value - min) / (max - min)) * 100}%` }} onChange={(e) => onChange(parseFloat(e.target.value))} />
  );
}

/** A line of a list: words on the left, one control on the right. */
export function Row({ name, note, children, n = 0, live }) {
  return (
    <div className="row" style={{ '--n': n }}>
      <div><b>{live != null && <i className={`lamp ${live ? 'on' : ''}`} />}{name}</b>{note && <small>{note}</small>}</div>
      <div className="ctl">{children}</div>
    </div>
  );
}

/** Headline letters are keys too: a new word goes down as the old and comes up as the new. */
export function Headline({ children, quick = false }) {
  const text = String(children ?? '');
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (text === shown) { setLeaving(false); return undefined; }
    setLeaving(true);
    const t = setTimeout(() => { setShown(text); setLeaving(false); }, quick ? 90 : 170);
    return () => clearTimeout(t);
  }, [text, shown, quick]);
  let i = 0;
  return (
    <h1 aria-label={text} className={`${leaving ? 'leaving' : ''} ${shown.length > 15 ? 'long' : ''}`}>
      {shown.split(' ').map((word, w) => (
        <span className="word" key={`${shown}-${w}`} aria-hidden="true">
          {[...word].map((c, k) => <span className="l" key={k} style={{ '--i': i++ }}><span>{c}</span></span>)}
        </span>
      ))}
    </h1>
  );
}
/** One letter of the headline gives under the key you pressed. */
export function nudge(code) {
  const ls = document.querySelectorAll('.view.on h1 .l > span');
  if (!ls.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ls[(code * 7) % ls.length].animate([{ transform: 'none' }, { transform: 'translateY(.085em)', offset: 0.3 }, { transform: 'none' }], { duration: 210, easing: 'ease-out' });
}

export const Words = ({ title, children, quick, extra }) => (
  <div className="words"><Headline quick={quick}>{title}</Headline>{children && <p>{children}</p>}{extra}</div>
);

export function toneWords(x, y) {
  const a = x < -0.55 ? 'Deep thock' : x < -0.15 ? 'Creamy' : x < 0.2 ? 'Natural' : x < 0.6 ? 'Poppy' : 'Glass clack';
  const b = y < -0.5 ? 'Wrapped in felt.' : y < -0.15 ? 'A little muted.' : y < 0.25 ? 'Close to you, in the room.' : y < 0.6 ? 'Opened up.' : 'In a big, open room.';
  return [a, b];
}

/** Lets the visible screen decide what a touch on the stage does. */
export function useCast(on, cast, handlers) {
  useLayoutEffect(() => { if (on) cast.current = handlers; });
}
