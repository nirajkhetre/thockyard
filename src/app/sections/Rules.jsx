import { useEffect, useState } from 'react';
import { Row, Seg, Sw, Words, useCast } from '../kit.jsx';
import { SWITCHES } from '../../engine/switches.js';
import { capSound } from './Board.jsx';

const LEVELS = [{ id: 'keep', name: 'Keep' }, { id: 'softer', name: 'Softer' }, { id: 'mute', name: 'Silent' }];
const TABS = [{ id: 'quiet', name: 'When to be quiet' }, { id: 'apps', name: 'App by app' }, { id: 'keys', name: 'Shortcuts' }];

export default function Rules({ on, s, set, status, stage, cast }) {
  const [tab, setTab] = useState('quiet');
  useCast(on, cast, capSound(s));
  useEffect(() => { if (on) stage?.go('rules'); }, [on, stage]);
  const r = s.rules;
  const put = (patch) => set({ rules: patch });
  const setApp = (id, value) => {
    const apps = { ...r.apps };
    if (value === 'default') delete apps[id];
    else if (value === 'silent') apps[id] = { mode: 'silent' };
    else apps[id] = { mode: 'switch', switchId: value };
    put({ apps });
  };
  const mac = window.thock?.platform === 'darwin';
  const mic = status.mic || [];
  const text = {
    quiet: 'When to step aside. thockyard only checks which app is in front and whether something is using your microphone.',
    apps: 'Something crisp for your editor, something soft for your notes, nothing at all where it should be quiet.',
    keys: 'These work anywhere, even while thockyard is out of sight.',
  }[tab];
  return (<>
    <Words title="Rules">{text}</Words>
    <div className="list" key={tab} style={{ top: 214, '--n': 1 }}>
      {tab === 'quiet' && <>
        <Row name="On a call" live={mic.length > 0} note={!status.micSupported ? 'Calls can\'t be noticed on this system yet' : mic.length ? `${mic.join(', ')} ${mic.length > 1 ? 'are' : 'is'} using the microphone` : 'No call right now'}><Seg small label="On a call" options={LEVELS} value={r.call} onChange={(v) => put({ call: v })} /></Row>
        <Row n={1} name="In full-screen apps" note="Games and films"><Seg small label="In full-screen apps" options={LEVELS} value={r.fullscreen} onChange={(v) => put({ fullscreen: v })} /></Row>
        <Row n={2} name="Quiet hours" note="Every day, even past midnight"><Sw label="Quiet hours" on={r.quiet.enabled} onChange={(v) => put({ quiet: { enabled: v } })} /></Row>
        {r.quiet.enabled && <Row name={<><input type="time" aria-label="From" value={r.quiet.from} onChange={(e) => put({ quiet: { from: e.target.value } })} />to<input type="time" aria-label="To" value={r.quiet.to} onChange={(e) => put({ quiet: { to: e.target.value } })} /></>}><Seg small label="During quiet hours" options={LEVELS.slice(1)} value={r.quiet.mode} onChange={(v) => put({ quiet: { mode: v } })} /></Row>}
        <Row n={3} name="Only with headphones" live={!!status.headphones} note={status.output ? `Playing through ${status.output.replace(/^\w+ \((.+?)\)( \(.+\))?$/, '$1')}` : 'Silent through speakers'}><Sw label="Only with headphones" on={r.headphonesOnly} onChange={(v) => put({ headphonesOnly: v })} /></Row>
      </>}
      {tab === 'apps' && (s.recentApps.length ? s.recentApps.map((a, i) => {
        const rule = r.apps[a.id];
        const value = !rule ? 'default' : rule.mode === 'silent' ? 'silent' : rule.switchId;
        return (
          <Row key={a.id} n={i} name={a.name} live={status.app?.id === a.id} note={a.id}>
            <span className="pick low"><select aria-label={`Sound in ${a.name}`} value={value} onChange={(e) => setApp(a.id, e.target.value)}>
              <option value="default">Your main switch</option><option value="silent">Silent</option>
              {s.forged.length > 0 && <optgroup label="Yours">{s.forged.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>}
              <optgroup label="Library">{SWITCHES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
            </select></span>
          </Row>);
      }) : <Row name="No apps yet" note="Use a few and they'll appear here." />)}
      {tab === 'keys' && [['Hush, or bring it back', 'K'], ['Next switch on your board', ']'], ['The one before', '[']].map(([what, key], i) => (
        <Row key={key} n={i} name={what}><span className="keys"><kbd>{mac ? '⌘' : 'Ctrl'}</kbd><kbd>{mac ? '⌥' : 'Alt'}</kbd><kbd>{key}</kbd></span></Row>
      ))}
    </div>
    <div className="dock" style={{ '--n': 2 }}><Seg label="Rules" options={TABS} value={tab} onChange={setTab} /></div>
  </>);
}
