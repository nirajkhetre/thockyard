// window.thock in the app; in a plain browser (npm run dev) a mock that runs the real engine
// in the page, so the UI can be designed and tried without Electron.
import { DEFAULTS } from '../shared/defaults.js';
import { Pace, Ledger } from '../shared/pace.js';
import { BROWSER_CODES as CODE_OF } from '../shared/keys.js';

function mock() {
  const listeners = {};
  const emit = (ch, d) => (listeners[ch] || []).forEach((f) => f(d));
  let settings = structuredClone(DEFAULTS);
  settings.recentApps = [{ id: 'code.exe', name: 'VS Code' }, { id: 'chrome.exe', name: 'Chrome' }, { id: 'slack.exe', name: 'Slack' }, { id: 'zoom.exe', name: 'Zoom' }];
  const status = { app: { id: 'code.exe', name: 'VS Code' }, mic: [], micSupported: true, headphones: true, output: 'Speakers (browser)', outputs: [], hushed: false, backend: 'browser', situation: { gain: 1, reason: 'self' } };
  const pace = new Pace();
  const ledger = new Ledger(null);
  let engine = null;
  let preview = null;
  const ensure = async () => {
    if (!engine) {
      const { Engine } = await import('../engine/engine.js');
      const { findSwitch } = await import('../engine/switches.js');
      engine = new Engine();
      engine.find = findSwitch;
      engine.score.onChord = (c) => emit('chord', c);
    }
    engine.resume();
    return engine;
  };
  const sync = async () => {
    const e = await ensure();
    const spec = preview || e.find(settings.switchId, settings.forged.map((f) => ({ ...f, kind: 'switch' })));
    await e.setSwitch(spec);
    e.setLevels(settings.volume, 1);
    e.setTone(settings.tone.x, settings.tone.y);
    e.setRoom(settings.room);
    e.setOptions(settings);
    e.weather.set(settings.weather);
    e.score.set(settings.score);
  };
  const merge = (a, b) => {
    for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && k !== 'apps' ? merge({ ...a[k] }, v) : v;
    return a;
  };
  const down = new Set();
  window.addEventListener('keydown', async (ev) => {
    const code = CODE_OF[ev.code];
    if (code == null || down.has(code)) return;
    down.add(code);
    pace.press(Date.now(), /^(Key|Digit|Space|Comma|Period|Slash|Semicolon|Quote|Bracket|Minus|Equal|Backquote|Enter)/.test(ev.code));
    ledger.key(code, true);
    emit('key', [code, 1]);
    const e = engine || (await ensure().then(sync).then(() => engine));
    const n = e.key(code, true);
    if (n != null) emit('note', n);
  });
  window.addEventListener('keyup', (ev) => {
    const code = CODE_OF[ev.code];
    if (code == null) return;
    down.delete(code);
    emit('key', [code, 0]);
    engine?.key(code, false);
  });
  setInterval(() => {
    const now = Date.now();
    const live = { wpm: pace.wpm(now), flow: pace.flow(now), typing: pace.typing(now), zone: false, bars: pace.bars(), today: ledger.today().presses };
    engine?.weather.pace(live.wpm, live.typing);
    emit('live', live);
  }, 200);
  return {
    platform: 'browser',
    send(ch, d) {
      if (ch === 'set') { settings = merge(settings, d); if (engine) sync(); }
      if (ch === 'audition') ensure().then(async (e) => { const s = d.spec || e.find(d.id, settings.forged.map((f) => ({ ...f, kind: 'switch' }))); const n = await e.audition(s, d.code, d.down); if (n != null) emit('note', n); });
      if (ch === 'preview') { preview = d ? { id: 'preview', kind: 'switch', name: d.name, parts: d.parts, rev: Math.random() } : null; if (engine) sync(); }
      if (ch === 'hush') { status.hushed = !status.hushed; emit('status', { ...status }); }
    },
    async invoke(ch, d) {
      if (ch === 'state') return { settings, status, stats: ledger.summary(), platform: 'browser', version: 'dev' };
      if (ch === 'stats') return ledger.summary();
      if (ch === 'forge:save') {
        const id = d.id?.startsWith('forged:') ? d.id : `forged:${Date.now().toString(36)}`;
        const item = { id, name: d.name, parts: d.parts, created: Date.now() };
        settings.forged = settings.forged.filter((f) => f.id !== id).concat(item);
        if (!settings.favorites.includes(id)) settings.favorites = [...settings.favorites, id];
        if (d.use) settings.switchId = id;
        emit('settings', settings);
        return item;
      }
      if (ch === 'forge:delete') { settings.forged = settings.forged.filter((f) => f.id !== d); emit('settings', settings); return true; }
      return { ok: false, error: 'Only in the desktop app' };
    },
    on(ch, fn) { (listeners[ch] ||= []).push(fn); return () => { listeners[ch] = listeners[ch].filter((f) => f !== fn); }; },
  };
}

export const api = window.thock || mock();
export const IN_APP = !!window.thock;
