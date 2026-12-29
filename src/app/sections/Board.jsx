import { api } from '../api.js';
import { Range, Seg, Sw, Words, useCast } from '../kit.jsx';
import { resolve, fmt } from '../lib.js';
import { COLORWAYS, colorway } from '../../shared/colorways.js';
import { useEffect } from 'react';

export const capSound = (s) => ({ cap: (code, down) => api.send('audition', { id: s.switchId, code, down }) });

export function Finishes({ s, set }) {
  const now = colorway(s.colorway).id;
  return (
    <div className="finishes" role="radiogroup" aria-label="Finish">
      {COLORWAYS.map((c) => <button key={c.id} className="fin" role="radio" aria-checked={now === c.id} aria-label={c.name} title={c.name} style={{ '--c': c.dark ? c.cap : c.case, '--a': c.accent }} onClick={() => set({ colorway: c.id })} />)}
    </div>
  );
}

export default function Board({ on, s, set, status, live, cur, stage, cast }) {
  useCast(on, cast, capSound(s));
  useEffect(() => { if (on) stage?.go('board'); }, [on, stage]);
  const playing = s.enabled && !status.hushed;
  const favs = s.favorites.map((id) => resolve(id, s)).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  const list = favs.some((f) => f.id === s.switchId) ? favs : [...favs, cur];
  return (<>
    <Words title={cur.name}>{cur.blurb}</Words>
    <div className="pace" style={{ '--n': 1 }}>
      {live.wpm > 0 ? <><b>{live.wpm}</b><span>words a minute</span></> : <span>{live.today ? `${fmt(live.today)} keys today` : ''}</span>}
    </div>
    <div className="corner l" style={{ '--n': 3 }}>
      <Sw on={playing} label="Sound" onChange={() => (status.hushed ? api.send('hush') : set({ enabled: !s.enabled }))} />
      <Range label="Volume" value={s.volume} onChange={(v) => set({ volume: v })} text={`${Math.round(s.volume * 100)}%`} />
    </div>
    <div className="dock between" style={{ '--n': 2 }}>
      <Seg label="Your switches" value={s.switchId} onChange={(id) => set({ switchId: id })} onHover={(id) => api.send('warm', id)}
        options={list.map((f) => ({ id: f.id, name: f.name }))} />
    </div>
    <div className="corner r" style={{ '--n': 3 }}><Finishes s={s} set={set} /></div>
  </>);
}
