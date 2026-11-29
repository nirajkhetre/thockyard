import { useMemo, useState } from 'react';
import { api, IN_APP } from '../api.js';
import { Cap, Segmented } from '../kit.jsx';
import { TopSwitch, Icon } from '../art.jsx';
import { FAMILIES } from '../../engine/switches.js';
import { allSwitches, familyName } from '../lib.js';

const LETTERS = [30, 31, 32, 33, 34, 35, 36, 37, 38, 16, 17, 18, 19];

export default function Library({ s, set, toast }) {
  const [fam, setFam] = useState('all');
  const [q, setQ] = useState('');
  const [held, setHeld] = useState(null);
  const list = useMemo(() => allSwitches(s).filter((x) =>
    (fam === 'all' || x.family === fam || (fam === 'mine' && (x.family === 'forged' || x.family === 'pack'))) &&
    (!q || x.name.toLowerCase().includes(q.toLowerCase()) || (x.blurb || '').toLowerCase().includes(q.toLowerCase()))), [s, fam, q]);

  const press = (x, down, space) => {
    const code = space ? 57 : LETTERS[Math.floor(Math.random() * LETTERS.length)];
    setHeld(down ? x.id : null);
    api.send('audition', { id: x.id, code: down ? code : (press.last || code), down });
    press.last = code;
  };
  const keys = list.filter((x) => x.family !== 'playful');
  const fun = list.filter((x) => x.family === 'playful');
  const cell = (x) => (<div key={x.id} className={`cell ${x.id === s.switchId ? 'sel' : ''} ${held === x.id ? 'held' : ''}`}
              onMouseEnter={() => api.send('warm', x.id)}
              onPointerDown={(e) => { if (e.target.closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); press(x, true, e.shiftKey); }}
              onPointerUp={(e) => { if (e.target.closest('button')) return; if (held === x.id) press(x, false, e.shiftKey); }}
              onDoubleClick={() => set({ switchId: x.id })}
              title={x.blurb}>
              <button className="star" onClick={() => fav(x.id)} aria-label="Favorite" >{Icon.star(s.favorites.includes(x.id))}</button>
              <Cap size="tiny" className="use" onClick={() => set({ switchId: x.id })}>Use</Cap>
              <TopSwitch color={x.color} housing={x.parts?.housing} down={held === x.id} />
              <div className="nm">{x.name}</div>
              <div className="fam">{x.id === s.switchId ? 'playing' : familyName(x.family)}</div>
            </div>);
  const fav = (id) => set({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] });
  const importPack = async () => {
    const r = await api.invoke('pack:import');
    if (r?.ok) toast(`Added ${r.name}`);
    else if (r?.error) toast(r.error);
  };

  return (
    <div className="page">
      <div className="head rise">
        <div className="grow">
          <h1 className="display">Switches</h1>
          <p>{allSwitches(s).length} switches, every one built from sound, not recordings. Press and hold one to hear it go down, let go to hear it come back. Shift-click for the space bar.</p>
        </div>
        {IN_APP && <Cap size="small" onClick={importPack}><Icon.in />Import a Mechvibes pack</Cap>}
      </div>

      <div className="toolbar rise" style={{ '--i': 1 }}>
        <label className="field"><input placeholder="Search: thock, brass, rain…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented size="small" value={fam} onChange={setFam}
          options={[{ id: 'all', name: 'All' }, ...FAMILIES, ...(s.forged.length || s.packs.length ? [{ id: 'mine', name: 'Yours' }] : [])]} />
      </div>

      <section className="tester rise" style={{ '--i': 2 }}>
        <span className="screw" style={{ top: 10, left: 10 }} /><span className="screw" style={{ top: 10, right: 10, '--rot': '-20deg' }} />
        <span className="screw" style={{ bottom: 10, left: 10, '--rot': '70deg' }} /><span className="screw" style={{ bottom: 10, right: 10 }} />
        <div className="grid">{keys.map(cell)}</div>
        {fun.length > 0 && <>
          <div className="shelf"><span className="eyebrow">Just for fun</span><span className="sub">Not keyboards: tuned toys that follow where your finger lands.</span></div>
          <div className="grid">{fun.map(cell)}</div>
        </>}
        {!list.length && <p className="sub" style={{ textAlign: 'center' }}>Nothing matches. Try another word.</p>}
      </section>
    </div>
  );
}
