// Everything drawn: the logo, the exploded switch, the tester switch, and the icons.

// Parts are physical objects: they get dark edges whatever the case finish.
const EDGE = '#17171a';
const HOUSING = { nylon: '#efe8dc', pom: '#e4e4df', pc: 'rgba(255,255,255,.5)' };
const BOTTOM = { nylon: '#d8d0c0', pom: '#cfcfc9', pc: 'rgba(255,255,255,.42)' };

export function Logo({ size = 34, down = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-label="thockyard">
      <rect x="3" y="8" width="34" height="29" rx="9" fill="#0b0b0c" />
      <g style={{ transform: `translateY(${down ? 3 : 0}px)`, transition: 'transform .08s' }}>
        <rect x="3" y="3" width="34" height="30" rx="9" fill="var(--led)" stroke="#0b0b0c" strokeWidth="2.5" />
        <rect x="8.5" y="7" width="23" height="20" rx="6" fill="none" stroke="#0b0b0c" strokeOpacity=".25" strokeWidth="1.5" />
        <rect x="17.5" y="9.5" width="5" height="15" rx="1.6" fill="#0b0b0c" />
        <rect x="12.5" y="14.5" width="15" height="5" rx="1.6" fill="#0b0b0c" />
      </g>
    </svg>
  );
}

/** Front view of a switch pulled apart, labelled like a parts diagram. */
export function SwitchArt({ color = '#f2e6cf', housing = 'nylon', type = 'linear', down = false, labels = null, width = 300 }) {
  const top = HOUSING[housing] || HOUSING.nylon;
  const bottom = BOTTOM[housing] || BOTTOM.nylon;
  const coils = [];
  for (let i = 0; i <= 10; i++) coils.push(`${i % 2 ? 128 : 92},${208 + i * 5.4}`);
  const springPts = `110,204 ${coils.join(' ')} 110,264`;
  const W = labels ? 360 : 220;
  return (
    <svg className={`switch-art${down ? ' pressed' : ''}`} width={width} viewBox={`0 0 ${W} 356`} aria-hidden>
      <style>{`
        .switch-art .stem { transition: transform .32s cubic-bezier(.2,1.6,.4,1); }
        .switch-art .spring { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .32s cubic-bezier(.2,1.6,.4,1); }
        .switch-art.pressed .stem { transform: translateY(24px); transition-duration: .06s; }
        .switch-art.pressed .spring { transform: scaleY(.56); transition-duration: .06s; }
        .switch-art text { font-family: var(--mono); }
      `}</style>
      <line x1="110" y1="12" x2="110" y2="350" stroke="var(--sub)" strokeWidth="1.5" strokeDasharray="3 6" />

      {/* top housing */}
      <path d="M38 94 L51 44 Q53 33 64 33 L156 33 Q167 33 169 44 L182 94 Z" fill={top} stroke={EDGE} strokeWidth="2.5" strokeLinejoin="round" />
      {housing === 'pc' && <path d="M60 40 L74 40 L60 88 L48 88 Z" fill="#fff" opacity=".55" />}
      <rect x="91" y="42" width="38" height="13" rx="3" fill="var(--plate-2)" stroke={EDGE} strokeWidth="2" />
      <rect x="32" y="66" width="10" height="16" rx="2.5" fill={top} stroke={EDGE} strokeWidth="2" />
      <rect x="178" y="66" width="10" height="16" rx="2.5" fill={top} stroke={EDGE} strokeWidth="2" />

      {/* bottom housing pole sits behind the spring */}
      <rect x="103" y="242" width="14" height="32" rx="3" fill={bottom} stroke={EDGE} strokeWidth="2" />

      {/* spring */}
      <g className="spring">
        <polyline points={springPts} fill="none" stroke={EDGE} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
        <polyline points={springPts} fill="none" stroke="#cdd3d8" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
      </g>

      {/* stem */}
      <g className="stem">
        {type === 'clicky' && <rect x="68" y="160" width="84" height="11" rx="3" fill="#fbfbf8" stroke={EDGE} strokeWidth="2" />}
        <rect x="76" y="144" width="68" height="36" rx="7" fill={color} stroke={EDGE} strokeWidth="2.5" />
        <rect x="102" y="104" width="16" height="44" rx="3" fill={color} stroke={EDGE} strokeWidth="2.5" />
        <rect x="87" y="116" width="46" height="15" rx="3" fill={color} stroke={EDGE} strokeWidth="2.5" />
        <rect x="102.5" y="117.5" width="15" height="12" fill={color} />
        <rect x="82" y="178" width="10" height="20" rx="2.5" fill={color} stroke={EDGE} strokeWidth="2.2" />
        <rect x="128" y="178" width="10" height="20" rx="2.5" fill={color} stroke={EDGE} strokeWidth="2.2" />
        {type === 'tactile' && <>
          <path d="M82 186 l-7 4 l7 4 z" fill={color} stroke={EDGE} strokeWidth="2" strokeLinejoin="round" />
          <path d="M138 186 l7 4 l-7 4 z" fill={color} stroke={EDGE} strokeWidth="2" strokeLinejoin="round" />
        </>}
        {type === 'silent' && <>
          <rect x="82" y="139" width="16" height="6" rx="3" fill={EDGE} />
          <rect x="122" y="139" width="16" height="6" rx="3" fill={EDGE} />
        </>}
        <rect x="80" y="148" width="20" height="6" rx="3" fill="#fff" opacity=".35" />
      </g>

      {/* bottom housing */}
      <path d="M28 272 H192 V310 Q192 324 178 324 H42 Q28 324 28 310 Z" fill={bottom} stroke={EDGE} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="40" y="280" width="20" height="8" rx="3" fill="#fff" opacity=".35" />
      <rect x="66" y="323" width="7" height="22" rx="2" fill="#d9a441" stroke={EDGE} strokeWidth="2" />
      <rect x="148" y="323" width="7" height="18" rx="2" fill="#d9a441" stroke={EDGE} strokeWidth="2" />
      <rect x="102" y="323" width="16" height="15" rx="4" fill={bottom} stroke={EDGE} strokeWidth="2" />

      {labels && [
        [62, 'Top housing', labels.housing],
        [158, 'Stem', labels.stem],
        [234, 'Spring', labels.spring],
        [296, 'Bottom', labels.bottom],
      ].map(([y, k, v]) => (
        <g key={k}>
          <line x1="186" y1={y} x2="214" y2={y} stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="186" cy={y} r="3" fill="var(--ink)" />
          <text x="222" y={y - 3} fontSize="9.5" fill="var(--sub)" letterSpacing="1.2">{k.toUpperCase()}</text>
          <text x="222" y={y + 14} fontSize="13" fontWeight="700" fill="var(--ink)" style={{ fontFamily: 'var(--display)' }}>{v}</text>
        </g>
      ))}
    </svg>
  );
}

/** A switch seen from above, as it sits in a tester. */
export function TopSwitch({ color = '#eee', housing = 'nylon', down = false, size = 64 }) {
  const fill = HOUSING[housing] || HOUSING.nylon;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect x="13" y="1.5" width="11" height="7" rx="2" fill={fill} stroke={EDGE} strokeWidth="2" />
      <rect x="40" y="1.5" width="11" height="7" rx="2" fill={fill} stroke={EDGE} strokeWidth="2" />
      <rect x="13" y="55.5" width="11" height="7" rx="2" fill={fill} stroke={EDGE} strokeWidth="2" />
      <rect x="40" y="55.5" width="11" height="7" rx="2" fill={fill} stroke={EDGE} strokeWidth="2" />
      <rect x="4" y="5" width="56" height="54" rx="12" fill={fill} stroke={EDGE} strokeWidth="2.5" />
      <rect x="25" y="10" width="14" height="6" rx="2" fill="var(--plate-2)" stroke={EDGE} strokeWidth="1.6" />
      <circle cx="32" cy="35" r="14" fill="#0000001a" stroke={EDGE} strokeWidth="2" />
      <g style={{ transformOrigin: '32px 35px', transform: down ? 'scale(.82)' : 'none', transition: 'transform .12s cubic-bezier(.2,1.6,.4,1)' }}>
        <rect x="28.5" y="24" width="7" height="22" rx="2" fill={color} stroke={EDGE} strokeWidth="2" />
        <rect x="21" y="31.5" width="22" height="7" rx="2" fill={color} stroke={EDGE} strokeWidth="2" />
        <rect x="29.5" y="32.5" width="5" height="5" fill={color} />
      </g>
    </svg>
  );
}

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Icon = {
  board: () => <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="13" rx="3" {...P} /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10" {...P} strokeWidth="2.4" /></svg>,
  switches: () => <svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2.5" {...P} /><rect x="13" y="3" width="8" height="8" rx="2.5" {...P} /><rect x="3" y="13" width="8" height="8" rx="2.5" {...P} /><rect x="13" y="13" width="8" height="8" rx="2.5" fill="currentColor" stroke="currentColor" strokeWidth="2" /><path d="M7 5.5v3M5.5 7h3M17 5.5v3M15.5 7h3M7 15.5v3M5.5 17h3" {...P} strokeWidth="1.6" /></svg>,
  forge: () => <svg viewBox="0 0 24 24"><path d="M3 8h13a5 5 0 0 1-5 5H9l1 3H7l1-3c-3 0-5-2-5-5z" {...P} /><path d="M6 21h11M9 16v5M14 16v5" {...P} /><path d="M18 3l3 3M20 2v2M22 4h-2" {...P} /></svg>,
  weather: () => <svg viewBox="0 0 24 24"><path d="M7 15a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 6.5 3.8 3.8 0 0 1 17 15z" {...P} /><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" {...P} /></svg>,
  score: () => <svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" {...P} /><ellipse cx="6.5" cy="18" rx="2.8" ry="2.3" fill="currentColor" /><ellipse cx="17.5" cy="16" rx="2.8" ry="2.3" fill="currentColor" /><path d="M9 9l11-2" {...P} /></svg>,
  rules: () => <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" {...P} /><circle cx="9" cy="6" r="2.2" fill="var(--cap, #fff)" {...P} /><circle cx="15" cy="12" r="2.2" fill="var(--cap, #fff)" {...P} /><circle cx="7" cy="18" r="2.2" fill="var(--cap, #fff)" {...P} /></svg>,
  stats: () => <svg viewBox="0 0 24 24"><path d="M12 11v3a8 8 0 0 1-1.5 4.5M8 8.5a5 5 0 0 1 9 3V13M4.5 15a12 12 0 0 0 .5-3 7 7 0 0 1 11.5-5.3M20 12v1a16 16 0 0 1-1 5M14.5 21A11 11 0 0 0 16 15.5" {...P} /></svg>,
  settings: () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" {...P} /><circle cx="12" cy="12" r="2.5" fill="currentColor" /><path d="M12 4v3M12 17v3M4 12h3M17 12h3" {...P} /></svg>,
  power: () => <svg viewBox="0 0 24 24"><path d="M12 3v8" {...P} strokeWidth="2.6" /><path d="M6.3 7a8 8 0 1 0 11.4 0" {...P} strokeWidth="2.6" /></svg>,
  star: (on) => <svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.8 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z" fill={on ? 'var(--accent)' : 'none'} stroke={EDGE} strokeWidth="2" strokeLinejoin="round" /></svg>,
  dice: () => <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" {...P} /><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></svg>,
  hush: () => <svg viewBox="0 0 24 24"><path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 9l5 6M21 9l-5 6" {...P} /></svg>,
  wave: () => <svg viewBox="0 0 24 24"><path d="M3 12h2l2-5 3 10 3-12 3 12 2-5h3" {...P} /></svg>,
  copy: () => <svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="3" {...P} /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" {...P} /></svg>,
  out: () => <svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5" {...P} /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" {...P} /></svg>,
  in: () => <svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5" {...P} /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" {...P} /></svg>,
  min: () => <svg viewBox="0 0 24 24"><path d="M5 12h14" {...P} strokeWidth="2.4" /></svg>,
  max: () => <svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3" {...P} strokeWidth="2.4" /></svg>,
  close: () => <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" {...P} strokeWidth="2.4" /></svg>,
  trash: () => <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" {...P} /></svg>,
};
