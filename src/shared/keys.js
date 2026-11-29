// Key layout and key facts shared by the main process, the sound engine and the UI.
// Codes are libuiohook virtual codes (the same numbers Mechvibes packs use).

// A 65% board: what the app draws. [code, label, width in units]
export const BOARD = [
  [[1, 'esc'], [2, '1'], [3, '2'], [4, '3'], [5, '4'], [6, '5'], [7, '6'], [8, '7'], [9, '8'], [10, '9'], [11, '0'], [12, '-'], [13, '='], [14, 'back', 2], [3667, 'del']],
  [[15, 'tab', 1.5], [16, 'Q'], [17, 'W'], [18, 'E'], [19, 'R'], [20, 'T'], [21, 'Y'], [22, 'U'], [23, 'I'], [24, 'O'], [25, 'P'], [26, '['], [27, ']'], [43, '\\', 1.5], [3657, 'pgup']],
  [[58, 'caps', 1.75], [30, 'A'], [31, 'S'], [32, 'D'], [33, 'F'], [34, 'G'], [35, 'H'], [36, 'J'], [37, 'K'], [38, 'L'], [39, ';'], [40, "'"], [28, 'enter', 2.25], [3665, 'pgdn']],
  [[42, 'shift', 2.25], [44, 'Z'], [45, 'X'], [46, 'C'], [47, 'V'], [48, 'B'], [49, 'N'], [50, 'M'], [51, ','], [52, '.'], [53, '/'], [54, 'shift', 1.75], [57416, '↑'], [3663, 'end']],
  [[29, 'ctrl', 1.25], [3675, 'meta', 1.25], [56, 'alt', 1.25], [57, '', 6.25], [3640, 'alt'], [3677, 'fn'], [3613, 'ctrl'], [57419, '←'], [57424, '↓'], [57421, '→']],
];

export const BOARD_WIDTH = 16;

// x position (0..1 across the board) for every code we know, used for stereo placement.
const POS = new Map();
BOARD.forEach((row) => {
  let x = 0;
  for (const [code, , w = 1] of row) {
    POS.set(code, (x + w / 2) / BOARD_WIDTH);
    x += w;
  }
});
// Keys that are not drawn but still make sound.
const EXTRA = {
  41: 0.02, 59: 0.1, 60: 0.16, 61: 0.22, 62: 0.28, 63: 0.36, 64: 0.42, 65: 0.48, 66: 0.54, 67: 0.62, 68: 0.68, 87: 0.74, 88: 0.8,
  3639: 0.88, 70: 0.92, 3653: 0.96, 3666: 0.9, 3655: 0.93, 3677: 0.74, 69: 0.9, 3612: 0.98,
};
for (const [c, x] of Object.entries(EXTRA)) POS.set(Number(c), x);

/** Stereo position from -1 (left) to 1 (right). Numpad and unknown keys sit right. */
export function panFor(code) {
  const x = POS.has(code) ? POS.get(code) : 0.9;
  return Math.max(-1, Math.min(1, x * 2 - 1));
}

/** Row from 0 (top) to 4 (bottom), for musical mapping. */
export function rowFor(code) {
  for (let r = 0; r < BOARD.length; r++) if (BOARD[r].some(([c]) => c === code)) return r;
  return 2;
}

export const SPACE = 57;
export const ENTER = new Set([28, 3612]);
export const BACKSPACE = 14;
export const MODS = new Set([15, 58, 42, 54, 29, 3613, 56, 3640, 3675, 3676, 3677, 1]);

/** Sound class: which family of sample a key uses. */
export function classOf(code) {
  if (code === SPACE) return 'space';
  if (ENTER.has(code)) return 'enter';
  if (code === BACKSPACE) return 'back';
  if (MODS.has(code)) return 'mod';
  return 'alpha';
}

export const CLASSES = ['alpha', 'mod', 'back', 'enter', 'space'];

// Keys that produce text, counted for words per minute. Never which letter, only that it was one.
const PRINTABLE = new Set([
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35,
  36, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 57,
]);
export const isPrintable = (code) => PRINTABLE.has(code);

/** Small stable hash so a key always gets the same variation of a sound. */
export function keyHash(code) {
  let h = code * 2654435761;
  h ^= h >>> 15;
  return Math.abs(h);
}

export const LABELS = new Map(BOARD.flat().map(([c, l]) => [c, l]));

// KeyboardEvent.code -> libuiohook code, for the browser (dev mock and the website tester)
export const BROWSER_CODES = {
  Escape: 1, Digit1: 2, Digit2: 3, Digit3: 4, Digit4: 5, Digit5: 6, Digit6: 7, Digit7: 8, Digit8: 9, Digit9: 10, Digit0: 11, Minus: 12, Equal: 13, Backspace: 14,
  Tab: 15, KeyQ: 16, KeyW: 17, KeyE: 18, KeyR: 19, KeyT: 20, KeyY: 21, KeyU: 22, KeyI: 23, KeyO: 24, KeyP: 25, BracketLeft: 26, BracketRight: 27, Enter: 28,
  ControlLeft: 29, KeyA: 30, KeyS: 31, KeyD: 32, KeyF: 33, KeyG: 34, KeyH: 35, KeyJ: 36, KeyK: 37, KeyL: 38, Semicolon: 39, Quote: 40, Backquote: 41,
  ShiftLeft: 42, Backslash: 43, KeyZ: 44, KeyX: 45, KeyC: 46, KeyV: 47, KeyB: 48, KeyN: 49, KeyM: 50, Comma: 51, Period: 52, Slash: 53, ShiftRight: 54,
  AltLeft: 56, Space: 57, CapsLock: 58, AltRight: 3640, ControlRight: 3613, MetaLeft: 3675, ArrowUp: 57416, ArrowLeft: 57419, ArrowRight: 57421, ArrowDown: 57424,
  Delete: 3667, PageUp: 3657, PageDown: 3665, End: 3663, Home: 3655,
};
