// Which app is in front, and is it full screen? Used for per-app sounds and stepping aside.
// Only the program's name is read, never window titles or contents.
import { execFile } from 'node:child_process';
import { readFile, readlink } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const run = (cmd, args, timeout = 800) => new Promise((resolve) => {
  execFile(cmd, args, { timeout, windowsHide: true }, (err, out) => resolve(err ? '' : String(out)));
});

const pretty = (exe) => {
  const base = exe.replace(/\.(exe|app|bin|AppImage)$/i, '');
  const known = { code: 'VS Code', 'code - insiders': 'VS Code Insiders', chrome: 'Chrome', msedge: 'Edge', firefox: 'Firefox', explorer: 'File Explorer', windowsterminal: 'Terminal', winword: 'Word', excel: 'Excel', powerpnt: 'PowerPoint', slack: 'Slack', discord: 'Discord', spotify: 'Spotify', notion: 'Notion', figma: 'Figma', obsidian: 'Obsidian', zoom: 'Zoom', teams: 'Teams', 'ms-teams': 'Teams', idea64: 'IntelliJ IDEA', devenv: 'Visual Studio', cursor: 'Cursor', claude: 'Claude', 'gnome-terminal-server': 'Terminal', alacritty: 'Alacritty', kitty: 'kitty', thunderbird: 'Thunderbird', telegram: 'Telegram', whatsapp: 'WhatsApp', steam: 'Steam' };
  const k = base.toLowerCase();
  return known[k] || base.charAt(0).toUpperCase() + base.slice(1);
};

function windowsProbe() {
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  const kernel32 = koffi.load('kernel32.dll');
  const RECT = koffi.struct('TY_RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
  const MONITORINFO = koffi.struct('TY_MONITORINFO', { cbSize: 'uint32', rcMonitor: RECT, rcWork: RECT, dwFlags: 'uint32' });
  const GetForegroundWindow = user32.func('void * __stdcall GetForegroundWindow()');
  const GetWindowThreadProcessId = user32.func('uint32 __stdcall GetWindowThreadProcessId(void *hwnd, _Out_ uint32 *pid)');
  const GetWindowRect = user32.func('bool __stdcall GetWindowRect(void *hwnd, _Out_ TY_RECT *rect)');
  const MonitorFromWindow = user32.func('void * __stdcall MonitorFromWindow(void *hwnd, uint32 flags)');
  const GetMonitorInfoW = user32.func('bool __stdcall GetMonitorInfoW(void *mon, _Inout_ TY_MONITORINFO *info)');
  const GetClassNameW = user32.func('int __stdcall GetClassNameW(void *hwnd, uint16 *buf, int max)');
  const OpenProcess = kernel32.func('void * __stdcall OpenProcess(uint32 access, bool inherit, uint32 pid)');
  const QueryFullProcessImageNameW = kernel32.func('bool __stdcall QueryFullProcessImageNameW(void *h, uint32 flags, uint16 *buf, _Inout_ uint32 *size)');
  const CloseHandle = kernel32.func('bool __stdcall CloseHandle(void *h)');
  const cache = new Map();

  return async () => {
    const hwnd = GetForegroundWindow();
    if (!hwnd) return null;
    const pid = [0];
    GetWindowThreadProcessId(hwnd, pid);
    let exe = cache.get(pid[0]);
    if (!exe) {
      const h = OpenProcess(0x1000, false, pid[0]);
      if (h) {
        const buf = Buffer.alloc(1040);
        const size = [520];
        if (QueryFullProcessImageNameW(h, 0, buf, size)) exe = path.win32.basename(buf.toString('utf16le', 0, size[0] * 2));
        CloseHandle(h);
      }
      if (exe) { cache.set(pid[0], exe); if (cache.size > 200) cache.clear(); }
    }
    const cls = Buffer.alloc(256);
    const n = GetClassNameW(hwnd, cls, 128);
    const className = cls.toString('utf16le', 0, n * 2);
    let fullscreen = false;
    if (!['Progman', 'WorkerW', 'Shell_TrayWnd'].includes(className)) {
      const r = {};
      const mi = { cbSize: koffi.sizeof(MONITORINFO) };
      if (GetWindowRect(hwnd, r) && GetMonitorInfoW(MonitorFromWindow(hwnd, 2), mi)) {
        const m = mi.rcMonitor;
        fullscreen = r.left <= m.left && r.top <= m.top && r.right >= m.right && r.bottom >= m.bottom;
      }
    }
    if (!exe) return { id: 'unknown', name: 'Unknown', fullscreen, pid: pid[0] };
    return { id: exe.toLowerCase(), name: pretty(exe), fullscreen, pid: pid[0] };
  };
}

function linuxProbe() {
  if (process.env.XDG_SESSION_TYPE === 'wayland' && !process.env.DISPLAY) return async () => null;
  return async () => {
    const win = (await run('xdotool', ['getactivewindow'])).trim();
    if (!win) return null;
    const pid = parseInt(await run('xdotool', ['getwindowpid', win]), 10);
    let exe = '';
    if (pid) {
      exe = (await readFile(`/proc/${pid}/comm`, 'utf8').catch(() => '')).trim();
      if (!exe) exe = path.basename(await readlink(`/proc/${pid}/exe`).catch(() => ''));
    }
    const state = await run('xprop', ['-id', win, '_NET_WM_STATE']);
    const fullscreen = state.includes('_NET_WM_STATE_FULLSCREEN');
    if (!exe) return null;
    return { id: exe.toLowerCase(), name: pretty(exe), fullscreen, pid };
  };
}

function macProbe() {
  return async () => {
    const asn = (await run('lsappinfo', ['front'])).trim();
    if (!asn) return null;
    const info = await run('lsappinfo', ['info', '-only', 'name', asn]);
    const m = /"(?:LSDisplayName|name)"="([^"]+)"/.exec(info);
    if (!m) return null;
    return { id: m[1].toLowerCase(), name: m[1], fullscreen: false, pid: 0 };
  };
}

export function createProbe() {
  try {
    if (process.platform === 'win32') return windowsProbe();
    if (process.platform === 'darwin') return macProbe();
    return linuxProbe();
  } catch (e) {
    console.error('[foreground] unavailable:', e.message);
    return async () => null;
  }
}
