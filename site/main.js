// The website is the app's own stage and sound engine, laid out as one long page.
// Each section only says which view it wants; the stage does the moving, just as it does in the app.
import '@fontsource-variable/mona-sans/wdth.css';
import '../src/app/styles.css';
import './site.css';
import { Engine } from '../src/engine/engine.js';
import { WEATHERS } from '../src/engine/ambience.js';
import { SWITCHES, SWITCH_MAP } from '../src/engine/switches.js';
import { PARTS, DEFAULT_PARTS } from '../src/engine/parts.js';
import { COLORWAYS, applyColorway } from '../src/shared/colorways.js';
import { weatherInk } from '../src/shared/rooms.js';
import { BROWSER_CODES, isPrintable } from '../src/shared/keys.js';
import { Pace } from '../src/shared/pace.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 820;
const fingers = matchMedia('(pointer: coarse)').matches;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const TONES = [
  { id: 'thock', name: 'Deep thock', x: -0.85, y: 0 }, { id: 'cream', name: 'Creamy', x: -0.35, y: -0.05 }, { id: 'plain', name: 'Natural', x: 0, y: 0 },
  { id: 'pop', name: 'Poppy', x: 0.42, y: 0.1 }, { id: 'glass', name: 'Glass clack', x: 0.9, y: 0.15 },
];
// Until you have typed something here, the fingerprint shows how often each letter turns up in English.
const ENGLISH = { 57: 1, 18: 0.72, 20: 0.55, 30: 0.5, 24: 0.46, 23: 0.42, 49: 0.41, 31: 0.38, 35: 0.37, 19: 0.36, 32: 0.26, 38: 0.24, 46: 0.17, 22: 0.17, 50: 0.14, 14: 0.3 };

let now = null;                       // the section on screen
let current = SWITCH_MAP.get('butterscotch');
let chosen = null;                    // a colour you picked stays with you down the page
let weather = 'rain', heard = false;  // weather is only heard once you ask for it
let tone = { x: 0, y: 0 };
let parts = { ...DEFAULT_PARTS };
const presses = {};
let stage = null;

const SCENES = {
  board: { finish: 'butter', view: () => ['board', small() ? { move: [0, -0.3] } : { move: [0.25, -0.16], zoom: 0.87 }] },
  switches: { finish: 'ewhite', view: () => ['switches', { ids: SWITCHES.map((s) => s.id), move: [0, small() ? 0.1 : -0.04] }] },
  forge: { finish: 'navy', view: () => ['forge', { part: 'type', parts, shift: small() ? 0.04 : 0.34, move: [0, small() ? -0.12 : -0.01], zoom: small() ? 1.2 : 1 }] },
  tone: { finish: 'lilac', view: () => ['tone', { move: [0, small() ? -0.1 : -0.1], zoom: small() ? 1.45 : 0.9 }] },
  weather: { finish: 'butter', view: () => ['weather', { kind: weather, move: small() ? [0, -0.1] : [0.2, -0.13], zoom: small() ? 1 : 0.88 }] },
  rules: { finish: 'moss', view: () => (small() ? ['board', { move: [0, -0.62] }] : innerWidth < innerHeight * 1.25 ? ['board', { move: [0.12, 0.23], zoom: 0.8 }] : ['rules', {}]) },
  fingerprint: { finish: 'blush', view: () => ['stats', { mode: 'keys', heat: heat(), move: small() ? [0, -0.12] : [0.2, -0.08] }] },
  get: { finish: 'graphite', view: () => ['more', small() ? { move: [-0.3, -0.16] } : {}] },
};

function heat() {
  const n = Object.values(presses).reduce((a, b) => a + b, 0);
  if (n < 6) return ENGLISH;
  const max = Math.max(...Object.values(presses));
  return Object.fromEntries(Object.entries(presses).map(([c, k]) => [c, (k / max) ** 0.7]));
}

// ---------------------------------------------------------------- sound

let engine = null;
const bench = () => ({ id: 'bench', rev: JSON.stringify(parts), kind: 'switch', name: 'Forge', parts });
const playing = () => (now === 'forge' ? bench() : current);
function sound() {
  if (!engine) { engine = new Engine(); levels(); engine.setTone(tone.x, tone.y); engine.setSwitch(playing()); }
  return engine;
}
const levels = () => engine?.setLevels($('sound').checked ? +$('vol').value : 0, 1);
// The browser only lets a page make noise after you touch something.
const unlock = () => sound().resume();
addEventListener('pointerdown', unlock, { capture: true });
addEventListener('keydown', unlock, { capture: true });
const tune = () => engine?.setSwitch(playing());
const tap = (code = 34) => { play(code, true); setTimeout(() => play(code, false), 95); };
function play(code, down) { sound().key(code, down); }
const say = (spec, code, down) => sound().audition(spec, code, down);

// ---------------------------------------------------------------- the page

const heads = new Map();
/** Headline letters are keys: they pop up one after another, and one gives under each key you press. */
function letters(h) {
  const text = h.textContent;
  h.setAttribute('aria-label', text);
  let i = 0;
  h.replaceChildren(...text.split(' ').flatMap((w, k) => [k ? ' ' : '', make('span', { className: 'word', ariaHidden: 'true' }, ...[...w].map((c) => { const l = make('span', { className: 'l' }, make('span', { textContent: c })); l.style.setProperty('--i', i++); return l; }))]));
}
letters(document.querySelector('.mark'));
if (fingers) document.querySelectorAll('[data-touch]').forEach((e) => { e.textContent = e.dataset.touch; });
document.querySelectorAll('.view').forEach((v) => { const h = v.querySelector('h1,h2'); letters(h); heads.set(v.parentElement.id, h); });

function nudge(code) {
  if (calm) return;
  for (const h of [heads.get(now), document.querySelector('.mark')]) { const ls = h.querySelectorAll('.l > span'); ls[(code * 7) % ls.length].animate([{ transform: 'none' }, { transform: 'translateY(.085em)', offset: 0.3 }, { transform: 'none' }], { duration: 210, easing: 'ease-out' }); }
}

const line = document.querySelector('nav i'), links = [...document.querySelectorAll('nav a')];
function underline(id) {
  const a = links.find((x) => x.hash === `#${id}`) || (id === 'fingerprint' && links.find((x) => x.hash === '#rules'));
  links.forEach((x) => (x === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  line.style.opacity = a ? 1 : 0;
  if (a) { line.style.width = `${a.offsetWidth - 28}px`; line.style.transform = `translateX(${a.offsetLeft + 14}px)`; }
}

function paint() {
  const id = chosen || SCENES[now]?.finish || 'butter';
  const c = applyColorway(id, now === 'weather' ? weatherInk(weather) : null);
  document.querySelector('meta[name=theme-color]').content = c.room;
  document.querySelectorAll('.fin').forEach((b) => b.setAttribute('aria-checked', b.dataset.id === id));
  return id;
}

let wearing = 'butter';
function show(id, fresh = true) {
  if (!SCENES[id]) return;
  const was = now;
  if (id !== now) {
    now = id;
    document.querySelectorAll('.view').forEach((v) => { const s = v.parentElement.id; v.classList.toggle('on', s === id); v.classList.toggle('out', s === was); });
    underline(id);
    if (was === 'weather') { heard = false; engine?.weather.set({ kind: null }); }
    if (id === 'forge' || was === 'forge') tune();
  }
  const f = paint();
  if (!stage) return;
  if (f !== wearing) { stage.setFinish(f, { from: { x: 0, z: 3 } }); wearing = f; }
  if (fresh) { stage.go(...SCENES[id].view()); if (id === 'weather') stage.weather(weather, 0.4); if (id === 'tone') stage.tone(tone.x, tone.y, 0.15); }
}

// ---------------------------------------------------------------- controls

/** The app's sliding choice. */
function seg(box, label, options, value, pick) {
  const el = make('div', { className: 'seg' }), thumb = make('i', { className: 'thumb' });
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', label);
  const buttons = options.map((o) => { const b = make('button', { type: 'button', onclick: () => { set(o.id); pick(o); } }, make('span', { textContent: o.name })); b.setAttribute('role', 'radio'); return b; });
  function set(id) {
    const at = options.findIndex((o) => o.id === id);
    buttons.forEach((b, i) => { b.setAttribute('aria-checked', i === at); b.tabIndex = i === Math.max(0, at) ? 0 : -1; });
    const b = buttons[at];
    thumb.style.opacity = b ? 1 : 0;
    if (b) { thumb.style.width = `${b.offsetWidth}px`; thumb.style.transform = `translateX(${b.offsetLeft}px)`; el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
    value = id;
  }
  el.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    const n = (Math.max(0, options.findIndex((o) => o.id === value)) + d + options.length) % options.length;
    buttons[n].focus(); buttons[n].click();
  };
  el.append(thumb, ...buttons);
  box.append(el);
  new ResizeObserver(() => set(value)).observe(el);
  document.fonts.ready.then(() => set(value));
  return set;
}
const box = (k) => document.querySelector(`[data-seg=${k}]`);

function use(s) {
  current = s;
  stage?.setCurrent(looks(s));
  tune();
  setDock(s.id);
}
const setDock = seg(box('switch'), 'Switch', ['butterscotch', 'deep-cocoa', 'marble-run', 'brown-bag', 'bluebird', 'typewriter'].map((id) => SWITCH_MAP.get(id)), current.id, (s) => { use(s); stage?.roll(); setTimeout(tap, 60); });
const setTones = seg(box('tone'), 'Tone', TONES, 'plain', (t) => { move(t.x, t.y); setTimeout(tap, 240); });
seg(box('weather'), 'Weather', WEATHERS, weather, (w) => {
  weather = w.id; heard = true;
  sound().weather.set({ kind: weather, volume: 0.5, living: true });
  show('weather');
});

function move(x, y) {
  const lim = (v) => Math.max(-1, Math.min(1, v));
  tone = { x: lim(x), y: lim(y) };
  stage?.tone(tone.x, tone.y, 0.15);
  engine?.setTone(tone.x, tone.y);
  setTones(TONES.find((t) => Math.abs(t.x - tone.x) < 0.02 && Math.abs(t.y - tone.y) < 0.02)?.id);
}

$('finishes').append(...COLORWAYS.map((c) => {
  const b = make('button', { className: 'fin', title: c.name, onclick: () => { chosen = c.id; show(now, false); } });
  b.dataset.id = c.id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name);
  b.style.setProperty('--c', c.dark ? c.cap : c.case); b.style.setProperty('--a', c.accent);
  return b;
}));

const rows = ['type', 'stem', 'housing', 'plate', 'mount', 'case', 'caps', 'profile'].map((k) => {
  const word = make('b'), b = make('button', { type: 'button' }, make('span', { textContent: PARTS[k].label }), word);
  const write = () => { word.textContent = PARTS[k].options.find((o) => o.id === parts[k]).name; };
  b.onclick = () => {
    const o = PARTS[k].options;
    parts = { ...parts, [k]: o[(o.findIndex((x) => x.id === parts[k]) + 1) % o.length].id };
    write();
    rows.forEach((r) => r.setAttribute('aria-current', r === b));
    stage?.forge(parts); stage?.part(k);
    tune(); say(bench(), 30, true); stage?.key(-1, true);
    setTimeout(() => { say(bench(), 30, false); stage?.key(-1, false); }, 110);
  };
  b.setAttribute('aria-current', k === 'type');
  write();
  return b;
});
$('parts').append(...rows);

const fillVol = () => $('vol').style.setProperty('--p', `${$('vol').value * 100}%`);
$('vol').oninput = () => { fillVol(); levels(); };
$('sound').onchange = levels;
fillVol();

// The button names your system; every download lives on the same page.
const os = /Windows/.test(navigator.userAgent) ? 'Windows' : /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? 'Linux' : null;
if (os) document.querySelectorAll('.acts .get').forEach((a) => { a.textContent = `Download for ${os}`; });

// ---------------------------------------------------------------- typing

const pace = new Pace(), held = new Set();
function count(code) {
  presses[code] = (presses[code] || 0) + 1;
  pace.press(Date.now(), isPrintable(code));
  if (now === 'fingerprint') { const n = Object.values(presses).reduce((a, b) => a + b, 0); if (n >= 6) $('heat').textContent = `${n} presses on this page so far. They stay in your browser, and they are gone when you leave.`; stage?.go(...SCENES.fingerprint.view()); }
}
addEventListener('keydown', (e) => {
  const code = BROWSER_CODES[e.code];
  if (code == null || e.ctrlKey || e.metaKey || e.altKey) return;
  const on = e.target.closest?.('button, a, summary, input');
  if (on && ['Enter', 'Space'].includes(e.code)) return; // that one is for the control
  if (['Space', 'Quote', 'Slash', 'Backspace'].includes(e.code)) e.preventDefault(); // keep the page still
  if (e.repeat || held.has(code)) return;
  held.add(code);
  count(code); nudge(code);
  document.body.classList.add('typing');
  stage?.key(code, true);
  play(code, true);
});
addEventListener('keyup', (e) => {
  const code = BROWSER_CODES[e.code];
  if (!held.delete(code)) return;
  document.body.classList.remove('typing');
  stage?.key(code, false);
  play(code, false);
});
addEventListener('blur', () => { held.forEach((c) => stage?.key(c, false)); held.clear(); document.body.classList.remove('typing'); });
// A click is over once it is made: the space bar should thock, not press the button again.
addEventListener('click', (e) => { if (e.detail) e.target.closest?.('button')?.blur(); });

setInterval(() => {
  const t = Date.now(), wpm = pace.wpm(t), typing = pace.typing(t);
  $('wpm').textContent = wpm || '';
  $('say').textContent = wpm ? 'words a minute' : Object.keys(presses).length ? 'Now imagine it in every app.' : fingers ? 'Tap a key. It really plays.' : 'Type something. It really plays.';
  stage?.setFlow(pace.flow(t) / 100);
  if (now === 'weather') { engine?.weather.pace(wpm, typing); if (heard || typing) stage?.weather(weather, typing ? Math.min(1, 0.3 + (wpm / 100) * 0.7) : 0.3); }
}, 250);

// ---------------------------------------------------------------- touching the stage

const looks = (x) => ({ color: x.color, housing: x.parts?.housing || (x.kind === 'note' ? 'pc' : 'pom') });
const label = (id) => { const s = SWITCH_MAP.get(id); $('name').textContent = s?.name || ''; $('blurb').textContent = s?.blurb || ''; };
let drag = null, at = [0, 0];
addEventListener('pointermove', (e) => {
  at = [e.clientX, e.clientY];
  if (!drag) return;
  const nx = drag.x + (at[0] - drag.px) / (drag.u * 3.3), ny = drag.y - (at[1] - drag.py) / (drag.u * 1.35);
  move(nx, ny);
  if (Math.hypot(tone.x - drag.lx, tone.y - drag.ly) > 0.2) { drag.lx = tone.x; drag.ly = tone.y; tap(); }
}, { capture: true });
const touch = {
  hover: (id) => { if (id) label(id); },
  pick: (id, down) => { label(id); say(SWITCH_MAP.get(id), 34, down); if (!down) { stage.mark(id, id); use(SWITCH_MAP.get(id)); } },
  cap: (code, down) => { if (down) { count(code); nudge(code); } play(code, down); },
  hero: (down) => {
    if (now === 'forge') { say(bench(), 30, down); return; }
    play(34, down);
    if (down) { const a = stage.project(0, 1.5, 0), b = stage.project(1, 1.5, 0); drag = { px: at[0], py: at[1], ...tone, lx: tone.x, ly: tone.y, u: Math.abs(b[0] - a[0]) || 90 }; } else drag = null;
  },
};

// ---------------------------------------------------------------- start

document.body.classList.remove('flat');
const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.id === 'faq' ? underline('faq') : show(e.target.id))), { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('.scene, #faq').forEach((s) => seen.observe(s));
// Tabbing to a control brings its section along.
document.querySelectorAll('.view').forEach((v) => v.addEventListener('focusin', () => { if (v.parentElement.id !== now) v.parentElement.scrollIntoView(); }));
// Once the questions cover the stage there is nothing to draw.
new IntersectionObserver(([e]) => { document.querySelector('header').classList.toggle('over', e.boundingClientRect.top < 70); if (stage) { if (e.boundingClientRect.top < 8) stage.stop(); else stage.start(); } }, { threshold: [0, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1], rootMargin: '0px' }).observe($('faq'));
show('board');

import('../src/stage/stage.js').then(({ createStage }) => createStage($('stage'), touch)).then((s) => {
  stage = window.__stage = s;
  s.setLibrary(SWITCHES.map((x) => ({ id: x.id, ...looks(x) })));
  s.setCurrent(looks(current));
  s.setFinish('butter', { instant: true });
  s.intro(now === 'board' ? 'board' : '');
  s.start();
  show(now);
  addEventListener('resize', () => show(now));
  addEventListener('focus', () => s.setFocus(true)); addEventListener('blur', () => s.setFocus(false));
  (window.requestIdleCallback || setTimeout)(sound); // the first key should not have to wait for its sound
}).catch((e) => { console.warn('No 3D here, showing pictures.', e); document.body.classList.add('flat'); applyColorway('butter'); });
