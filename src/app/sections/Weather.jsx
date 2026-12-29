import { useEffect } from 'react';
import { Range, Seg, Sw, Words, useCast } from '../kit.jsx';
import { WEATHERS } from '../../engine/ambience.js';
import { capSound } from './Board.jsx';

export default function Weather({ on, s, set, live, stage, cast }) {
  const w = s.weather;
  const now = WEATHERS.find((x) => x.id === w.kind);
  useCast(on, cast, capSound(s));
  useEffect(() => { if (on) stage?.go('weather', { kind: w.kind }); }, [on, stage, w.kind]);
  const level = w.living ? (live.typing ? Math.min(1, 0.3 + (live.wpm / 100) * 0.7) : 0.22) : 0.4;
  useEffect(() => { if (on) stage?.weather(w.kind, level); }, [on, stage, w.kind, level]);
  return (<>
    <Words title={now?.name || 'Clear skies'}>{now ? `${now.note}.` : 'Something to sit under your typing. It builds as you sprint and settles as you think.'}</Words>
    <div className="corner l" style={{ '--n': 3 }}><label><Sw on={w.living} label="Follow your pace" onChange={(v) => set({ weather: { living: v } })} />Follows your pace</label></div>
    <div className="dock between" style={{ '--n': 2 }}>
      <Seg label="Weather" value={w.kind || 'off'} onChange={(id) => set({ weather: { kind: id === 'off' ? null : id } })} options={[{ id: 'off', name: 'Off' }, ...WEATHERS.map((x) => ({ id: x.id, name: x.name }))]} />
    </div>
    <div className="corner r" style={{ '--n': 3 }}><label>Volume<Range label="Weather volume" value={w.volume} text={`${Math.round(w.volume * 100)}%`} onChange={(v) => set({ weather: { volume: v } })} /></label></div>
  </>);
}
