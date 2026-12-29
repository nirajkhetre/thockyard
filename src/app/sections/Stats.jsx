import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { Seg, Words, useCast } from '../kit.jsx';
import { fmt } from '../lib.js';
import { LABELS } from '../../shared/keys.js';

const hour = (h) => new Date(2020, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' });
const day = (d) => new Date(`${d}T12:00`);

export default function Stats({ on, toast, stage, cast }) {
  const [st, setSt] = useState(null);
  const [mode, setMode] = useState('keys');
  const [range, setRange] = useState('today');
  const [sure, setSure] = useState(false);
  const [over, setOver] = useState(null);
  const cols = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    const get = () => api.invoke('stats').then(setSt);
    get();
    const t = setInterval(get, 5000);
    return () => clearInterval(t);
  }, [on]);

  const t = st?.today || {};
  const keys = (range === 'today' ? t.keys : st?.allKeys) || {};
  const data = useMemo(() => {
    if (!st) return null;
    if (mode === 'keys') { const max = Math.max(1, ...Object.values(keys)); return { mode, heat: Object.fromEntries(Object.entries(keys).map(([c, n]) => [c, (n / max) ** 0.7])) }; }
    return { mode, bars: mode === 'hours' ? t.hours || Array(24).fill(0) : st.days.map((d) => d.presses) };
  }, [st, mode, range]);
  const shape = JSON.stringify(data);
  useEffect(() => { if (on && data) stage?.go('stats', data); }, [on, stage, shape]);

  // The names under the stacks follow them on screen.
  useCast(on, cast, {
    frame: () => {
      const c = stage?.chart;
      if (!cols.current || c?.mode !== mode) return;
      const [x0, y] = stage.project(-((c.n - 1) / 2) * c.gap, -0.1, 0.7), [x1] = stage.project(((c.n - 1) / 2) * c.gap, -0.1, 0.7);
      const w = (x1 - x0) / Math.max(1, c.n - 1);
      [...cols.current.children].forEach((b, i) => { b.style.width = `${w}px`; b.style.transform = `translate(${x0 + w * (i - 0.5)}px, ${y}px)`; });
    },
  });
  if (!st) return <Words title="Fingerprint" />;

  const top = Object.entries(keys).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => LABELS.get(+c) || (+c === 57 ? 'space' : '')).filter(Boolean);
  const flow = Math.round((t.flowSec || 0) / 60);
  const sum = range === 'today' || mode !== 'keys' ? t.presses || 0 : st.total.presses;
  const twoWeeks = st.days.reduce((a, d) => a + d.presses, 0);
  const said = [t.bestWpm && `a best of ${t.bestWpm} words a minute`, flow && `${flow} minutes in the zone`, t.clicks && `${fmt(t.clicks)} clicks`].filter(Boolean);
  const since = day(st.since).toLocaleDateString([], { day: 'numeric', month: 'long' });
  const none = !(mode === 'days' ? twoWeeks : sum);
  const title = none ? 'No keys yet' : over != null ? fmt(data.bars[over] || 0) : `${fmt(mode === 'days' ? twoWeeks : sum)} keys`;
  const text = none ? 'Type anywhere and your keys rise here, the busiest ones highest.' : over != null
    ? (mode === 'hours' ? `keys between ${hour(over)} and ${hour((over + 1) % 24)}` : `keys on ${day(st.days[over].day).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}${st.days[over].bestWpm ? `, at best ${st.days[over].bestWpm} words a minute` : ''}`)
    : mode === 'days' ? `in the last two weeks. All time: ${fmt(st.total.presses)}, since ${since}.`
      : mode === 'keys' && range === 'all' ? `since ${since}, with a best of ${st.total.bestWpm} words a minute.${top.length ? ` Mostly ${top.join(', ')}.` : ''}`
        : `today${said.length ? `, with ${said.join(', ')}` : ''}.${mode === 'keys' && top.length ? ` Mostly ${top.join(', ')}.` : ''}`;
  return (<>
    <Words quick title={title}>{text}</Words>
    {mode === 'keys' && <div className="top" style={{ '--n': 1 }}><Seg small label="Range" value={range} onChange={setRange} options={[{ id: 'today', name: 'Today' }, { id: 'all', name: 'All time' }]} /></div>}
    {mode !== 'keys' && (
      <div className="cols" ref={cols} onPointerLeave={() => setOver(null)}>
        {data.bars.map((n, i) => (
          <button key={i} tabIndex={-1} className={mode === 'hours' && i % 6 ? 'dim' : ''} onPointerEnter={() => setOver(i)} aria-label={`${mode === 'hours' ? hour(i) : st.days[i].day}: ${n} keys`}>
            {mode === 'hours' ? i : 'SMTWTFS'[day(st.days[i].day).getDay()]}
          </button>
        ))}
      </div>)}
    <div className="foot" style={{ '--n': 3 }}>
      {sure
        ? <><button className="quiet" onClick={async () => { setSt(await api.invoke('stats:reset')); setSure(false); toast('All counts are cleared'); }}>Yes, clear every count</button><button className="quiet" onClick={() => setSure(false)}>Keep them</button></>
        : <button className="quiet" onClick={() => setSure(true)}>Clear counts</button>}
    </div>
    <div className="dock between" style={{ '--n': 2 }}><Seg label="Fingerprint" value={mode} onChange={(m) => { setMode(m); setOver(null); }} options={[{ id: 'keys', name: 'Keys' }, { id: 'hours', name: 'Hours' }, { id: 'days', name: 'Two weeks' }]} /></div>
    <div className="corner r" style={{ '--n': 3 }}>Counts only, never what you wrote</div>
  </>);
}
