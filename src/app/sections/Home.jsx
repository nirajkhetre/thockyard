import { api } from '../api.js';
import { Cap, LedCap, Slider, Knob, Keyboard, TonePad, toneWords, useTween } from '../kit.jsx';
import { SwitchArt, Icon } from '../art.jsx';
import { resolve, partChips, familyName, fmt } from '../lib.js';

export default function Home({ s, set, status, live, lit, cur }) {
  const on = s.enabled && !status.hushed;
  const [tw1, tw2] = toneWords(s.tone.x, s.tone.y);
  const wpm = useTween(live.wpm);
  const favs = s.favorites.map((id) => resolve(id, s)).filter(Boolean);
  const parts = cur.parts || {};

  return (
    <div className="page">
      <Banners status={status} />
      <div className="hero">
        <section className="plate now rise" style={{ '--i': 0 }}>
          <div>
            <div className="oled screen">
              <div className="row"><span className="eyebrow">Now playing</span><span className="grow" /><span className="eyebrow">{familyName(cur.family)}</span></div>
              <h1 className="name">{cur.name}</h1>
            </div>
            <p className="blurb">{cur.blurb}</p>
            {cur.parts && (
              <div className="chips">
                {partChips(cur.parts).map(([k, v]) => <span className="chip" key={k}>{k} <b>{v}</b></span>)}
              </div>
            )}
            <div className="controls">
              <Cap kind={on ? 'accent' : 'mod'} className="power" aria-pressed={s.enabled} onClick={() => (status.hushed ? api.send('hush') : set({ enabled: !s.enabled }))}>
                <span className="glyph"><Icon.power /></span>
                <span className="mono">{status.hushed ? 'HUSHED' : s.enabled ? 'ON' : 'OFF'}</span>
              </Cap>
              <Knob label="Volume" value={s.volume} onChange={(v) => set({ volume: v })} />
            </div>
            <div className="favs">
              {favs.map((f) => (
                <Cap key={f.id} size="tiny" className={f.id === s.switchId ? 'on' : ''} kind={f.id === s.switchId ? 'accent' : ''}
                  onMouseEnter={() => api.send('warm', f.id)} onClick={() => set({ switchId: f.id })}>
                  <span style={{ width: 8, height: 8, borderRadius: 3, background: f.color, border: '1.5px solid var(--line)' }} />{f.name}
                </Cap>
              ))}
            </div>
          </div>
          <div className="art">
            <SwitchArt color={cur.color} housing={parts.housing} type={parts.type} down={lit.size > 0} width={200} />
          </div>
        </section>

        <section className="plate tone rise" style={{ '--i': 1 }}>
          <div className="row"><h3>Tone</h3><span className="grow" /><span className="eyebrow">double-click to reset</span></div>
          <TonePad x={s.tone.x} y={s.tone.y} onChange={(x, y) => set({ tone: { x, y } })} />
          <div className="readout"><b>{tw1}</b><span className="sub">{tw2}</span></div>
          <Slider value={s.room} onChange={(v) => set({ room: v })} label="Room" left="booth" right="hall" format={(v) => (v < 0.2 ? 'close' : v < 0.5 ? 'studio' : v < 0.8 ? 'hall' : 'cathedral')} />
        </section>
      </div>

      <div className="quick rise" style={{ '--i': 2 }}>
        <LedCap on={s.spatial} label="Spatial" note="Left keys play on the left" onChange={(v) => set({ spatial: v })} />
        <LedCap on={s.release} label="Key release" note="Hear each key come back up" onChange={(v) => set({ release: v })} />
        <LedCap on={s.mouse} label="Mouse clicks" note="Left, right and middle" onChange={(v) => set({ mouse: v })} />
        <LedCap on={s.scroll} label="Scroll ticks" note="A tick for every notch" onChange={(v) => set({ scroll: v })} />
        <LedCap on={s.island} label="Island" note="Your pace in a pill up top" onChange={(v) => set({ island: v })} />
      </div>

      <section className="plate liveboard rise" style={{ '--i': 3 }}>
        <Keyboard lit={lit} onKey={(code, down) => api.send('audition', { id: s.switchId, code, down })} />
        <div className="meter">
          <span className="eyebrow">Right now</span>
          <div className="big oled">{Math.round(wpm)}<small>WPM</small></div>
          <div>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}><span className="eyebrow">Flow</span><span className="mono" style={{ fontSize: 11 }}>{live.flow}</span></div>
            <div className="flowbar"><i style={{ '--w': `${live.flow}%` }} /></div>
          </div>
          <div className="sub" style={{ fontSize: 13 }}><b className="mono" style={{ color: 'var(--ink)' }}>{fmt(live.today || 0)}</b> presses today</div>
        </div>
      </section>
    </div>
  );
}

export function Banners({ status }) {
  const out = [];
  if (status.needsPermission) out.push(
    <div className="banner oled rise" key="perm">
      <p>macOS needs your OK before thockyard can hear keys in other apps.</p>
      <Cap size="small" kind="mod" onClick={() => api.invoke('permission')}>Open settings</Cap>
    </div>,
  );
  if (status.backend === 'x11-on-wayland') out.push(
    <div className="banner oled rise" key="wl">
      <p>On Wayland, thockyard only hears X11 apps. To hear every app, run <code>sudo usermod -aG input $USER</code>, then log out and back in.</p>
    </div>,
  );
  if (status.inputError) out.push(<div className="banner oled rise" key="err"><p>Keyboard input could not start: {status.inputError}</p></div>);
  return out;
}
