import { LedCap, Segmented } from '../kit.jsx';
import { SWITCHES } from '../../engine/switches.js';

const LEVELS = [{ id: 'keep', name: 'Keep playing' }, { id: 'softer', name: 'Softer' }, { id: 'mute', name: 'Silent' }];

export default function Rules({ s, set, status }) {
  const r = s.rules;
  const setRule = (patch) => set({ rules: patch });
  const setApp = (id, value) => {
    const apps = { ...r.apps };
    if (value === 'default') delete apps[id];
    else if (value === 'silent') apps[id] = { mode: 'silent' };
    else apps[id] = { mode: 'switch', switchId: value };
    set({ rules: { apps } });
  };
  const apps = s.recentApps.length ? s.recentApps : [];
  const isMac = window.thock?.platform === 'darwin';

  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Rules</h1>
          <p>When to play, what to play and when to step aside. thockyard checks which app is in front and whether something is using your microphone. It never reads what's on screen.</p>
        </div>
      </div>

      <div className="two">
        <section className="plate rise" style={{ '--i': 1, display: 'grid', gap: 14, alignContent: 'start' }}>
          <h3>When you're on a call</h3>
          <p className="sub" style={{ margin: 0 }}>When another app opens the microphone, thockyard can keep going, drop to a whisper, or go quiet until the call ends.</p>
          <Segmented size="small" options={LEVELS} value={r.call} onChange={(v) => setRule({ call: v })} />
          <span className="rule-status"><span className={`led ${status.mic?.length ? 'on' : ''}`} />
            {!status.micSupported ? 'Call detection is not available on this system yet' : status.mic?.length ? `${status.mic.join(', ')} ${status.mic.length > 1 ? 'are' : 'is'} using the mic` : 'No call right now'}</span>
        </section>

        <section className="plate rise" style={{ '--i': 2, display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="row"><h3 className="grow">Quiet hours</h3></div>
          <LedCap on={r.quiet.enabled} label="Every day" note="Between these two times, even past midnight" onChange={(v) => setRule({ quiet: { enabled: v } })} />
          <div className="times">
            <label className="field"><input type="time" value={r.quiet.from} onChange={(e) => setRule({ quiet: { from: e.target.value } })} /></label>
            <span className="sub">to</span>
            <label className="field"><input type="time" value={r.quiet.to} onChange={(e) => setRule({ quiet: { to: e.target.value } })} /></label>
          </div>
          <Segmented size="small" options={LEVELS.slice(1)} value={r.quiet.mode} onChange={(v) => setRule({ quiet: { mode: v } })} />
        </section>
      </div>

      <section className="plate rise" style={{ '--i': 3 }}>
        <div className="row" style={{ marginBottom: 6 }}>
          <h3 className="grow">A different sound for every app</h3>
          {status.app && <span className="sticker plain">In front: {status.app.name}</span>}
        </div>
        <p className="sub" style={{ marginTop: 4 }}>Apps show up here once you've used them. Give your editor something crisp, your notes something soft, and silence the ones that should stay silent.</p>
        <div className="apps">
          {!apps.length && <p className="sub">Use a few apps and they'll appear here.</p>}
          {apps.map((a) => {
            const rule = r.apps[a.id];
            const value = !rule ? 'default' : rule.mode === 'silent' ? 'silent' : rule.switchId;
            return (
              <div className="app-row" key={a.id}>
                <span className="app-badge" style={status.app?.id === a.id ? { background: 'var(--accent)', color: 'var(--accent-ink)' } : undefined}>{a.name.slice(0, 1).toUpperCase()}</span>
                <div><b>{a.name}</b> <span className="sub mono" style={{ fontSize: 10.5 }}>{a.id}</span></div>
                <label className="field">
                  <select value={value} onChange={(e) => setApp(a.id, e.target.value)}>
                    <option value="default">Your main switch</option>
                    <option value="silent">Silent here</option>
                    {s.forged.length > 0 && <optgroup label="Yours">{s.forged.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>}
                    <optgroup label="Library">{SWITCHES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
                  </select>
                </label>
              </div>
            );
          })}
        </div>
      </section>

      <div className="two">
        <section className="plate rise" style={{ '--i': 4, display: 'grid', gap: 14, alignContent: 'start' }}>
          <h3>Full-screen apps</h3>
          <p className="sub" style={{ margin: 0 }}>Games and films usually want the room to themselves.</p>
          <Segmented size="small" options={LEVELS} value={r.fullscreen} onChange={(v) => setRule({ fullscreen: v })} />
        </section>
        <section className="plate rise" style={{ '--i': 5, display: 'grid', gap: 14, alignContent: 'start' }}>
          <h3>Headphones only</h3>
          <LedCap on={r.headphonesOnly} label="Only with headphones" note="Silent through speakers, so nobody else has to hear it" onChange={(v) => setRule({ headphonesOnly: v })} />
          <span className="rule-status"><span className={`led ${status.headphones ? 'on' : ''}`} />{status.output ? `Playing through ${status.output}` : 'Output device unknown'}</span>
        </section>
      </div>

      <section className="plate rise" style={{ '--i': 6 }}>
        <h3 style={{ marginBottom: 14 }}>Shortcuts that work anywhere</h3>
        <div className="two" style={{ gap: 12 }}>
          {[
            ['Hush, or bring it back', 'K'],
            ['Next favourite switch', ']'],
            ['Previous favourite switch', '['],
          ].map(([what, key]) => (
            <div className="row" key={what}>
              <span className="combo"><span className="kbd">{isMac ? '⌘' : 'Ctrl'}</span><span className="kbd">{isMac ? '⌥' : 'Alt'}</span><span className="kbd">{key}</span></span>
              <span>{what}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
