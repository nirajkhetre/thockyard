import { useEffect, useMemo, useRef, useState } from 'react';
import { api, IN_APP } from '../api.js';
import { Icon, Range, Seg, useCast } from '../kit.jsx';
import { PARTS, SLIDERS, STEM_COLORS, DEFAULT_PARTS, describe, randomName, encodeShare, decodeShare } from '../../engine/parts.js';
import { SWITCHES } from '../../engine/switches.js';
import { partName, grams } from '../lib.js';

const pct = (v) => `${Math.round(v * 100)}%`;

export default function Forge({ on, s, toast, cur, stage, cast }) {
  const start = cur.kind === 'switch' && cur.parts ? cur : null;
  const [parts, setParts] = useState(() => ({ ...DEFAULT_PARTS, ...(start?.parts || {}) }));
  const [name, setName] = useState(() => (start?.family === 'forged' ? start.name : randomName()));
  const [editing, setEditing] = useState(() => (start?.family === 'forged' ? start.id : null));
  const [at, setAt] = useState('type');
  const [pasting, setPasting] = useState(false);
  const [sure, setSure] = useState(false);
  const [heard, setHeard] = useState(false);
  const call = useRef(null);
  const code = useRef(30);

  // While the Forge is open, typing anywhere in thockyard plays the switch on the bench.
  useEffect(() => { if (!on) return undefined; const t = setTimeout(() => api.send('preview', { name, parts }), 120); return () => clearTimeout(t); }, [on, parts, name]);
  useEffect(() => { if (!on) api.send('preview', null); }, [on]);
  useEffect(() => () => api.send('preview', null), []);
  useEffect(() => { if (on) stage?.go('forge', { part: at, parts, id: cur.id }); }, [on, stage]);
  useEffect(() => { if (on) stage?.forge(parts); stage?.wake(2); }, [on, stage, parts]);
  useEffect(() => { if (on) stage?.part(at); }, [on, stage, at]);

  const spec = useMemo(() => ({ id: 'forge-bench', rev: JSON.stringify(parts), kind: 'switch', name, parts }), [parts, name]);
  useCast(on, cast, {
    hero: (down, shift) => { if (down) { code.current = shift ? 57 : 30 + Math.floor(Math.random() * 9); setHeard(true); } api.send('audition', { spec, code: code.current, down }); },
    // The label keeps beside its part, whatever the part does.
    frame: () => {
      const v = stage?.hero.spot(at === 'color' ? 'stem' : at);
      if (!v || !call.current) return;
      const [x, y] = stage.project(v.x, v.y, v.z);
      const wide = { plate: 1, mount: 1, foam: 1, case: 1.15 }[at] || 0;
      call.current.style.transform = `translate(${Math.round((x + (wide ? 168 : 128)) * 10) / 10}px, ${Math.round((y - (at === 'caps' || at === 'profile' ? 44 : 72)) * 10) / 10}px)`;
    },
  });
  const put = (k, v) => setParts((p) => ({ ...p, [k]: v }));
  const load = (p, n, id = null) => { setParts({ ...DEFAULT_PARTS, ...p }); setName(n); setEditing(id); setSure(false); };
  const save = async () => { const item = await api.invoke('forge:save', { id: editing, name, parts, use: true }); setEditing(item.id); toast(`${item.name} is saved and playing now`); };
  const paste = (text) => {
    const got = decodeShare(text.trim());
    if (!got) return toast('That is not a thockyard code');
    load(got.parts, got.name); setPasting(false); return toast(`Loaded ${got.name}`);
  };
  const from = (id) => { const x = SWITCHES.find((w) => w.id === id) || s.forged.find((f) => f.id === id); if (x) load(x.parts, x.family ? `${x.name} remix`.slice(0, 40) : x.name, x.family ? null : x.id); };

  const value = (k) => (PARTS[k] ? partName(k, parts[k]) : k === 'spring' ? grams(parts.spring) : pct(parts[k]));
  const def = PARTS[at] || SLIDERS[at];
  const opt = PARTS[at]?.options.find((o) => o.id === parts[at]);
  return (<>
    <div className="words">
      <div className="namer">
        <input value={name} maxLength={40} aria-label="Name" spellCheck={false} onChange={(e) => setName(e.target.value)} />
        <button className="quiet icon" aria-label="Another name" title="Another name" onClick={() => setName(randomName())}><Icon.dice /></button>
      </div>
      <p>{describe(parts)}.</p>
    </div>
    <div className="parts" style={{ '--n': 1 }}>
      {[...Object.entries(PARTS), ...Object.entries(SLIDERS)].map(([k, d]) => (
        <button key={k} aria-current={at === k} onClick={() => setAt(k)}><span>{d.label}</span><b>{value(k)}</b></button>
      ))}
      <button aria-current={at === 'color'} onClick={() => setAt('color')}><span>Colour</span><b><i style={{ background: parts.color }} /></b></button>
    </div>
    <div className="call" ref={call}>
      <b>{at === 'color' ? 'Stem colour' : `${value(at)} ${def.label.toLowerCase()}`}</b>
      <span>{at === 'color' ? 'Just for looks' : opt?.note || def.hint}</span>
      {!heard && <span>Press it to hear it</span>}
    </div>
    <div className="top" style={{ '--n': 1 }}>
      <span className="pick"><select value="" aria-label="Start from a switch" onChange={(e) => from(e.target.value)}>
        <option value="" hidden>Start from</option>
        {s.forged.length > 0 && <optgroup label="Yours">{s.forged.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>}
        <optgroup label="Library">{SWITCHES.filter((x) => x.parts).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
      </select></span>
      {pasting
        ? <input className="field" style={{ width: 236 }} autoFocus placeholder="Paste a code, then Enter" aria-label="Paste a code" onBlur={() => setPasting(false)} onKeyDown={(e) => { if (e.key === 'Enter') paste(e.currentTarget.value); if (e.key === 'Escape') setPasting(false); }} onPaste={(e) => { e.preventDefault(); paste(e.clipboardData.getData('text')); }} />
        : <button className="quiet" onClick={() => setPasting(true)}>Paste a code</button>}
    </div>
    <div className="dock" style={{ '--n': 2 }}>
      {PARTS[at] && <Seg key={at} label={def.label} options={def.options} value={parts[at]} onChange={(v) => put(at, v)} />}
      {SLIDERS[at] && <div className="slide" key={at}>{def.left}<Range wide label={def.label} value={parts[at]} text={value(at)} onChange={(v) => put(at, v)} />{def.right}</div>}
      {at === 'color' && <div className="swatches" role="radiogroup" aria-label="Stem colour">{STEM_COLORS.map((c) => <button key={c} role="radio" aria-checked={parts.color === c} aria-label={c} style={{ background: c }} onClick={() => put('color', c)} />)}</div>}
    </div>
    <div className="corner l" style={{ '--n': 3 }}>
      {editing && (sure
        ? <><button className="quiet" onClick={async () => { await api.invoke('forge:delete', editing); toast(`Deleted ${name}`); setEditing(null); setSure(false); }}>Yes, delete it</button><button className="quiet" onClick={() => setSure(false)}>Keep it</button></>
        : <button className="quiet" onClick={() => setSure(true)}>Delete</button>)}
    </div>
    <div className="corner r" style={{ '--n': 3, gap: 9, color: 'var(--ink)' }}>
      {IN_APP && <button className="quiet" onClick={async () => { const r = await api.invoke('pack:export', { name, parts }); if (r?.ok) toast('Exported as a Mechvibes pack'); }}>Export</button>}
      <button className="quiet" onClick={() => { navigator.clipboard.writeText(encodeShare(name, parts)); toast('Code copied. Anyone can paste it into their Forge.'); }}>Copy code</button>
      <button className="main" onClick={save}>{editing ? 'Save' : 'Save and use'}</button>
    </div>
  </>);
}
