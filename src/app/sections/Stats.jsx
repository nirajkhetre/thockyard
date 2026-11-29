import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Cap, Keyboard, Segmented } from '../kit.jsx';
import { fmt } from '../lib.js';
import { LABELS } from '../../shared/keys.js';

export default function Stats({ toast }) {
  const [st, setSt] = useState(null);
  const [range, setRange] = useState('today');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const get = () => api.invoke('stats').then(setSt);
    get();
    const t = setInterval(get, 4000);
    return () => clearInterval(t);
  }, []);
  if (!st) return <div className="page" />;

  const t = st.today;
  const keys = range === 'today' ? t.keys || {} : st.allKeys;
  const max = Math.max(1, ...Object.values(keys));
  const heat = Object.fromEntries(Object.entries(keys).map(([c, n]) => [c, Math.pow(n / max, 0.6)]));
  const top = Object.entries(keys).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => LABELS.get(+c) || (+c === 57 ? 'space' : '?'));
  const hours = t.hours || Array(24).fill(0);
  const hmax = Math.max(1, ...hours);
  const hot = [...hours].sort((a, b) => b - a)[2] || Infinity;
  const dmax = Math.max(1, ...st.days.map((d) => d.presses));
  const flowMin = Math.round((t.flowSec || 0) / 60);

  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Fingerprint</h1>
          <p>How you type, kept on this computer. thockyard counts which keys and how often. It never sees what you wrote.</p>
        </div>
      </div>

      <section className="plate rise" style={{ '--i': 1, padding: '30px 34px' }}>
        <p className="story">
          Today you pressed <em>{fmt(t.presses || 0)}</em> keys
          {t.bestWpm ? <> and peaked at <em>{t.bestWpm} wpm</em></> : null}
          {flowMin ? <>, with <em>{flowMin} min</em> in the zone</> : null}.
          {t.clicks ? <> You clicked <em>{fmt(t.clicks)}</em> times.</> : null}
          {top.length ? <> Your busiest keys: <span className="keys">{top.map((k, i) => <em key={i}>{k}</em>)}</span>.</> : null}
        </p>
      </section>

      <section className="plate rise" style={{ '--i': 2 }}>
        <div className="row" style={{ marginBottom: 16 }}>
          <h3 className="grow">Where your fingers go</h3>
          <Segmented size="small" value={range} onChange={setRange} options={[{ id: 'today', name: 'Today' }, { id: 'all', name: 'All time' }]} />
        </div>
        <div style={{ display: 'grid', placeItems: 'center' }}><Keyboard heat={heat} /></div>
      </section>

      <div className="two">
        <section className="plate rise" style={{ '--i': 3 }}>
          <h3 style={{ marginBottom: 18 }}>Today, hour by hour</h3>
          <div className="chart">
            {hours.map((n, h) => (
              <div key={h} className={`bar ${n >= hot && n > 0 ? 'hot' : ''}`} title={`${h}:00 · ${n} presses`}>
                <i style={{ height: `${(n / hmax) * 100}%` }} /><span>{h % 6 === 0 ? h : ''}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="plate rise" style={{ '--i': 4 }}>
          <h3 style={{ marginBottom: 18 }}>The last two weeks</h3>
          <div className="chart">
            {st.days.map((d, i) => (
              <div key={d.day} className={`bar ${i === st.days.length - 1 ? 'hot' : ''}`} title={`${d.day} · ${d.presses} presses · best ${d.bestWpm} wpm`}>
                <i style={{ height: `${(d.presses / dmax) * 100}%` }} /><span>{'SMTWTFS'[new Date(d.day + 'T12:00').getDay()]}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="plate flat rise row" style={{ '--i': 5 }}>
        <div className="grow">
          <b>All time: {fmt(st.total.presses)} presses, best {st.total.bestWpm} wpm.</b>
          <div className="sub" style={{ fontSize: 13 }}>Counting since {st.since}. Saved only in thockyard's folder on this computer.</div>
        </div>
        {confirm
          ? <><span className="sub">Wipe every number?</span><Cap size="small" kind="accent" onClick={async () => { setSt(await api.invoke('stats:reset')); setConfirm(false); toast('Stats cleared'); }}>Yes, clear</Cap><Cap size="small" onClick={() => setConfirm(false)}>Keep</Cap></>
          : <Cap size="small" onClick={() => setConfirm(true)}>Clear stats</Cap>}
      </section>
    </div>
  );
}
