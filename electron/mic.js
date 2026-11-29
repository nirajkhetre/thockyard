// Notices when another app is recording from the microphone (a call), so thockyard can
// play softer or step aside. It never opens the microphone itself.
import { spawn, execFile } from 'node:child_process';
import path from 'node:path';

// Apps that hold the mic open all the time and would look like a permanent call.
const ALWAYS_ON = /^(nvidia broadcast|voicemod|krisp|steelseries ?sonar|wavelink|elgato wave link|obs64|obs)$/i;

export function watchMic(scriptDir, onChange) {
  let current = [];
  const emit = (list) => {
    const apps = list.filter((n) => n && !ALWAYS_ON.test(n) && !/thockyard|electron/i.test(n));
    if (apps.join('|') !== current.join('|')) { current = apps; onChange(apps); }
  };

  if (process.platform === 'win32') {
    let child = null, stopped = false;
    const start = () => {
      child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(scriptDir, 'mic-win.ps1'), '-ParentPid', String(process.pid)], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
      let buf = '';
      child.stdout.on('data', (d) => {
        buf += d;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          try { emit(JSON.parse(line)); } catch { /* partial */ }
        }
      });
      child.on('exit', () => { if (!stopped) setTimeout(start, 5000); });
    };
    start();
    return { stop() { stopped = true; child?.kill(); }, supported: true };
  }

  if (process.platform === 'linux') {
    const poll = () => execFile('pactl', ['list', 'source-outputs'], { timeout: 1500 }, (err, out) => {
      if (err) return;
      const names = [...String(out).matchAll(/application\.name = "([^"]+)"/g)].map((m) => m[1]);
      emit([...new Set(names)]);
    });
    const t = setInterval(poll, 2500);
    poll();
    return { stop() { clearInterval(t); }, supported: true };
  }

  return { stop() {}, supported: false };
}
