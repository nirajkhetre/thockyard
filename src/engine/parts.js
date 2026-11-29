// The Forge: every switch is a set of real parts, and every part changes the sound in the
// direction it does on a real board. Presets are built from the same parts.

export const PARTS = {
  type: {
    label: 'Switch', hint: 'How the stem moves',
    options: [
      { id: 'linear', name: 'Linear', note: 'Smooth all the way down' },
      { id: 'tactile', name: 'Tactile', note: 'A bump halfway' },
      { id: 'clicky', name: 'Clicky', note: 'A jacket that snaps' },
      { id: 'silent', name: 'Silent', note: 'Dampened both ways' },
    ],
  },
  stem: {
    label: 'Stem', hint: 'What hits the bottom',
    options: [
      { id: 'pom', name: 'POM', note: 'Creamy and round' },
      { id: 'nylon', name: 'Nylon', note: 'Deep and full' },
      { id: 'pc', name: 'PC', note: 'Crisp and high' },
      { id: 'ly', name: 'LY', note: 'Poppy, marbly' },
      { id: 'upe', name: 'UPE', note: 'Muted and soft' },
    ],
  },
  housing: {
    label: 'Housing', hint: 'Shapes the release',
    options: [
      { id: 'nylon', name: 'Nylon', note: 'Muted top-out' },
      { id: 'pom', name: 'POM', note: 'Smooth top-out' },
      { id: 'pc', name: 'PC', note: 'Sharp top-out' },
    ],
  },
  plate: {
    label: 'Plate', hint: 'The main resonance',
    options: [
      { id: 'brass', name: 'Brass', note: 'Dense, sharp' },
      { id: 'alu', name: 'Alu', note: 'Bright, classic' },
      { id: 'fr4', name: 'FR4', note: 'Balanced' },
      { id: 'carbon', name: 'Carbon', note: 'Stiff and clacky' },
      { id: 'pc', name: 'PC', note: 'Soft, deep' },
      { id: 'pom', name: 'POM', note: 'Softest, creamy' },
      { id: 'none', name: 'None', note: 'Plateless, muted' },
    ],
  },
  mount: {
    label: 'Mount', hint: 'How the plate sits',
    options: [
      { id: 'tray', name: 'Tray', note: 'Firm, a bit hollow' },
      { id: 'top', name: 'Top', note: 'Even and crisp' },
      { id: 'gasket', name: 'Gasket', note: 'Bouncy, rounded' },
    ],
  },
  case: {
    label: 'Case', hint: 'The body around it',
    options: [
      { id: 'alu', name: 'Aluminium', note: 'Low and solid' },
      { id: 'plastic', name: 'Plastic', note: 'Lighter, hollow' },
      { id: 'wood', name: 'Wood', note: 'Warm' },
      { id: 'acrylic', name: 'Acrylic', note: 'Glassy, poppy' },
    ],
  },
  caps: {
    label: 'Keycaps', hint: 'What your finger hits',
    options: [
      { id: 'pbt', name: 'PBT', note: 'Thick, deeper' },
      { id: 'abs', name: 'ABS', note: 'Brighter clack' },
      { id: 'pom', name: 'POM', note: 'Smooth, muted' },
      { id: 'resin', name: 'Resin', note: 'Soft, heavy' },
      { id: 'ceramic', name: 'Ceramic', note: 'Glassy clink' },
      { id: 'metal', name: 'Metal', note: 'Rings' },
    ],
  },
  profile: {
    label: 'Profile', hint: 'Keycap height',
    options: [
      { id: 'cherry', name: 'Cherry', note: 'Low, tight' },
      { id: 'xda', name: 'XDA', note: 'Flat, medium' },
      { id: 'sa', name: 'SA', note: 'Tall and hollow' },
    ],
  },
};

export const SLIDERS = {
  spring: { label: 'Spring', left: '35 g', right: '80 g', hint: 'Heavier springs top out louder' },
  lube: { label: 'Lube', left: 'Dry', right: 'Lubed', hint: 'Removes scratch and ping' },
  foam: { label: 'Foam', left: 'Hollow', right: 'Packed', hint: 'Fills the case' },
};

export const STEM_COLORS = ['#e8443a', '#8a5a3c', '#2f6fdf', '#f2e6cf', '#1d1d1d', '#f5c542', '#7cc4a4', '#b98be8', '#ff8fb1', '#e8e8e8', '#ff7a1a', '#3fb6c9'];

export const DEFAULT_PARTS = {
  type: 'linear', stem: 'pom', housing: 'nylon', plate: 'fr4', mount: 'gasket', case: 'alu',
  caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 0.8, foam: 0.6, color: '#f2e6cf',
};

const STEM = {
  pom: { trF: 2100, trQ: 0.8, trDur: 1.1, thumpF: 150, thumpAmp: 0.42, mdec: 1.0, trAmp: 1, tick: 0.35 },
  nylon: { trF: 1500, trQ: 0.75, trDur: 1.4, thumpF: 122, thumpAmp: 0.6, mdec: 0.9, trAmp: 0.95, tick: 0.25 },
  pc: { trF: 3600, trQ: 0.9, trDur: 0.8, thumpF: 178, thumpAmp: 0.28, mdec: 1.15, trAmp: 1.05, tick: 0.55 },
  ly: { trF: 2800, trQ: 1.2, trDur: 0.9, thumpF: 165, thumpAmp: 0.38, mdec: 1.1, trAmp: 1.05, tick: 0.45 },
  upe: { trF: 1000, trQ: 0.7, trDur: 1.7, thumpF: 118, thumpAmp: 0.42, mdec: 0.7, trAmp: 0.5, tick: 0.1 },
};
const HOUSING = {
  nylon: { relAmp: 0.36, relBright: 1.05 },
  pom: { relAmp: 0.45, relBright: 1.15 },
  pc: { relAmp: 0.58, relBright: 1.32 },
};
// [frequency Hz, amplitude, decay ms]
const PLATE = {
  brass: [[560, 0.55, 34], [1320, 0.38, 22], [2740, 0.22, 14]],
  alu: [[640, 0.48, 28], [1580, 0.36, 18], [3300, 0.2, 11]],
  fr4: [[470, 0.5, 26], [1180, 0.32, 16], [2500, 0.16, 10]],
  carbon: [[700, 0.42, 26], [1750, 0.38, 18], [3700, 0.24, 12]],
  pc: [[400, 0.55, 22], [960, 0.3, 14], [2100, 0.12, 9]],
  pom: [[360, 0.58, 20], [850, 0.26, 12], [1900, 0.1, 8]],
  none: [[300, 0.6, 18], [720, 0.22, 10]],
};
// How sharply each plate resonates (filter Q): brass and carbon ring, POM and plateless don't.
const PLATE_Q = { brass: 4, alu: 3, fr4: 2.5, carbon: 3.5, pc: 2, pom: 1.8, none: 1.5 };
const MOUNT = {
  tray: { dec: 1.1, hi: 1.0, hollow: 1.25, thump: 0.95, f: 1 },
  top: { dec: 1.0, hi: 1.1, hollow: 1.0, thump: 1.0, f: 1 },
  gasket: { dec: 0.85, hi: 0.82, hollow: 0.85, thump: 1.15, f: 0.93 },
};
const CASE = {
  alu: { f: 230, amp: 0.32, dec: 70, ring: [1950, 0.05, 90] },
  plastic: { f: 380, amp: 0.42, dec: 55, ring: null },
  wood: { f: 200, amp: 0.3, dec: 45, ring: null, lp: 0.8 },
  acrylic: { f: 330, amp: 0.36, dec: 50, ring: [2600, 0.04, 40] },
};
const CAPS = {
  pbt: { f: 1850, amp: 0.28, dec: 9, bright: 0.92, level: 1, q: 2.5 },
  abs: { f: 2900, amp: 0.36, dec: 10, bright: 1.15, level: 1.05, q: 3 },
  pom: { f: 1500, amp: 0.22, dec: 8, bright: 0.85, level: 0.95, q: 2 },
  resin: { f: 1250, amp: 0.25, dec: 12, bright: 0.8, level: 0.95, q: 1.8 },
  ceramic: { f: 4300, amp: 0.42, dec: 28, bright: 1.35, level: 1.1, q: 6 },
  metal: { f: 5600, amp: 0.38, dec: 60, bright: 1.4, level: 1.1, q: 8 },
};
const PROFILE = {
  cherry: { f: 1, hollow: 1, level: 1, travel: 0 },
  xda: { f: 0.92, hollow: 1.1, level: 1.04, travel: 0.2 },
  sa: { f: 0.82, hollow: 1.35, level: 1.12, travel: 0.6 },
};

const pick = (table, id, fallback) => table[id] || table[fallback];
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(+v) ? +v : 0.5));

/** Turn a set of parts into synthesis parameters. `tweak` lets presets nudge a value. */
export function derive(parts, tweak = {}) {
  const p = { ...DEFAULT_PARTS, ...parts };
  const s = clamp01(p.spring), l = clamp01(p.lube), foam = clamp01(p.foam);
  const stem = pick(STEM, p.stem, 'pom');
  const hous = pick(HOUSING, p.housing, 'nylon');
  const plate = pick(PLATE, p.plate, 'fr4');
  const mount = pick(MOUNT, p.mount, 'top');
  const kase = pick(CASE, p.case, 'alu');
  const caps = pick(CAPS, p.caps, 'pbt');
  const prof = pick(PROFILE, p.profile, 'cherry');
  const silent = p.type === 'silent';
  const quiet = silent ? 0.38 : 1;

  const d = {
    travel: 4.2 + (1 - s) * 1.6 + prof.travel + (p.type === 'tactile' ? 0.8 : p.type === 'clicky' ? 0.6 : 0),
    tr: {
      f: stem.trF * Math.sqrt(caps.bright) * mount.hi,
      q: stem.trQ,
      dur: stem.trDur * (silent ? 1.6 : 1),
      amp: stem.trAmp * (1 - 0.15 * s) * quiet,
    },
    tick: stem.tick * caps.bright * mount.hi * (silent ? 0.15 : 1),
    thump: { f: stem.thumpF * Math.sqrt(prof.f) * mount.f, amp: stem.thumpAmp * mount.thump * (silent ? 0.7 : 1), dec: 22 * (1 + 0.3 * l) },
    modes: [
      ...plate.map(([f, a, dec]) => ({
        f: f * mount.f * (1 - 0.08 * l) * Math.pow(prof.f, 0.3),
        amp: a * (silent ? 0.55 : 1) * (f > 1500 ? mount.hi : 1),
        dec: dec * mount.dec * stem.mdec,
        q: PLATE_Q[p.plate] || 2.5,
      })),
      { f: caps.f * prof.f, amp: caps.amp * (silent ? 0.4 : 1), dec: caps.dec, q: caps.q },
    ],
    hollow: { f: kase.f, amp: kase.amp * mount.hollow * prof.hollow * (1 - 0.85 * foam), dec: kase.dec * (1 - 0.4 * foam) },
    ring: kase.ring && foam < 0.5 ? { f: kase.ring[0], amp: kase.ring[1] * (1 - foam) ** 2 * 0.6, dec: kase.ring[2] * 0.6 } : null,
    ping: { f: 5200 + 1400 * s, amp: l > 0.6 ? 0 : 0.03 * (1 - l) ** 2 * (silent ? 0.5 : 1), dec: 120 },
    scratch: p.type === 'clicky' ? 0 : 0.1 * Math.pow(1 - l, 2) * quiet,
    bump: p.type === 'tactile' ? 0.5 : 0,
    click: p.type === 'clicky' ? 1 : 0,
    rel: { amp: hous.relAmp * (0.75 + 0.5 * s) * (silent ? 0.3 : 1), bright: hous.relBright },
    rattle: (0.05 + 0.3 * (1 - l)) * quiet,
    level: caps.level * prof.level,
    lp: (silent ? 9000 : 17000) * (kase.lp || 1),
  };
  return applyTweak(d, tweak);
}

function applyTweak(d, t) {
  for (const [k, v] of Object.entries(t)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && d[k] && typeof d[k] === 'object') d[k] = { ...d[k], ...v };
    else d[k] = v;
  }
  return d;
}

// ---------- share codes: a whole switch in one short line ----------

const ORDER = ['type', 'stem', 'housing', 'plate', 'mount', 'case', 'caps', 'profile'];

export function encodeShare(name, parts) {
  const p = { ...DEFAULT_PARTS, ...parts };
  const idx = ORDER.map((k) => Math.max(0, PARTS[k].options.findIndex((o) => o.id === p[k])));
  const sl = ['spring', 'lube', 'foam'].map((k) => Math.round(clamp01(p[k]) * 35));
  const color = (p.color || '#f2e6cf').replace('#', '');
  const digits = [...idx, ...sl].map((n) => n.toString(36)).join('');
  const label = encodeURIComponent(String(name || 'Forged').slice(0, 32));
  return `thock-${digits}-${color}-${label}`;
}

export function decodeShare(code) {
  const m = /^thock-([0-9a-z]{11})-([0-9a-fA-F]{6})-(.*)$/.exec(String(code || '').trim());
  if (!m) return null;
  const ds = [...m[1]].map((c) => parseInt(c, 36));
  const parts = {};
  ORDER.forEach((k, i) => {
    const opt = PARTS[k].options[ds[i]];
    parts[k] = opt ? opt.id : DEFAULT_PARTS[k];
  });
  ['spring', 'lube', 'foam'].forEach((k, i) => { parts[k] = Math.min(1, ds[8 + i] / 35); });
  parts.color = `#${m[2].toLowerCase()}`;
  let name = 'Forged';
  try { name = decodeURIComponent(m[3]) || name; } catch { /* keep default */ }
  return { name, parts };
}

// ---------- names for new switches ----------

const ADJ = ['Velvet', 'Brass', 'Midnight', 'Honey', 'Paper', 'Copper', 'Smoky', 'Lunar', 'Quiet', 'Marble', 'Static', 'Amber', 'Glacier', 'Toasted', 'Hollow', 'Satin', 'Rusty', 'Neon', 'Woolly', 'Granite'];
const NOUN = ['Anvil', 'Pebble', 'Thunder', 'Biscuit', 'Lantern', 'Badger', 'Comet', 'Kettle', 'Domino', 'Harbor', 'Mallet', 'Pocket', 'Rivet', 'Lagoon', 'Cobble', 'Moth', 'Tumbler', 'Sprocket', 'Walrus', 'Ember'];

export function randomName(rand = Math.random) {
  return `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]}`;
}

/** Words that describe a set of parts, shown under the Forge diagram. */
export function describe(parts) {
  const p = { ...DEFAULT_PARTS, ...parts };
  const deep = ['nylon', 'upe'].includes(p.stem) || ['pc', 'pom', 'none'].includes(p.plate) || p.profile === 'sa';
  const bright = ['pc', 'ly'].includes(p.stem) || ['abs', 'ceramic', 'metal'].includes(p.caps) || ['alu', 'carbon', 'brass'].includes(p.plate);
  const tone = deep && !bright ? 'Deep thock' : bright && !deep ? 'Bright clack' : deep ? 'Thock with a bright edge' : 'Balanced, neither thock nor clack';
  const feel = p.lube > 0.7 ? 'smooth' : p.lube < 0.3 ? 'scratchy' : 'a little scratchy';
  const body = p.foam > 0.7 ? 'tight' : p.foam < 0.3 ? 'hollow' : 'full';
  return `${tone}, ${feel}, ${body}`;
}
