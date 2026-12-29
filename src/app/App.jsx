import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api, IN_APP } from './api.js';
import { applyColorway } from '../shared/colorways.js';
import { weatherInk } from '../shared/rooms.js';
import { Icon, Logo, nudge } from './kit.jsx';
import { allSwitches, resolve } from './lib.js';
import Board from './sections/Board.jsx';
import Switches from './sections/Switches.jsx';
import Forge from './sections/Forge.jsx';
import Tone from './sections/Tone.jsx';
import Weather from './sections/Weather.jsx';
import More from './sections/More.jsx';
import Score from './sections/Score.jsx';
import Rules from './sections/Rules.jsx';
import Stats from './sections/Stats.jsx';
import Settings from './sections/Settings.jsx';

const TABS = [['board', 'Board'], ['switches', 'Switches'], ['forge', 'Forge'], ['tone', 'Tone'], ['weather', 'Weather'], ['more', 'More']];
const VIEWS = { board: Board, switches: Switches, forge: Forge, tone: Tone, weather: Weather, more: More, stats: Stats, score: Score, rules: Rules, settings: Settings };
const SUB = new Set(['stats', 'score', 'rules', 'settings']);
const REASON = { call: 'On a call', quiet: 'Quiet hours', app: 'Silent in this app', speakers: 'Waiting for headphones', fullscreen: 'Full screen' };

const merge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && k !== 'apps' ? merge(a[k], v) : v;
  return out;
};

export default function App() {
  const [st, setSt] = useState(null);
  const [status, setStatus] = useState({});
  const [live, setLive] = useState({ wpm: 0, flow: 0, typing: false, today: 0 });
  const [views, setViews] = useState(() => [VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'board']);
  const [stage, setStage] = useState(null);
  const [flat, setFlat] = useState(false);
  const [note, setNote] = useState(null);
  const canvas = useRef(null);
  const cast = useRef({});
  const lastKey = useRef(34);
  const stageRef = useRef(null);
  const section = views[0];

  const go = useCallback((id) => { if (VIEWS[id]) setViews(([now]) => (now === id ? [now] : [id, now])); }, []);
  // The screen you left stays just long enough to go.
  useEffect(() => { if (views.length < 2) return undefined; const t = setTimeout(() => setViews(([v]) => [v]), 230); return () => clearTimeout(t); }, [views]);

  useEffect(() => {
    api.invoke('state').then((s) => { window.__version = s.version; setSt(s.settings); setStatus(s.status); });
    const off = [
      api.on('settings', setSt),
      api.on('status', (s) => setStatus({ ...s })),
      api.on('live', setLive),
      api.on('go', go),
      api.on('key', ([code, down]) => {
        stageRef.current?.key(code, !!down);
        document.body.classList.toggle('typing', !!down);
        if (down) { lastKey.current = code; nudge(code); }
      }),
      api.on('note', () => stageRef.current?.view === 'score' && stageRef.current.wave(lastKey.current, 0.8)),
    ];
    window.__go = go;
    const onKey = (e) => {
      const t = TABS[+e.key - 1];
      if ((e.ctrlKey || e.metaKey) && t) { go(t[0]); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { off.forEach((f) => f()); window.removeEventListener('keydown', onKey); };
  }, [go]);

  // The set is loaded on its own, so words are on screen before the 3D is.
  const ready = !!st;
  const latest = useRef(null);
  latest.current = st;
  const finish = useRef(null);
  useEffect(() => {
    if (!ready) return undefined;
    let made = null, gone = false;
    const on = Object.fromEntries(['hover', 'pick', 'cap', 'hero', 'frame'].map((k) => [k, (...a) => cast.current[k]?.(...a)]));
    import('../stage/stage.js').then(({ createStage }) => createStage(canvas.current, on)).then((s) => {
      if (gone) return s.dispose();
      made = stageRef.current = window.__stage = s;
      const now = latest.current; // settings may have moved on while the 3D loaded
      finish.current = now.colorway;
      s.setFinish(now.colorway, { instant: true });
      s.setLibrary(library(now));
      s.setCurrent(looks(resolve(now.switchId, now)));
      s.intro(section);
      s.start();
      setStage(s);
      return undefined;
    }).catch((e) => { console.warn('No 3D here, showing the plain version.', e); setFlat(true); });
    const focus = () => made?.setFocus(true), blur = () => made?.setFocus(false);
    window.addEventListener('focus', focus); window.addEventListener('blur', blur);
    return () => { gone = true; made?.dispose(); window.removeEventListener('focus', focus); window.removeEventListener('blur', blur); };
  }, [ready]);

  const kind = section === 'weather' ? st?.weather.kind : null;
  useLayoutEffect(() => { if (st) applyColorway(st.colorway, weatherInk(kind)); }, [st?.colorway, kind]);
  useEffect(() => {
    if (!stage || finish.current === st.colorway) return;
    finish.current = st.colorway;
    stage.setFinish(st.colorway, { from: { x: 8, z: 3 } });
  }, [stage, st?.colorway]);
  const lib = st && [st.forged, st.packs];
  useEffect(() => { if (stage && st) stage.setLibrary(library(st)); }, [stage, ...(lib || [null, null])]);
  const playing = useRef(null);
  useEffect(() => {
    if (!stage || !st) return;
    stage.setCurrent(looks(resolve(st.switchId, st)));
    if (playing.current && playing.current !== st.switchId) stage.roll();
    playing.current = st.switchId;
  }, [stage, st?.switchId, lib?.[0]]);
  useEffect(() => { stage?.setFlow(live.flow / 100); }, [stage, live.flow]);

  const set = useCallback((patch) => { setSt((s) => merge(s, patch)); api.send('set', patch); }, []);
  const toast = useCallback((text) => setNote({ text, id: Math.random() }), []);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 2500); return () => clearTimeout(t); }, [note]);

  const isMac = api.platform === 'darwin';
  const tab = SUB.has(section) ? 'more' : section;
  const state = !st ? null : status.hushed ? 'Hushed' : !st.enabled ? 'Off' : REASON[status.situation?.reason];
  const props = st && { s: st, set, status, live, cur: resolve(st.switchId, st), toast, go, stage, cast, flat };

  return (
    <div className={`${SUB.has(section) ? 'sub' : ''} ${flat ? 'flat' : ''}`}>
      {!flat && <canvas id="stage" ref={canvas} aria-hidden="true" />}
      <header className={isMac ? 'mac' : ''}>
        <div className="brand"><Logo />thockyard</div>
        <Tabs tab={tab} go={go} />
        <div className="win">
          {state && <span className="state" key={state}>{state}</span>}
          {IN_APP && !isMac && (<>
            <button onClick={() => api.send('win', 'min')} aria-label="Minimize"><Icon.min /></button>
            <button onClick={() => api.send('win', 'max')} aria-label="Maximize"><Icon.max /></button>
            <button onClick={() => api.send('win', 'close')} aria-label="Close to tray"><Icon.close /></button>
          </>)}
        </div>
      </header>
      {SUB.has(section) && <button className="backto" onClick={() => go('more')}><Icon.back />More</button>}
      {st && views.map((id, i) => {
        const V = VIEWS[id];
        return <main key={id} className={`view ${id} ${i ? 'out' : 'on'}`} aria-hidden={i > 0}><V {...props} on={i === 0} /></main>;
      })}
      {st && section === 'board' && <Banners status={status} />}
      {note && <div className="toast" role="status" key={note.id}>{note.text}</div>}
    </div>
  );
}

const looks = (x) => ({ color: x.color, housing: x.parts?.housing || (x.kind === 'note' ? 'pc' : 'pom') });
const library = (s) => allSwitches(s).map((x) => ({ id: x.id, ...looks(x) }));

function Tabs({ tab, go }) {
  const nav = useRef(null);
  const [line, setLine] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const measure = () => { const b = nav.current.querySelector('[aria-current=page]'); if (b) setLine({ x: b.offsetLeft + 16, w: b.offsetWidth - 32 }); };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tab]);
  return (
    <nav ref={nav}>
      {TABS.map(([id, name]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>{name}</button>)}
      <i style={{ width: line.w, transform: `translateX(${line.x}px)` }} />
    </nav>
  );
}

function Banners({ status }) {
  const text = status.needsPermission ? 'macOS needs your OK before thockyard can hear keys in other apps.'
    : status.backend === 'x11-on-wayland' ? <>On Wayland, thockyard only hears X11 apps. To hear every app, run <code>sudo usermod -aG input $USER</code>, then log out and back in.</>
      : status.inputError ? `Keyboard input could not start: ${status.inputError}` : null;
  if (!text) return null;
  return (
    <div className="banner" style={{ position: 'fixed', top: 72 }} role="alert">
      <p>{text}</p>
      {status.needsPermission && <button className="main" onClick={() => api.invoke('permission')}>Open settings</button>}
    </div>
  );
}
