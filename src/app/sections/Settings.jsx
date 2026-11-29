import { api, IN_APP } from '../api.js';
import { Cap, LedCap } from '../kit.jsx';
import { Icon } from '../art.jsx';
import { COLORWAYS, colorway } from '../../shared/colorways.js';

const REPO = 'https://github.com/nirajkhetre/thockyard';

export default function Settings({ s, set, status, toast }) {
  const importPack = async () => {
    const r = await api.invoke('pack:import');
    if (r?.ok) toast(`Added ${r.name}`); else if (r?.error) toast(r.error);
  };
  return (
    <div className="page">
      <div className="head rise"><div className="grow"><h1 className="display">Settings</h1><p>Make it yours. Everything here stays on this computer.</p></div></div>

      <section className="plate rise" style={{ '--i': 1 }}>
        <h3 style={{ marginBottom: 4 }}>Case finish</h3>
        <p className="sub" style={{ marginTop: 6 }}>The anodizing, the keycaps and the LEDs.</p>
        <div className="cw-grid">
          {COLORWAYS.map((c) => (
            <button key={c.id} className={`cw ${colorway(s.colorway).id === c.id ? 'on' : ''}`} onClick={() => set({ colorway: c.id })}
              style={{ background: `linear-gradient(180deg, ${c.vars['--case-a']}, ${c.vars['--case-b']})`, color: c.vars['--ink'], '--fin-led': c.vars['--led'], '--fin-glow': c.vars['--led-glow'] }}>
              <div className="caps">
                <i className="w" style={{ background: c.vars['--mod'] }} />
                <i style={{ background: c.vars['--cap'] }} /><i style={{ background: c.vars['--cap'] }} /><i style={{ background: c.vars['--cap'] }} />
                <i className="w" style={{ background: c.vars['--led'] }} />
                <i className="dot" style={{ background: c.vars['--led'], boxShadow: `0 0 8px ${c.vars['--led']}` }} />
              </div>
              <b>{c.name}</b>
            </button>
          ))}
        </div>
      </section>

      <div className="two">
        <section className="plate rise" style={{ '--i': 2, display: 'grid', gap: 14, alignContent: 'start' }}>
          <h3>Around the app</h3>
          <LedCap on={s.island} label="Island" note="A pill at the top of the screen: your pace while you type, and a word when something changes" onChange={(v) => set({ island: v })} />
          <LedCap on={s.launchAtLogin} label="Start with your computer" note="Quietly, in the tray" onChange={(v) => set({ launchAtLogin: v })} />
        </section>
        <section className="plate rise" style={{ '--i': 3, display: 'grid', gap: 14, alignContent: 'start' }}>
          <h3>Play through</h3>
          <label className="field">
            <select value={s.output} onChange={(e) => set({ output: e.target.value })}>
              <option value="default">System default</option>
              {(status.outputs || []).filter((o) => o.id !== 'default').map((o) => <option key={o.id} value={o.id}>{o.label || 'Unnamed device'}</option>)}
            </select>
          </label>
          <p className="sub" style={{ margin: 0, fontSize: 13 }}>Send the clicks to your headphones while everything else stays on the speakers.</p>
        </section>
      </div>

      <section className="plate rise" style={{ '--i': 4 }}>
        <div className="row" style={{ marginBottom: 10 }}>
          <h3 className="grow">Sound packs</h3>
          {IN_APP && <Cap size="small" onClick={importPack}><Icon.in />Import a Mechvibes pack</Cap>}
        </div>
        <p className="sub" style={{ marginTop: 0 }}>Any Mechvibes pack works: point thockyard at the folder with its config.json. Forged switches can go the other way with Export pack.</p>
        {s.packs.length === 0 ? <p className="sub" style={{ fontSize: 13 }}>No packs yet.</p> : (
          <div className="seg">
            {s.packs.map((p) => (
              <span className="combo" key={p.id}>
                <Cap size="tiny" kind={s.switchId === p.id ? 'accent' : ''} onClick={() => set({ switchId: p.id })}>{p.name}</Cap>
                <Cap size="tiny" className="icon" style={{ width: 28 }} aria-label={`Remove ${p.name}`} onClick={async () => { await api.invoke('pack:remove', p.id); toast(`Removed ${p.name}`); }}><Icon.trash /></Cap>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="plate flat rise" style={{ '--i': 5 }}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <h3>thockyard {window.__version || ''}</h3>
            <p className="sub" style={{ margin: '6px 0 0', maxWidth: 620 }}>Open source under the MIT license. No account, no telemetry, nothing sent anywhere: thockyard makes no network requests at all. Keys are read as codes to pick a sound and count presses, never as text.</p>
          </div>
          <Cap size="small" onClick={() => api.send('open', REPO)}>Source on GitHub</Cap>
        </div>
      </section>
    </div>
  );
}
