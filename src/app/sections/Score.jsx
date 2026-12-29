import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Range, Seg, Sw, Words, useCast } from '../kit.jsx';
import { SCORE_INSTRUMENTS, SWITCH_MAP } from '../../engine/switches.js';
import { PROGRESSIONS, KEYS } from '../../engine/music.js';
import { capSound } from './Board.jsx';

export default function Score({ on, s, set, live, stage, cast }) {
  const sc = s.score;
  const [chord, setChord] = useState('');
  useEffect(() => api.on('chord', setChord), []);
  useCast(on, cast, { cap: (code, down) => { capSound(s).cap(code, down); if (down && sc.enabled) stage?.wave(code, 0.8); } });
  useEffect(() => { if (on) stage?.go('score'); }, [on, stage]);
  const put = (patch) => set({ score: patch });
  return (<>
    <Words quick title={sc.enabled && live.typing && chord ? chord : 'Score'}>
      {sc.enabled ? 'Every key plays a note that fits the chord. Left is low, right is high. Stop typing and the music lets go.' : 'Your typing, in tune. Turn it on and just write.'}
    </Words>
    <div className="top" style={{ '--n': 1 }}>
      <Seg small label="Mood" value={sc.prog} onChange={(v) => put({ prog: v })} options={Object.entries(PROGRESSIONS).map(([id, p]) => ({ id, name: p.name }))} />
      <span className="pick"><select value={sc.key} aria-label="Key" onChange={(e) => put({ key: e.target.value })}>{Object.keys(KEYS).map((k) => <option key={k} value={k}>{`Key of ${k}`}</option>)}</select></span>
    </div>
    <div className="corner l" style={{ '--n': 3 }}><label><Sw on={sc.enabled} label="Score" onChange={(v) => put({ enabled: v })} />{sc.enabled ? 'Playing along' : 'Off'}</label></div>
    <div className="dock between" style={{ '--n': 2 }}><Seg label="Instrument" value={sc.instrument} onChange={(v) => put({ instrument: v })} options={SCORE_INSTRUMENTS.map((id) => ({ id, name: SWITCH_MAP.get(id).name }))} /></div>
    <div className="corner r" style={{ '--n': 3 }}><label>Music<Range label="Music over the keys" value={sc.blend} text={`${Math.round(sc.blend * 100)}%`} onChange={(v) => put({ blend: v })} /></label></div>
  </>);
}
