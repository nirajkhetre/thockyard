import { useEffect, useState } from 'react';
import { api, IN_APP } from '../api.js';
import { Row, Seg, Sw, Words, useCast } from '../kit.jsx';
import { colorway } from '../../shared/colorways.js';
import { Finishes, capSound } from './Board.jsx';

const REPO = 'https://github.com/nirajkhetre/thockyard';
const TABS = [{ id: 'sound', name: 'Sound' }, { id: 'app', name: 'App' }, { id: 'packs', name: 'Packs' }];

export default function Settings({ on, s, set, status, toast, stage, cast }) {
  const [tab, setTab] = useState('sound');
  useCast(on, cast, capSound(s));
  useEffect(() => { if (on) stage?.go('settings'); }, [on, stage]);
  const add = async () => { const r = await api.invoke('pack:import'); if (r?.ok) toast(`Added ${r.name}`); else if (r?.error) toast(r.error); };
  const flip = (k, name, note, n) => <Row n={n} name={name} note={note}><Sw label={name} on={s[k]} onChange={(v) => set({ [k]: v })} /></Row>;
  const text = { sound: 'What you hear, and where.', app: 'Everything stays on this computer. No account, and nothing is ever sent anywhere.', packs: 'Any Mechvibes pack works. Pick the folder with its config.json.' }[tab];
  return (<>
    <Words title="Settings">{text}</Words>
    <div className="list" key={tab} style={{ top: 190, '--n': 1 }}>
      {tab === 'sound' && <>
        {flip('spatial', 'Spatial', 'Left keys play on the left', 0)}
        {flip('release', 'Key release', 'Hear each key come back up', 1)}
        {flip('mouse', 'Mouse clicks', 'Left, right and middle', 2)}
        {flip('scroll', 'Scroll ticks', 'A tick for every notch', 3)}
        <Row n={4} name="Play through" note="Keys in your headphones, the rest on your speakers">
          <span className="pick low"><select aria-label="Play through" value={s.output} onChange={(e) => set({ output: e.target.value })}>
            <option value="default">System default</option>
            {(status.outputs || []).filter((o) => o.id !== 'default').map((o) => <option key={o.id} value={o.id}>{o.label || 'Unnamed device'}</option>)}
          </select></span>
        </Row>
      </>}
      {tab === 'app' && <>
        <Row n={0} name="Finish" note={colorway(s.colorway).name}><Finishes s={s} set={set} /></Row>
        {flip('island', 'Island', 'Your pace in a small pill at the top of the screen', 1)}
        {flip('launchAtLogin', 'Start with your computer', 'Quietly, in the tray', 2)}
        <Row n={3} name={`thockyard ${window.__version || ''}`} note="Open source, MIT"><button className="quiet" onClick={() => api.send('open', REPO)}>Source on GitHub</button></Row>
      </>}
      {tab === 'packs' && <>
        {s.packs.map((p, i) => (
          <Row key={p.id} n={i} name={p.name} live={s.switchId === p.id}>
            <button className="quiet" disabled={s.switchId === p.id} onClick={() => set({ switchId: p.id })}>{s.switchId === p.id ? 'Playing' : 'Use it'}</button>
            <button className="quiet" onClick={async () => { await api.invoke('pack:remove', p.id); toast(`Removed ${p.name}`); }}>Remove</button>
          </Row>
        ))}
        <Row n={s.packs.length} name={s.packs.length ? 'Add another' : 'No packs yet'}>{IN_APP ? <button className="main" onClick={add}>Add a pack</button> : <small>Only in the desktop app</small>}</Row>
      </>}
    </div>
    <div className="dock" style={{ '--n': 2 }}><Seg label="Settings" options={TABS} value={tab} onChange={setTab} /></div>
  </>);
}
