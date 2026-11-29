// Global keyboard and mouse input. Only key codes and button numbers ever leave this file:
// no characters, no text, nothing about what was typed.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';

const require = createRequire(import.meta.url);

// evdev key codes match libuiohook codes for the main block; these are the exceptions.
const EVDEV_EXTRA = {
  96: 3612, 97: 3613, 100: 3640, 102: 3655, 103: 57416, 104: 3657, 105: 57419, 106: 57421, 107: 3663,
  108: 57424, 109: 3665, 110: 3666, 111: 3667, 125: 3675, 126: 3676, 127: 3677, 99: 3639, 119: 3653,
};
export const evdevToUiohook = (code) => EVDEV_EXTRA[code] ?? (code <= 88 ? code : null);

/**
 * Parse raw evdev input_event records (24 bytes on 64-bit: timeval, u16 type, u16 code, s32 value).
 * Calls back with {type, code, value} for each one.
 */
export function parseEvdev(buf, each, size = 24) {
  const off = size - 8;
  for (let i = 0; i + size <= buf.length; i += size) {
    each({ type: buf.readUInt16LE(i + off), code: buf.readUInt16LE(i + off + 2), value: buf.readInt32LE(i + off + 4) });
  }
}

function evdevDevices() {
  let text = '';
  try { text = fs.readFileSync('/proc/bus/input/devices', 'utf8'); } catch { return { keyboards: [], mice: [] }; }
  const keyboards = [], mice = [];
  for (const block of text.split(/\n\n+/)) {
    const handlers = /H: Handlers=([^\n]*)/.exec(block)?.[1] || '';
    const ev = /B: EV=(\w+)/.exec(block)?.[1] || '0';
    const node = /event\d+/.exec(handlers)?.[0];
    if (!node) continue;
    const bits = parseInt(ev, 16);
    if (handlers.includes('kbd') && (bits & 0x120013) === 0x120013) keyboards.push(`/dev/input/${node}`);
    else if (handlers.includes('mouse')) mice.push(`/dev/input/${node}`);
  }
  return { keyboards, mice };
}

/** Can we read raw input devices? (Wayland needs this; the user must be in the `input` group.) */
export function evdevReadable() {
  if (process.platform !== 'linux') return false;
  const { keyboards } = evdevDevices();
  return keyboards.length > 0 && keyboards.every((p) => { try { fs.accessSync(p, fs.constants.R_OK); return true; } catch { return false; } });
}

export class Input extends EventEmitter {
  constructor() {
    super();
    this.backend = null;
    this.error = null;
    this.streams = [];
  }

  start() {
    const wayland = process.platform === 'linux' && process.env.XDG_SESSION_TYPE === 'wayland';
    if (wayland && evdevReadable()) {
      this.startEvdev();
      return this;
    }
    try {
      const { uIOhook } = require('uiohook-napi');
      uIOhook.on('keydown', (e) => this.emit('key', e.keycode, true));
      uIOhook.on('keyup', (e) => this.emit('key', e.keycode, false));
      uIOhook.on('mousedown', (e) => this.emit('mouse', e.button, true, e.x, e.y));
      uIOhook.on('mouseup', (e) => this.emit('mouse', e.button, false, e.x, e.y));
      uIOhook.on('wheel', (e) => this.emit('wheel', e.x, e.y));
      uIOhook.start();
      this.hook = uIOhook;
      this.backend = wayland ? 'x11-on-wayland' : 'uiohook';
    } catch (e) {
      this.error = e.message;
      this.backend = null;
    }
    return this;
  }

  startEvdev() {
    const { keyboards, mice } = evdevDevices();
    const open = (p, onEvent) => {
      const s = fs.createReadStream(p, { highWaterMark: 24 * 64 });
      let rest = Buffer.alloc(0);
      s.on('data', (chunk) => {
        const data = rest.length ? Buffer.concat([rest, chunk]) : chunk;
        const whole = data.length - (data.length % 24);
        parseEvdev(data.subarray(0, whole), onEvent);
        rest = data.subarray(whole);
      });
      s.on('error', () => {});
      this.streams.push(s);
    };
    for (const p of keyboards) open(p, ({ type, code, value }) => {
      if (type !== 1 || value === 2) return; // EV_KEY, skip auto-repeat
      const c = evdevToUiohook(code);
      if (c != null) this.emit('key', c, value === 1);
    });
    for (const p of mice) open(p, ({ type, code, value }) => {
      if (type === 1 && code >= 272 && code <= 274) this.emit('mouse', code - 271, value === 1, null, null);
      if (type === 2 && code === 8) this.emit('wheel', null, null);
    });
    this.backend = 'evdev';
  }

  stop() {
    try { this.hook?.stop(); } catch { /* */ }
    this.streams.forEach((s) => s.destroy());
  }
}
