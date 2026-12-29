import { useEffect } from 'react';
import { Words, useCast } from '../kit.jsx';
import { SWITCH_MAP } from '../../engine/switches.js';
import { PROGRESSIONS } from '../../engine/music.js';
import { colorway } from '../../shared/colorways.js';
import { fmt } from '../lib.js';
import { capSound } from './Board.jsx';

export default function More({ on, s, live, go, stage, cast }) {
  useCast(on, cast, capSound(s));
  useEffect(() => { if (on) stage?.go('more'); }, [on, stage]);
  const call = { keep: 'Keeps playing on calls', softer: 'Softer on calls', mute: 'Silent on calls' }[s.rules.call];
  const own = Object.keys(s.rules.apps).length;
  const rows = [
    ['stats', 'Fingerprint', live.today ? `${fmt(live.today)} keys today` : 'How you type, kept on this computer'],
    ['score', 'Score', s.score.enabled ? `${SWITCH_MAP.get(s.score.instrument)?.name}, ${PROGRESSIONS[s.score.prog]?.name.toLowerCase()}` : 'Your typing, in tune'],
    ['rules', 'Rules', `${call}${own ? `, ${own} ${own === 1 ? 'app has its' : 'apps have their'} own` : ''}`],
    ['settings', 'Settings', `${colorway(s.colorway).name} finish, ${s.spatial ? 'left keys on the left' : 'centred'}`],
  ];
  return (<>
    <Words title="More" />
    <div className="hub">
      {rows.map(([id, name, note], i) => <button key={id} style={{ '--n': i + 1 }} onClick={() => go(id)}><b>{name}</b><span>{note}</span></button>)}
    </div>
  </>);
}
