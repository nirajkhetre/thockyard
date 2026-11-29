// The overlay window: hosts the sound engine and draws the island at the top of the screen.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/doto/index.css';
import './overlay.css';
import { Engine } from '../engine/engine.js';
import { SWITCH_MAP } from '../engine/switches.js';
import { colorway } from '../shared/colorways.js';

const api = window.thock;
const engine = new Engine();
window.__engine = engine; // for the self-check in --shots

const $ = (s) => document.querySelector(s);
const island = $('#island');
const bars = $('.isl-bars');
for (let i = 0; i < 12; i++) bars.appendChild(document.createElement('i'));
const barEls = [...bars.children];

let cfg = { island: true };
let switchColor = '#f2e6cf';
let hideTimer = 0;
let toastTimer = 0;
let mode = 'idle';

function setMode(m) {
  mode = m;
  island.dataset.state = cfg.island ? m : 'idle';
}

// ---------- engine wiring ----------

engine.score.onChord = (name) => api.send('chord', name);

api.on('switch', async (spec) => {
  if (!spec) return;
  await engine.setSwitch(spec);
  switchColor = spec.color || spec.parts?.color || (SWITCH_MAP.get(spec.id)?.color) || '#f2e6cf';
  island.style.setProperty('--stem', switchColor);
});

api.on('cfg', (c) => {
  const prev = cfg;
  cfg = c;
  engine.setLevels(c.volume, c.gain);
  engine.setTone(c.tone?.x || 0, c.tone?.y || 0);
  engine.setRoom(c.room ?? 0.15);
  engine.setOptions({ spatial: c.spatial, release: c.release, mouse: c.mouse, scroll: c.scroll });
  engine.weather.set({ kind: c.weather?.kind || null, volume: c.weather?.volume ?? 0.45, living: c.weather?.living !== false });
  engine.score.set({ enabled: !!c.score?.enabled, instrument: c.score?.instrument, prog: c.score?.prog, key: c.score?.key, blend: c.score?.blend });
  if (c.output !== prev.output) engine.setOutput(c.output);
  const cw = colorway(c.colorway);
  island.style.setProperty('--accent', cw.vars['--led']);
  island.style.setProperty('--glow', cw.vars['--led-glow']);
  if (!c.island) island.dataset.state = 'idle';
});

api.on('k', ([code, down]) => {
  const note = engine.key(code, !!down);
  if (note != null) api.send('note', note);
  if (down) {
    island.classList.remove('tap');
    void island.offsetWidth;
    island.classList.add('tap');
  }
});
api.on('m', ([button, down, x]) => engine.mouse(button, !!down, x));
api.on('w', (x) => engine.wheel(x));
api.on('aud', async ({ spec, code, down }) => {
  const note = await engine.audition(spec, code, !!down);
  if (note != null) api.send('note', note);
});
api.on('warm', (spec) => { if (spec) engine.prepare(spec); });

// ---------- island ----------

api.on('live', (l) => {
  engine.weather.pace(l.wpm, l.typing);
  $('.isl-wpm b').textContent = l.wpm;
  island.style.setProperty('--flow', `${l.flow}%`);
  island.classList.toggle('zone', !!l.zone);
  l.bars.forEach((h, i) => { barEls[i].style.transform = `scaleY(${h.toFixed(2)})`; });
  if (mode === 'toast') return;
  if (l.typing) {
    clearTimeout(hideTimer);
    setMode('live');
  } else {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (mode === 'live') setMode('idle'); }, 1400);
  }
});

const ICONS = {
  switch: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5v9M7.5 12h9" stroke="var(--stem)" stroke-width="3.2" stroke-linecap="round"/></svg>',
  hush: '<svg viewBox="0 0 24 24"><path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  call: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="12" rx="4" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M4 14c2-6 4-6 6 0s4 6 6 0 3-5 4-2" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
};

api.on('toast', ({ title, sub, kind = 'info' }) => {
  if (!cfg.island) return;
  $('.isl-text b').textContent = title;
  $('.isl-text small').textContent = sub || '';
  const icon = $('.isl-icon');
  icon.innerHTML = ICONS[kind] || ICONS.info;
  icon.dataset.kind = kind;
  clearTimeout(toastTimer);
  setMode('toast');
  toastTimer = setTimeout(() => setMode('idle'), 2600);
});

// ---------- where the sound goes ----------

const HEADPHONES = /head(phone|set)|earbud|earphone|airpods|buds|bluetooth|hands-free|wh-1000|bose|beats|jabra|sennheiser|galaxy buds|nothing ear/i;

async function devices() {
  try {
    const list = await navigator.mediaDevices.enumerateDevices();
    const outs = list.filter((d) => d.kind === 'audiooutput');
    const current = outs.find((d) => d.deviceId === (cfg.output || 'default')) || outs.find((d) => d.deviceId === 'default') || outs[0];
    const label = (current?.label || '').replace(/^Default - /, '');
    api.send('devices', {
      headphones: HEADPHONES.test(label),
      label,
      outputs: outs.filter((d) => d.deviceId !== 'communications').map((d) => ({ id: d.deviceId, label: d.label.replace(/^Default - /, 'System default: ') })),
    });
  } catch { /* no devices API */ }
}
navigator.mediaDevices?.addEventListener('devicechange', devices);
setTimeout(devices, 500);
setInterval(devices, 30000);
