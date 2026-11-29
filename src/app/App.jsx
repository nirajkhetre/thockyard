import { Fragment, useEffect, useState, useCallback, useRef } from 'react';
import { api, IN_APP } from './api.js';
import { applyColorway } from '../shared/colorways.js';
import { Logo, Icon } from './art.jsx';
import { resolve } from './lib.js';
import Home from './sections/Home.jsx';
import Library from './sections/Library.jsx';
import Forge from './sections/Forge.jsx';
import Weather from './sections/Weather.jsx';
import Score from './sections/Score.jsx';
import Rules from './sections/Rules.jsx';
import Stats from './sections/Stats.jsx';
import Settings from './sections/Settings.jsx';

export const SECTIONS = [
  { id: 'board', name: 'Board', icon: Icon.board, C: Home },
  { id: 'switches', name: 'Switches', icon: Icon.switches, C: Library },
  { id: 'forge', name: 'Forge', icon: Icon.forge, C: Forge },
  { id: 'rules', name: 'Rules', icon: Icon.rules, C: Rules },
  { id: 'stats', name: 'Fingerprint', icon: Icon.stats, C: Stats },
  { id: 'weather', name: 'Weather', icon: Icon.weather, C: Weather, extra: true },
  { id: 'score', name: 'Score', icon: Icon.score, C: Score, extra: true },
  { id: 'settings', name: 'Settings', icon: Icon.settings, C: Settings },
];

const merge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && k !== 'apps' ? merge(a[k], v) : v;
  return out;
};

export default function App() {
  const [st, setSt] = useState(null);
  const [status, setStatus] = useState({});
  const [live, setLive] = useState({ wpm: 0, flow: 0, typing: false, today: 0 });
  const [lit, setLit] = useState(() => new Set());
  const [section, setSection] = useState(() => (location.hash.slice(1) && SECTIONS.some((s) => s.id === location.hash.slice(1)) ? location.hash.slice(1) : 'board'));
  const [note, setNote] = useState(null);
  const litRef = useRef(new Set());

  useEffect(() => {
    api.invoke('state').then((s) => { window.__version = s.version; setSt(s.settings); setStatus(s.status); });
    const off = [
      api.on('settings', setSt),
      api.on('status', (s) => setStatus({ ...s })),
      api.on('live', setLive),
      api.on('go', (id) => setSection(id)),
      api.on('key', ([code, down]) => {
        const next = new Set(litRef.current);
        if (down) next.add(code); else next.delete(code);
        litRef.current = next;
        setLit(next);
      }),
    ];
    window.__go = (id) => setSection(id);
    return () => off.forEach((f) => f());
  }, []);

  useEffect(() => { if (st) applyColorway(st.colorway); }, [st?.colorway]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && /^[1-8]$/.test(e.key)) { setSection(SECTIONS[+e.key - 1].id); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { document.querySelector('.main')?.scrollTo({ top: 0 }); }, [section]);

  const set = useCallback((patch) => {
    setSt((s) => merge(s, patch));
    api.send('set', patch);
  }, []);

  const toast = useCallback((text) => {
    setNote(text);
    clearTimeout(window.__noteT);
    window.__noteT = setTimeout(() => setNote(null), 2400);
  }, []);

  if (!st) return <div className="mat" />;
  const cur = resolve(st.switchId, st);
  const Sec = SECTIONS.find((s) => s.id === section)?.C || Home;
  const on = st.enabled && !status.hushed;
  const isMac = api.platform === 'darwin';

  return (
    <>
      <div className="mat" />
      <div className="shell">
        <header className={`titlebar ${isMac ? 'mac' : ''}`}>
          <div className="brand"><Logo size={32} down={lit.size > 0} /><span className="word">thockyard</span></div>
          <div className="now-chip oled nodrag" style={{ '--stem': cur.color }}>
            <span className="dot" />
            <span><b>{cur.name}</b></span>
            <span className="mono">{live.wpm} wpm</span>
            <span className={`state ${on ? '' : 'off'}`}>{status.hushed ? 'hushed' : st.enabled ? reasonWord(status.situation?.reason) : 'off'}</span>
          </div>
          {IN_APP && !isMac && (
            <div className="winctl">
              <button onClick={() => api.send('win', 'min')} aria-label="Minimize"><Icon.min /></button>
              <button onClick={() => api.send('win', 'max')} aria-label="Maximize"><Icon.max /></button>
              <button className="x" onClick={() => api.send('win', 'close')} aria-label="Close to tray"><Icon.close /></button>
            </div>
          )}
          {(!IN_APP || isMac) && <div style={{ width: 20 }} />}
        </header>

        <nav className="rail">
          {SECTIONS.map((s, i) => {
            const I = s.icon;
            return (<Fragment key={s.id}>
              {s.extra && !SECTIONS[i - 1].extra && <div className="rail-label">Extras</div>}
              <button className={`navkey ${section === s.id ? 'on' : ''}`} onClick={() => setSection(s.id)}>
                <I /><span className="name">{s.name}</span><span className="legend">{isMac ? '⌘' : '^'}{i + 1}</span>
              </button>
            </Fragment>);
          })}
          <div className="spacer" />
          <div className="rail-now">
            <div className="eyebrow">Hush anywhere</div>
            <div className="combo"><span className="kbd">{isMac ? '⌘' : 'Ctrl'}</span><span className="kbd">{isMac ? '⌥' : 'Alt'}</span><span className="kbd">K</span></div>
          </div>
        </nav>

        <main className="main">
          <Sec key={section} s={st} set={set} status={status} live={live} lit={lit} cur={cur} toast={toast} go={setSection} />
        </main>
      </div>
      {note && <div className="toast-msg oled">{note}</div>}
    </>
  );
}

function reasonWord(r) {
  return { call: 'on a call', quiet: 'quiet hours', app: 'app: silent', speakers: 'speakers', fullscreen: 'full screen', 'app-switch': 'app switch', self: 'playing' }[r] || 'playing';
}
