// The website's tester: the app's own sound engine, running in the page.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/doto/index.css';
import './site.css';
import { Engine } from '../src/engine/engine.js';
import { SWITCH_MAP } from '../src/engine/switches.js';
import { BOARD, MODS, BROWSER_CODES, isPrintable } from '../src/shared/keys.js';
import { Pace } from '../src/shared/pace.js';

const PICKS = ['butterscotch', 'deep-cocoa', 'marble-run', 'ink-brass', 'cloud-nine', 'brown-bag', 'bluebird', 'buckle', 'typewriter'];
const FAMILY = { signature: 'Signature', linear: 'Linear', tactile: 'Tactile', clicky: 'Clicky', silent: 'Silent', vintage: 'Vintage' };
const $ = (id) => document.getElementById(id);

let engine = null;
let current = SWITCH_MAP.get(PICKS[0]);
const pace = new Pace();

// Browsers only allow sound after a gesture, so the engine starts on the first key or click.
async function ready() {
  if (!engine) {
    engine = new Engine();
    engine.setLevels(+$('vol').value, 1);
    engine.setTone(+$('tone').value, 0);
    await engine.setSwitch(current);
  }
  engine.resume();
  return engine;
}

// switch picker
for (const id of PICKS) {
  const s = SWITCH_MAP.get(id);
  const b = document.createElement('button');
  b.className = 'cap' + (s === current ? ' on' : '');
  b.setAttribute('role', 'radio');
  b.setAttribute('aria-checked', s === current);
  const dot = document.createElement('i');
  dot.style.background = s.color;
  b.append(dot, s.name);
  b.onclick = async () => {
    current = s;
    document.querySelectorAll('#picker .cap').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    $('name').textContent = s.name;
    $('fam').textContent = FAMILY[s.family] || s.family;
    const e = await ready();
    await e.setSwitch(s);
    e.key(30, true);
    setTimeout(() => e.key(30, false), 90);
  };
  $('picker').append(b);
}

// on-screen board: lights up with real keys, and can be clicked
const keyEls = new Map();
for (const row of BOARD) {
  const r = document.createElement('div');
  r.className = 'krow';
  for (const [code, label, w = 1] of row) {
    const k = document.createElement('div');
    k.className = 'key' + (MODS.has(code) || code === 14 || code > 3600 ? ' mod' : '') + (code === 1 || code === 28 ? ' acc' : '');
    k.style.setProperty('--w', w);
    k.textContent = label;
    k.onpointerdown = () => press(code, true);
    k.onpointerup = k.onpointerleave = (e) => { if (e.type === 'pointerup' || e.buttons) press(code, false); };
    keyEls.set(code, k);
    r.append(k);
  }
  $('kb').append(r);
}

const down = new Set();
async function press(code, isDown) {
  if (isDown) {
    if (down.has(code)) return;
    down.add(code);
    pace.press(Date.now(), isPrintable(code));
  } else {
    if (!down.has(code)) return;
    down.delete(code);
  }
  keyEls.get(code)?.classList.toggle('down', isDown);
  const e = await ready();
  e.key(code, isDown);
}

window.addEventListener('keydown', (ev) => {
  const code = BROWSER_CODES[ev.code];
  if (code == null || ev.repeat || ev.target.closest?.('input, textarea, select')) return;
  if (code === 57 || code === 14 || ev.key === "'" || ev.key === '/') ev.preventDefault(); // keep the page still
  press(code, true);
});
window.addEventListener('keyup', (ev) => {
  const code = BROWSER_CODES[ev.code];
  if (code != null) press(code, false);
});

$('vol').oninput = (e) => engine?.setLevels(+e.target.value, 1);
$('tone').oninput = (e) => engine?.setTone(+e.target.value, 0);

setInterval(() => {
  const now = Date.now();
  $('wpm').textContent = pace.wpm(now);
  if (pace.typing(now)) $('hint').textContent = 'That’s it. Now imagine it in every app.';
}, 250);
