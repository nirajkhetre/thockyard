import { useEffect, useMemo, useRef, useState } from 'react';
import { api, IN_APP } from '../api.js';
import { Seg, Words, useCast } from '../kit.jsx';
import { FAMILIES } from '../../engine/switches.js';
import { allSwitches } from '../lib.js';

const LETTERS = [30, 31, 32, 33, 34, 35, 36, 37, 38, 16, 17, 18, 19];

export default function Switches({ on, s, set, toast, stage, cast, flat }) {
  const [fam, setFam] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(s.switchId);
  const [over, setOver] = useState(null);
  const last = useRef(30);
  const all = useMemo(() => allSwitches(s), [s.forged, s.packs]);
  const list = useMemo(() => all.filter((x) =>
    (fam === 'all' || x.family === fam || (fam === 'mine' && (x.family === 'forged' || x.family === 'pack')))
    && (!q || `${x.name} ${x.blurb || ''}`.toLowerCase().includes(q.trim().toLowerCase()))), [all, fam, q]);
  const ids = list.map((x) => x.id);
  const shown = all.find((x) => x.id === (over || sel)) || all[0];

  useEffect(() => { if (on) stage?.go('switches', { ids }); }, [on, stage, ids.join()]);
  useEffect(() => { if (on) stage?.mark(sel, s.switchId); }, [on, stage, sel, s.switchId]);

  const press = (id, down, space) => {
    if (down) last.current = space ? 57 : LETTERS[Math.floor(Math.random() * LETTERS.length)];
    api.send('audition', { id, code: last.current, down });
  };
  const lastPick = useRef({ id: null, t: 0 });
  useCast(on, cast, {
    hover: (id) => { setOver(id); if (id) api.send('warm', id); },
    pick: (id, down, shift) => {
      press(id, down, shift);
      if (!down) return;
      setSel(id);
      const p = lastPick.current, now = performance.now();
      if (p.id === id && now - p.t < 320) set({ switchId: id });
      lastPick.current = { id, t: now };
    },
  });
  const fav = s.favorites.includes(shown.id);
  const importPack = async () => {
    const r = await api.invoke('pack:import');
    if (r?.ok) toast(`Added ${r.name}`); else if (r?.error) toast(r.error);
  };
  const using = shown.id === s.switchId;
  return (<>
    <Words quick title={list.length ? shown.name : 'Nothing here'} extra={list.length > 0 && (
      <div className="acts">
        <button className="main" disabled={using} onClick={() => set({ switchId: shown.id })}>{using ? 'Playing now' : 'Use it'}</button>
        <button className="quiet" aria-pressed={fav} onClick={() => set({ favorites: fav ? s.favorites.filter((f) => f !== shown.id) : [...s.favorites, shown.id] })}>{fav ? 'Take off your board' : 'Keep on your board'}</button>
      </div>)}>
      {list.length ? shown.blurb : 'Try another word, like brass, soft or rain.'}
    </Words>
    <div className="top" style={{ '--n': 1 }}>
      <input className="field find" type="search" placeholder="Search" aria-label="Search switches" value={q} onChange={(e) => setQ(e.target.value)} />
      {IN_APP && <button className="quiet" onClick={importPack}>Add a Mechvibes pack</button>}
    </div>
    <div className={flat ? 'all' : 'sr'} role="group" aria-label="Switches">
      {list.map((x) => (
        <button key={x.id} aria-pressed={x.id === sel} onFocus={() => setSel(x.id)} onClick={(e) => { if (e.detail) setSel(x.id); }} onDoubleClick={() => set({ switchId: x.id })}
          onPointerDown={() => press(x.id, true)} onPointerUp={() => press(x.id, false)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); set({ switchId: x.id }); } if (e.key === ' ' && !e.repeat) { e.preventDefault(); press(x.id, true); } }}
          onKeyUp={(e) => e.key === ' ' && press(x.id, false)}><i style={{ background: x.color }} />{x.name}</button>
      ))}
    </div>
    <div className="dock" style={{ '--n': 2 }}>
      <Seg label="Family" value={fam} onChange={setFam}
        options={[{ id: 'all', name: 'All' }, ...FAMILIES, ...(s.forged.length || s.packs.length ? [{ id: 'mine', name: 'Yours' }] : [])]} />
    </div>
  </>);
}
