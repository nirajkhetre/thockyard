import { useMemo } from 'react';
import { LedCap, Slider, useTween } from '../kit.jsx';
import { WEATHERS } from '../../engine/ambience.js';

export default function Weather({ s, set, live }) {
  const w = s.weather;
  const target = w.living ? (live.typing ? Math.min(1, 0.3 + (live.wpm / 100) * 0.7) : 0.22) : 0.4;
  const level = useTween(target * 100, 0.05);
  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Weather</h1>
          <p>Soundscapes made from scratch to sit under your typing. With living weather on, they follow your pace: the rain gets heavier while you sprint and eases off when you stop to think.</p>
        </div>
      </div>
      <div className="wgrid">
        {WEATHERS.map((x, i) => (
          <button key={x.id} className={`plate wcard rise ${w.kind === x.id ? 'sel' : ''}`} style={{ '--i': i + 1, '--lv': level / 100 }}
            onClick={() => set({ weather: { kind: w.kind === x.id ? null : x.id } })} aria-pressed={w.kind === x.id}>
            <div className={`scene sc-${x.id} ${w.kind === x.id ? 'live' : ''}`}><Scene id={x.id} /></div>
            <div className="body">
              <div className="grow"><h3>{x.name}</h3><p>{x.note}</p></div>
              <span className={`led ${w.kind === x.id ? 'on' : ''}`} />
            </div>
          </button>
        ))}
      </div>
      <section className="plate rise two" style={{ '--i': 8, alignItems: 'center' }}>
        <div style={{ display: 'grid', gap: 18 }}>
          <Slider label="Weather volume" value={w.volume} onChange={(v) => set({ weather: { volume: v } })} format={(v) => `${Math.round(v * 100)}%`} />
          <LedCap on={w.living} label="Living weather" note="Follows how fast you type" onChange={(v) => set({ weather: { living: v } })} />
        </div>
        <div>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="eyebrow">Intensity now</span>
            <span className="mono" style={{ fontSize: 12 }}>{Math.round(level)}%</span>
          </div>
          <div className="flowbar" style={{ height: 22 }}><i style={{ '--w': `${level}%` }} /></div>
          <p className="sub" style={{ margin: '10px 0 0', fontSize: 13 }}>{w.kind ? (live.typing ? `You're at ${live.wpm} wpm, so it's building.` : 'Resting. Start typing and it picks up.') : 'Pick a weather above to start it.'}</p>
        </div>
      </section>
    </div>
  );
}

function Scene({ id }) {
  const drops = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ left: `${(i * 37) % 100}%`, d: `${(i * 0.137) % 1}s`, h: 10 + (i * 7) % 14 })), []);
  const stars = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ left: `${(i * 41 + 7) % 100}%`, top: `${(i * 23 + 5) % 60}%`, d: `${(i * 0.31) % 3}s` })), []);
  if (id === 'rain') return (<>{drops.map((d, i) => <i key={i} className="drop" style={{ left: d.left, animationDelay: d.d, height: d.h }} />)}<div className="roof" /></>);
  if (id === 'ocean') return (<>
    <div className="sun" />
    <svg className="wave w1" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 30 Q25 10 50 30 T100 30 T150 30 T200 30 T250 30 T300 30 T350 30 T400 30 V60 H0Z" /></svg>
    <svg className="wave w2" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 30 Q25 14 50 30 T100 30 T150 30 T200 30 T250 30 T300 30 T350 30 T400 30 V60 H0Z" /></svg>
  </>);
  if (id === 'fire') return (<>
    <div className="logs" />
    <div className="flame f1" /><div className="flame f2" /><div className="flame f3" />
    {[0, 1, 2, 3, 4].map((i) => <i key={i} className="ember" style={{ left: `${38 + i * 6}%`, animationDelay: `${i * 0.5}s` }} />)}
  </>);
  if (id === 'night') return (<>
    {stars.map((s, i) => <i key={i} className="star" style={{ left: s.left, top: s.top, animationDelay: s.d }} />)}
    <div className="moon" /><div className="hill" />
  </>);
  if (id === 'vinyl') return (<><div className="record"><span /></div><div className="arm" /></>);
  return <div className="grain" />;
}
