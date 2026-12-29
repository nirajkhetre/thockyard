// thockyard main process: windows, tray, hotkeys, input, rules and stats.
import { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, screen, nativeImage, dialog, shell, systemPreferences, session } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Input } from './input.js';
import { createProbe } from './foreground.js';
import { watchMic } from './mic.js';
import { Pace, Ledger } from '../src/shared/pace.js';
import { DEFAULTS, merge, JsonFile } from './store.js';
import { SWITCH_MAP, SWITCHES, DEFAULT_SWITCH } from '../src/engine/switches.js';
import { colorway } from '../src/shared/colorways.js';
import { isPrintable, classOf, keyHash, BOARD } from '../src/shared/keys.js';
import { buildBank, VARIANTS } from '../src/engine/bank.js';
import { encodeWav } from '../src/engine/wav.js';
import { packConfig } from '../src/engine/packs.js';
import { WEATHERS } from '../src/engine/ambience.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const DEV_URL = process.env.THOCK_DEV_URL;
const SHOTS = process.argv.includes('--shots');
const START_HIDDEN = process.argv.includes('--hidden');
const IS_MAC = process.platform === 'darwin';

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
if (SHOTS) app.setPath('userData', path.join(os.tmpdir(), 'thockyard-shots'));
if (process.platform === 'win32') app.setAppUserModelId('io.github.nirajkhetre.thockyard');

if (!SHOTS && !app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

let win = null; // the app window (created on demand)
let overlay = null; // the always-there island + sound engine
let tray = null;
let quitting = false;

const dataDir = app.getPath('userData');
const settingsFile = new JsonFile(dataDir, 'settings.json', {});
const statsFile = new JsonFile(dataDir, 'stats.json', null);
const savedSettings = settingsFile.read();
let settings = merge(DEFAULTS, savedSettings);
// v2: keyboard sounds lead, the island is opt-in, instruments are extras.
if ((savedSettings.v || 1) < 2) {
  settings.island = false;
  settings.favorites = settings.favorites.filter((id) => SWITCH_MAP.get(id)?.family !== 'playful');
  if (SWITCH_MAP.get(settings.switchId)?.family === 'playful') settings.switchId = DEFAULT_SWITCH;
}
// v3: the board comes in colours. Graphite was only ever the default, so it moves to the new one.
if ((savedSettings.v || 1) < 3) {
  if (settings.colorway === 'graphite') settings.colorway = DEFAULTS.colorway;
  settings.v = 3;
  settingsFile.later(settings);
}
const ledger = new Ledger(statsFile.read());
const pace = new Pace();

const status = {
  app: null, mic: [], micSupported: false, headphones: true, output: '', outputs: [],
  hushed: false, backend: null, inputError: null, needsPermission: false, situation: { gain: 1, reason: null },
  fullscreen: false, wayland: process.platform === 'linux' && process.env.XDG_SESSION_TYPE === 'wayland',
};

// ---------------------------------------------------------------- pages

const pageUrl = (page) => (DEV_URL ? `${DEV_URL}/${page}.html` : null);
const pageFile = (page) => path.join(ROOT, 'dist', `${page}.html`);
const load = (w, page, hash = '') => (DEV_URL ? w.loadURL(pageUrl(page) + hash) : w.loadFile(pageFile(page), hash ? { hash: hash.slice(1) } : undefined));

const preload = path.join(HERE, 'preload.cjs');
const iconPath = path.join(ROOT, 'build', 'icon.png');

function lockDown(w) {
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  w.webContents.on('will-navigate', (e, url) => { if (!DEV_URL || !url.startsWith(DEV_URL)) e.preventDefault(); });
}

function createOverlay() {
  const d = screen.getPrimaryDisplay();
  const W = 520, H = 150;
  overlay = new BrowserWindow({
    width: W, height: H, x: Math.round(d.bounds.x + (d.bounds.width - W) / 2), y: d.bounds.y,
    transparent: true, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true,
    alwaysOnTop: true, hasShadow: false, show: false, backgroundColor: '#00000000', fullscreenable: false,
    webPreferences: { preload, backgroundThrottling: false, sandbox: true, contextIsolation: true },
  });
  overlay.setIgnoreMouseEvents(true);
  overlay.setAlwaysOnTop(true, 'screen-saver');
  if (IS_MAC) overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  lockDown(overlay);
  load(overlay, 'overlay');
  overlay.webContents.on('did-finish-load', () => {
    lastSwitch = null;
    pushOverlay();
    if (settings.island) overlay.showInactive();
  });
  overlay.on('closed', () => { overlay = null; });
}

function createWindow(section) {
  if (IS_MAC) app.dock?.show();
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    if (section) send(win, 'go', section);
    return win;
  }
  win = new BrowserWindow({
    width: 1220, height: 800, minWidth: 1040, minHeight: 700, show: false, backgroundColor: colorway(settings.colorway).room,
    title: 'thockyard', icon: iconPath,
    frame: IS_MAC, titleBarStyle: IS_MAC ? 'hiddenInset' : undefined, trafficLightPosition: { x: 18, y: 20 },
    webPreferences: { preload, sandbox: true, contextIsolation: true, spellcheck: false },
  });
  lockDown(win);
  load(win, 'index', section ? `#${section}` : '');
  win.once('ready-to-show', () => { if (!SHOTS) win.show(); });
  win.on('focus', () => pushOverlay());
  win.on('blur', () => pushOverlay());
  win.on('close', () => {
    if (!quitting && !settings.seenTrayTip) {
      settings.seenTrayTip = true;
      saveSettings();
      toast('Still here', 'thockyard keeps playing from the tray');
    }
  });
  win.on('closed', () => {
    win = null;
    preview = null;
    pushOverlay();
    if (IS_MAC) app.dock?.hide(); // a menu bar app again until the window comes back
  });
  return win;
}

const send = (w, ch, data) => { if (w && !w.isDestroyed()) w.webContents.send(ch, data); };

// ---------------------------------------------------------------- sound routing

let lastSwitch = null;
let preview = null; // a Forge switch being tried out in the app
let previewRev = 0;
const pressed = new Set();

const selfFocused = () => !!win && !win.isDestroyed() && win.isFocused();

function minutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function inQuietHours() {
  const q = settings.rules.quiet;
  if (!q.enabled) return false;
  const now = new Date();
  const t = now.getHours() * 60 + now.getMinutes();
  const a = minutes(q.from), b = minutes(q.to);
  return a <= b ? t >= a && t < b : t >= a || t < b;
}

/** Everything that decides how loud keys are right now, and which switch plays. */
function situation() {
  const r = settings.rules;
  let switchId = settings.switchId;
  if (selfFocused()) return { gain: 1, switchId, reason: 'self' };
  if (!settings.enabled) return { gain: 0, switchId, reason: 'off' };
  if (status.hushed) return { gain: 0, switchId, reason: 'hushed' };
  const rule = status.app && r.apps[status.app.id];
  if (rule?.mode === 'silent') return { gain: 0, switchId, reason: 'app' };
  if (rule?.mode === 'switch' && rule.switchId) switchId = rule.switchId;
  if (r.headphonesOnly && !status.headphones) return { gain: 0, switchId, reason: 'speakers' };
  let gain = 1, reason = rule?.mode === 'switch' ? 'app-switch' : null;
  if (status.mic.length && r.call !== 'keep') { gain *= r.call === 'mute' ? 0 : 0.3; reason = 'call'; }
  if (inQuietHours()) { gain *= settings.rules.quiet.mode === 'mute' ? 0 : 0.35; reason = reason || 'quiet'; }
  if (status.fullscreen && r.fullscreen !== 'keep') { gain *= r.fullscreen === 'mute' ? 0 : 0.35; reason = reason || 'fullscreen'; }
  return { gain, switchId, reason };
}

function specFor(id) {
  if (SWITCH_MAP.has(id)) return SWITCH_MAP.get(id);
  const f = settings.forged.find((x) => x.id === id);
  if (f) return { id: f.id, name: f.name, kind: 'switch', family: 'forged', parts: f.parts, rev: f.rev || 0 };
  const p = settings.packs.find((x) => x.id === id);
  if (p) {
    const data = readPack(p.dir);
    if (data) return { id: p.id, name: p.name, kind: 'pack', data };
  }
  return SWITCH_MAP.get(DEFAULT_SWITCH);
}

function pushOverlay() {
  if (!overlay) return;
  const sit = situation();
  const prevReason = status.situation.reason;
  status.situation = { gain: sit.gain, reason: sit.reason };
  const useSpec = sit.reason === 'self' && preview ? { ...preview, rev: previewRev } : null;
  const key = useSpec ? `preview:${previewRev}` : sit.switchId;
  if (key !== lastSwitch) {
    lastSwitch = key;
    send(overlay, 'switch', useSpec || specFor(sit.switchId));
  }
  send(overlay, 'cfg', {
    volume: settings.volume, gain: sit.gain, tone: settings.tone, room: settings.room, spatial: settings.spatial,
    release: settings.release, mouse: settings.mouse, scroll: settings.scroll, island: settings.island,
    weather: settings.weather, score: settings.score, output: settings.output, colorway: settings.colorway,
  });
  if (sit.reason !== prevReason) {
    send(win, 'status', status);
    if (sit.reason === 'call') toast('On a call', settings.rules.call === 'mute' ? 'Keys are silent until it ends' : 'Playing softly until it ends', 'call');
    if (prevReason === 'call' && sit.reason !== 'call') toast('Call ended', 'Back to full volume');
  }
}

function toast(title, sub = '', kind = 'info') {
  if (settings.island) send(overlay, 'toast', { title, sub, kind });
}

function playing() {
  return status.situation.gain > 0;
}

const DEBUG = !!process.env.THOCK_DEBUG;

function onKey(code, down) {
  // Debug logs Shift only, so a test can press it without anything you type ending up in a log.
  if (DEBUG && (code === 42 || code === 54)) console.log(`[key] shift ${down ? 'down' : 'up'} play=${playing()} reason=${status.situation.reason}`);
  if (down) {
    if (pressed.has(code)) return; // auto-repeat: real switches don't make sound for it
    pressed.add(code);
    const now = Date.now();
    const printable = isPrintable(code);
    pace.press(now, printable);
    ledger.key(code, printable);
  } else {
    if (!pressed.has(code)) return;
    pressed.delete(code);
  }
  if (playing()) send(overlay, 'k', [code, down ? 1 : 0]);
  if (win && win.isVisible()) send(win, 'key', [code, down ? 1 : 0]);
}

const xNorm = (x) => {
  if (x == null) return 0.5;
  const d = screen.getPrimaryDisplay();
  const w = d.size.width * (process.platform === 'win32' ? d.scaleFactor : 1);
  return Math.max(0, Math.min(1, x / w));
};

function onMouse(button, down, x) {
  if (down) ledger.click();
  if (playing() && settings.mouse) send(overlay, 'm', [button, down ? 1 : 0, xNorm(x)]);
}

function onWheel(x) {
  if (playing() && settings.scroll) send(overlay, 'w', xNorm(x));
}

// ---------------------------------------------------------------- live numbers

let wasTyping = false;
let zoneSince = 0;
function liveTick() {
  const now = Date.now();
  const typing = pace.typing(now);
  if (!typing && !wasTyping) return;
  wasTyping = typing;
  const wpm = pace.wpm(now);
  const flow = pace.flow(now);
  if (flow >= 62) zoneSince ||= now; else zoneSince = 0;
  const zone = zoneSince && now - zoneSince > 20000;
  if (zone) ledger.flowTick(0.2);
  if (typing && now - pace.burstStart > 10000) ledger.wpm(wpm);
  const live = { wpm, flow, typing, zone: !!zone, bars: pace.bars(), today: ledger.today().presses };
  send(overlay, 'live', live);
  send(win, 'live', live);
}

// ---------------------------------------------------------------- settings

function saveSettings() { settingsFile.later(() => settings); }

function applySettings(patch, quiet = false) {
  const before = settings;
  settings = merge(settings, patch);
  if (patch.rules?.apps) settings.rules.apps = patch.rules.apps;
  if ('launchAtLogin' in patch && patch.launchAtLogin !== before.launchAtLogin) setLoginItem(settings.launchAtLogin);
  if ('island' in patch && overlay) settings.island ? overlay.showInactive() : overlay.hide();
  saveSettings();
  pushOverlay();
  if (!quiet) send(win, 'settings', settings);
  updateTray();
}

function setLoginItem(on) {
  if (process.platform === 'linux') {
    const dir = path.join(os.homedir(), '.config', 'autostart');
    const file = path.join(dir, 'thockyard.desktop');
    try {
      if (on) {
        fs.mkdirSync(dir, { recursive: true });
        const exe = process.env.APPIMAGE || process.execPath;
        fs.writeFileSync(file, `[Desktop Entry]\nType=Application\nName=thockyard\nExec="${exe}" --hidden\nX-GNOME-Autostart-enabled=true\n`);
      } else fs.rmSync(file, { force: true });
    } catch (e) { console.error('[login]', e.message); }
    return;
  }
  app.setLoginItemSettings({ openAtLogin: on, args: ['--hidden'] });
}

// ---------------------------------------------------------------- packs

function readPack(dir) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
    const names = new Set();
    if (config.key_define_type !== 'multi') names.add(config.sound);
    else for (const v of Object.values(config.defines || {})) if (typeof v === 'string') names.add(v);
    const files = {};
    for (const n of names) {
      if (!n || n.includes('..')) continue;
      const p = path.join(dir, n);
      if (fs.existsSync(p)) files[n] = fs.readFileSync(p);
    }
    return { config, files };
  } catch (e) {
    console.error('[pack]', e.message);
    return null;
  }
}

async function importPack() {
  const res = await dialog.showOpenDialog(win, { title: 'Choose a Mechvibes sound pack folder', properties: ['openDirectory'] });
  if (res.canceled || !res.filePaths[0]) return { ok: false };
  const src = res.filePaths[0];
  let config;
  try { config = JSON.parse(fs.readFileSync(path.join(src, 'config.json'), 'utf8')); } catch {
    return { ok: false, error: 'That folder has no config.json, so it is not a Mechvibes pack.' };
  }
  const slug = String(config.id || config.name || path.basename(src)).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'pack';
  const id = `pack:${slug}`;
  const dest = path.join(dataDir, 'packs', slug);
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const p = path.join(src, f);
    if (fs.statSync(p).isFile() && /\.(json|wav|ogg|mp3|flac)$/i.test(f)) fs.copyFileSync(p, path.join(dest, f));
  }
  const packs = settings.packs.filter((p) => p.id !== id).concat({ id, name: config.name || slug, dir: dest });
  applySettings({ packs, switchId: id });
  return { ok: true, id, name: config.name || slug };
}

const EXPORT_CODES = [...new Set([...BOARD.flat().map(([c]) => c), 41, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 87, 88, 3612, 3655, 3666, 3639, 70, 3653, 69, 3676,
  71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 3637, 55])];

async function exportPack({ name, parts }) {
  const res = await dialog.showOpenDialog(win, { title: 'Export as a Mechvibes pack: choose where', properties: ['openDirectory', 'createDirectory'] });
  if (res.canceled || !res.filePaths[0]) return { ok: false };
  const slug = String(name || 'forged').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'forged';
  const dir = path.join(res.filePaths[0], `thockyard-${slug}`);
  fs.mkdirSync(dir, { recursive: true });
  const bank = buildBank({ kind: 'switch', parts });
  for (const cls of Object.keys(bank.press)) {
    bank.press[cls].forEach((b, v) => fs.writeFileSync(path.join(dir, `${cls}-${v + 1}.wav`), encodeWav([b], bank.sr)));
    bank.release[cls].forEach((b, v) => fs.writeFileSync(path.join(dir, `${cls}-${v + 1}-up.wav`), encodeWav([b], bank.sr)));
  }
  const fileFor = (code, up) => `${classOf(code)}-${(keyHash(code) % VARIANTS) + 1}${up ? '-up' : ''}.wav`;
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify(packConfig(`thockyard-${slug}`, name, EXPORT_CODES, fileFor), null, 2));
  shell.showItemInFolder(path.join(dir, 'config.json'));
  return { ok: true, dir };
}

// ---------------------------------------------------------------- tray and hotkeys

function cycleFavorite(dir) {
  const favs = settings.favorites.filter((id) => SWITCH_MAP.has(id) || settings.forged.some((f) => f.id === id) || settings.packs.some((p) => p.id === id));
  if (!favs.length) return;
  const i = favs.indexOf(settings.switchId);
  const next = favs[(i + dir + favs.length) % favs.length];
  applySettings({ switchId: next });
  toast(nameOf(next), 'Switched', 'switch');
}

const nameOf = (id) => specFor(id)?.name || 'Switch';

function hush(toggle = true) {
  status.hushed = toggle ? !status.hushed : false;
  pushOverlay();
  send(win, 'status', status);
  updateTray();
  toast(status.hushed ? 'Hushed' : 'Back on', status.hushed ? 'Press it again to bring the sound back' : nameOf(settings.switchId), status.hushed ? 'hush' : 'info');
}

function trayImage() {
  const file = path.join(ROOT, 'build', IS_MAC ? 'trayTemplate.png' : 'tray.png');
  const img = nativeImage.createFromPath(fs.existsSync(file) ? file : iconPath);
  return img.isEmpty() ? img : img.resize({ width: IS_MAC ? 18 : 16, height: IS_MAC ? 18 : 16 });
}

function updateTray() {
  if (!tray) return;
  const favs = settings.favorites.filter((id) => specFor(id));
  const menu = Menu.buildFromTemplate([
    { label: `Playing ${nameOf(settings.switchId)}`, enabled: false },
    { type: 'separator' },
    { label: 'Sound on', type: 'checkbox', checked: settings.enabled, click: (i) => applySettings({ enabled: i.checked }) },
    { label: 'Hush for now', type: 'checkbox', checked: status.hushed, accelerator: 'CommandOrControl+Alt+K', click: () => hush() },
    {
      label: 'Switch', submenu: [
        ...favs.map((id) => ({ label: nameOf(id), type: 'radio', checked: settings.switchId === id, click: () => applySettings({ switchId: id }) })),
        { type: 'separator' },
        { label: 'Open the library…', click: () => createWindow('switches') },
      ],
    },
    {
      label: 'Weather', submenu: [
        { label: 'Off', type: 'radio', checked: !settings.weather.kind, click: () => applySettings({ weather: { kind: null } }) },
        ...WEATHERS.map((w) => ({ label: w.name, type: 'radio', checked: settings.weather.kind === w.id, click: () => applySettings({ weather: { kind: w.id } }) })),
      ],
    },
    { label: 'Score mode', type: 'checkbox', checked: settings.score.enabled, click: (i) => applySettings({ score: { enabled: i.checked } }) },
    { type: 'separator' },
    { label: 'Open thockyard', click: () => createWindow() },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(`thockyard: ${status.hushed ? 'hushed' : settings.enabled ? nameOf(settings.switchId) : 'off'}`);
}

function registerHotkeys() {
  const keys = [
    ['CommandOrControl+Alt+K', () => hush()],
    ['CommandOrControl+Alt+]', () => cycleFavorite(1)],
    ['CommandOrControl+Alt+[', () => cycleFavorite(-1)],
  ];
  for (const [acc, fn] of keys) { try { globalShortcut.register(acc, fn); } catch { /* taken by another app */ } }
}

// ---------------------------------------------------------------- IPC

function ipc() {
  ipcMain.handle('state', () => ({
    settings, status, stats: ledger.summary(), platform: process.platform, version: app.getVersion(),
  }));
  ipcMain.on('set', (_e, patch) => { if (patch && typeof patch === 'object') applySettings(patch, true); });
  ipcMain.on('audition', (_e, a) => {
    if (!a) return;
    const spec = a.spec || specFor(a.id);
    send(overlay, 'aud', { spec, code: a.code, down: a.down });
  });
  ipcMain.on('warm', (_e, id) => send(overlay, 'warm', specFor(id)));
  ipcMain.on('preview', (_e, spec) => {
    preview = spec && spec.parts ? { id: 'preview', name: spec.name || 'Forge', kind: 'switch', parts: spec.parts } : null;
    previewRev++;
    pushOverlay();
  });
  ipcMain.on('win', (_e, what) => {
    if (!win) return;
    if (what === 'min') win.minimize();
    else if (what === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
    else if (what === 'close') win.close();
  });
  ipcMain.on('hush', () => hush());
  ipcMain.on('open', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
  ipcMain.handle('forge:save', (_e, f) => {
    const id = f.id && f.id.startsWith('forged:') ? f.id : `forged:${Date.now().toString(36)}`;
    const prev = settings.forged.find((x) => x.id === id);
    const item = { id, name: String(f.name || 'Forged').slice(0, 40), parts: f.parts, created: prev?.created || Date.now(), rev: (prev?.rev || 0) + 1 };
    const forged = settings.forged.filter((x) => x.id !== id).concat(item);
    const favorites = settings.favorites.includes(id) ? settings.favorites : settings.favorites.concat(id);
    if (settings.switchId === id) lastSwitch = null;
    applySettings({ forged, favorites, switchId: f.use ? id : settings.switchId });
    return item;
  });
  ipcMain.handle('forge:delete', (_e, id) => {
    applySettings({
      forged: settings.forged.filter((x) => x.id !== id),
      favorites: settings.favorites.filter((x) => x !== id),
      switchId: settings.switchId === id ? DEFAULT_SWITCH : settings.switchId,
    });
    return true;
  });
  ipcMain.handle('pack:import', () => importPack());
  ipcMain.handle('pack:export', (_e, f) => exportPack(f));
  ipcMain.handle('pack:remove', (_e, id) => {
    const p = settings.packs.find((x) => x.id === id);
    if (p && p.dir.startsWith(path.join(dataDir, 'packs'))) fs.rmSync(p.dir, { recursive: true, force: true });
    applySettings({ packs: settings.packs.filter((x) => x.id !== id), switchId: settings.switchId === id ? DEFAULT_SWITCH : settings.switchId });
    return true;
  });
  ipcMain.handle('stats', () => ledger.summary());
  ipcMain.handle('stats:reset', () => {
    ledger.data = { days: {}, total: { presses: 0, clicks: 0, bestWpm: 0, flowSec: 0 }, since: new Date().toISOString().slice(0, 10) };
    statsFile.write(ledger.data);
    return ledger.summary();
  });
  ipcMain.handle('permission', () => {
    if (IS_MAC) systemPreferences.isTrustedAccessibilityClient(true);
    return true;
  });
  ipcMain.on('devices', (_e, d) => {
    if (DEBUG && !status.engineReady) console.log(`[engine] ready, ${d.outputs?.length || 0} outputs, headphones=${!!d.headphones}`);
    status.engineReady = true;
    status.headphones = !!d.headphones;
    status.output = d.label || '';
    status.outputs = d.outputs || [];
    pushOverlay();
    send(win, 'status', status);
  });
  ipcMain.on('chord', (_e, c) => send(win, 'chord', c));
  ipcMain.on('note', (_e, n) => send(win, 'note', n));
}

// ---------------------------------------------------------------- watchers

function watchers() {
  const probe = createProbe();
  setInterval(async () => {
    const a = await probe().catch(() => null);
    if (!a) return;
    const self = a.pid === process.pid || /^(thockyard|electron)(\.exe)?$/i.test(a.id);
    const changed = !status.app || a.id !== status.app.id || a.fullscreen !== status.fullscreen;
    if (!self) {
      status.app = { id: a.id, name: a.name };
      status.fullscreen = a.fullscreen;
      if (!settings.recentApps.some((x) => x.id === a.id)) {
        settings.recentApps = [{ id: a.id, name: a.name }, ...settings.recentApps].slice(0, 24);
        saveSettings();
      }
    }
    if (changed && !self) {
      const rule = settings.rules.apps[a.id];
      pushOverlay();
      send(win, 'status', status);
      if (rule?.mode === 'switch') toast(nameOf(rule.switchId), `For ${a.name}`, 'switch');
      if (rule?.mode === 'silent') toast('Quiet here', `${a.name} is set to silent`, 'hush');
    }
  }, 1000);

  const mic = watchMic(HERE, (apps) => {
    status.mic = apps;
    pushOverlay();
    send(win, 'status', status);
  });
  status.micSupported = mic.supported;

  let quiet = inQuietHours();
  setInterval(() => {
    const q = inQuietHours();
    if (q !== quiet) { quiet = q; pushOverlay(); if (q) toast('Quiet hours', settings.rules.quiet.mode === 'mute' ? 'Keys are silent' : 'Playing softly'); }
  }, 30000);
}

// ---------------------------------------------------------------- start

const input = new Input();

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'speaker-selection' || perm === 'media'));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'media' || perm === 'speaker-selection');

  ipc();
  createOverlay();
  tray = new Tray(trayImage());
  tray.on('click', () => createWindow());
  updateTray();
  registerHotkeys();

  if (IS_MAC && !systemPreferences.isTrustedAccessibilityClient(false)) {
    status.needsPermission = true;
    const t = setInterval(() => {
      if (systemPreferences.isTrustedAccessibilityClient(false)) {
        clearInterval(t);
        status.needsPermission = false;
        input.stop();
        input.start();
        status.backend = input.backend;
        send(win, 'status', status);
      }
    }, 2000);
  }
  if (!SHOTS) {
    input.on('key', onKey).on('mouse', onMouse).on('wheel', onWheel).start();
    status.backend = input.backend;
    status.inputError = input.error;
    if (DEBUG) console.log(`[input] backend=${input.backend} error=${input.error}`);
    watchers();
  } else status.micSupported = true; // the pictures show Rules as it is on Windows and Linux
  setInterval(liveTick, 200);
  setInterval(() => { if (ledger.dirty) { ledger.dirty = false; ledger.prune(); statsFile.write(ledger.data); } }, 20000);

  if (!START_HIDDEN || SHOTS) createWindow();
  if (SHOTS) import('./shots.js').then((m) => m.run({ getWin: () => win, getOverlay: () => overlay, onKey, applySettings, toast, ROOT }));
});

app.on('second-instance', () => createWindow());
app.on('activate', () => createWindow());
app.on('window-all-closed', () => { /* keep running in the tray */ });
app.on('before-quit', () => {
  quitting = true;
  input.stop();
  globalShortcut.unregisterAll();
  if (ledger.dirty) statsFile.write(ledger.data);
  settingsFile.write(settings);
});

export { SWITCHES };
