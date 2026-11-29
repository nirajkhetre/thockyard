import { useEffect, useMemo, useRef, useState } from 'react';
import { api, IN_APP } from '../api.js';
import { Cap, Segmented, Slider } from '../kit.jsx';
import { SwitchArt, Icon } from '../art.jsx';
import { PARTS, SLIDERS, STEM_COLORS, DEFAULT_PARTS, describe, randomName, encodeShare, decodeShare } from '../../engine/parts.js';
import { SWITCHES } from '../../engine/switches.js';
import { partName, grams } from '../lib.js';

export default function Forge({ s, lit, toast, cur }) {
  const start = cur.kind === 'switch' && cur.parts ? cur : null;
  const [parts, setParts] = useState(() => ({ ...DEFAULT_PARTS, ...(start?.parts || {}) }));
  const [name, setName] = useState(() => (start?.family === 'forged' ? start.name : randomName()));
  const [editing, setEditing] = useState(() => (start?.family === 'forged' ? start.id : null));
  const [holding, setHolding] = useState(false);
  const [code, setCode] = useState('');
  const rev = useRef(0);

  // While the Forge is open, typing anywhere in thockyard plays the switch on the bench.
  useEffect(() => {
    const t = setTimeout(() => api.send('preview', { name, parts }), 120);
    rev.current++;
    return () => clearTimeout(t);
  }, [parts, name]);
  useEffect(() => () => api.send('preview', null), []);

  const put = (k, v) => setParts((p) => ({ ...p, [k]: v }));
  const spec = useMemo(() => ({ id: 'forge-bench', rev: JSON.stringify(parts), kind: 'switch', name, parts }), [parts, name]);
  const hold = (down, space) => {
    setHolding(down);
    api.send('audition', { spec, code: space ? 57 : 30 + Math.floor(Math.random() * 9), down });
  };
  const share = encodeShare(name, parts);

  const save = async () => {
    const item = await api.invoke('forge:save', { id: editing, name, parts, use: true });
    setEditing(item.id);
    toast(`${item.name} is in your library and playing now`);
  };
  const load = (p, n, id = null) => { setParts({ ...DEFAULT_PARTS, ...p }); setName(n); setEditing(id); };
  const paste = () => {
    const got = decodeShare(code);
    if (!got) return toast('That is not a thockyard code');
    load(got.parts, got.name);
    setCode('');
    toast(`Loaded ${got.name}`);
  };

  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Forge</h1>
          <p>Build a switch from real parts. Each one changes the sound the way it would on a real board. Type anywhere in this window to hear it as you go.</p>
        </div>
        <label className="field" style={{ width: 240 }}>
          <select value="" onChange={(e) => { const x = SWITCHES.find((w) => w.id === e.target.value) || s.forged.find((f) => f.id === e.target.value); if (x) load(x.parts, x.family ? `${x.name} remix` : x.name, x.family ? null : x.id); }}>
            <option value="">Start from a switch…</option>
            {s.forged.length > 0 && <optgroup label="Yours">{s.forged.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>}
            <optgroup label="Library">{SWITCHES.filter((x) => x.parts).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
          </select>
        </label>
      </div>

      <div className="forge">
        <section className="plate parts rise" style={{ '--i': 1 }}>
          {Object.entries(PARTS).map(([k, def]) => (
            <div className="part" key={k}>
              <div className="lbl"><b>{def.label}</b><small>{def.hint}</small></div>
              <Segmented size="small" options={def.options} value={parts[k]} onChange={(v) => put(k, v)} />
            </div>
          ))}
          {Object.entries(SLIDERS).map(([k, def]) => (
            <div className="part" key={k}>
              <div className="lbl"><b>{def.label}</b><small>{def.hint}</small></div>
              <Slider value={parts[k]} onChange={(v) => put(k, v)} left={def.left} right={def.right} />
            </div>
          ))}
          <div className="part">
            <div className="lbl"><b>Stem colour</b><small>Just for looks</small></div>
            <div className="swatches">
              {STEM_COLORS.map((c) => <button key={c} className={`swatch ${parts.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => put('color', c)} aria-label={c} />)}
            </div>
          </div>
        </section>

        <aside className="bench rise" style={{ '--i': 2 }}>
          <section className="plate" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="art well">
              <SwitchArt color={parts.color} housing={parts.housing} type={parts.type} down={holding || lit.size > 0} width={330}
                labels={{ housing: partName('housing', parts.housing), stem: `${partName('stem', parts.stem)} ${partName('type', parts.type).toLowerCase()}`, spring: grams(parts.spring), bottom: `${partName('plate', parts.plate)} plate` }} />
            </div>
            <div>
              <span className="eyebrow">Sounds like</span>
              <div className="character">{describe(parts)}</div>
            </div>
            <div className="row">
              <label className="field grow"><input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Name" /></label>
              <Cap className="icon" onClick={() => setName(randomName())} aria-label="New name" title="New name"><Icon.dice /></Cap>
            </div>
            <Cap kind="accent" className="hold" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true, e.shiftKey); }} onPointerUp={(e) => hold(false, e.shiftKey)}>
              Press and hold<small>shift for the space bar</small>
            </Cap>
            <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
              <Cap kind="mod" onClick={save}>{editing ? 'Save changes' : 'Save to library'}</Cap>
              <Cap size="small" onClick={() => { navigator.clipboard.writeText(share); toast('Share code copied'); }}><Icon.copy />Copy code</Cap>
              {IN_APP && <Cap size="small" onClick={async () => { const r = await api.invoke('pack:export', { name, parts }); if (r?.ok) toast('Exported as a Mechvibes pack'); }}><Icon.out />Export pack</Cap>}
            </div>
            <div className="codebox oled">{share}</div>
            <div className="row">
              <label className="field grow"><input placeholder="Paste a friend's code" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && paste()} /></label>
              <Cap size="small" onClick={paste} disabled={!code}>Load</Cap>
            </div>
          </section>
          {s.forged.length > 0 && (
            <section className="plate flat" style={{ padding: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>Your forged switches</div>
              <div className="seg">
                {s.forged.map((f) => (
                  <span key={f.id} className="combo">
                    <Cap size="tiny" kind={editing === f.id ? 'accent' : ''} onClick={() => load(f.parts, f.name, f.id)}>{f.name}</Cap>
                    <Cap size="tiny" className="icon" style={{ width: 28 }} aria-label={`Delete ${f.name}`} onClick={async () => { await api.invoke('forge:delete', f.id); if (editing === f.id) setEditing(null); toast(`Deleted ${f.name}`); }}><Icon.trash /></Cap>
                  </span>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
