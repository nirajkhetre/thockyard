// electron tools/icons.js  - draws the app and tray icons from the logo, into build/.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'build');

// The mark from the app's header: a keycap over its board. Drawn in a 28 x 28 box.
const CAP = 'M4.7 14.2 7.4 5.6A3.6 3.6 0 0 1 10.8 3h6.4a3.6 3.6 0 0 1 3.4 2.6l2.7 8.6A2.2 2.2 0 0 1 21.2 17H6.8a2.2 2.2 0 0 1-2.1-2.8Z';
const mark = (cap, board) => `<path d="${CAP}" fill="${cap}"/><rect x="2.5" y="21" width="23" height="4.4" rx="2.2" fill="${board}"/>`;
const small = (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1.5 1.7 25 25">${mark(color, color)}</svg>`;

const ICONS = {
  // app icon: the red Esc cap over a dark board, in the colour of the room the app opens in
  'icon.png': [1024, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="room" x2="0" y2="1"><stop stop-color="#fbe3a6"/><stop offset="1" stop-color="#ecc56c"/></linearGradient>
      <linearGradient id="cap" x2="0" y2="1"><stop stop-color="#ee6238"/><stop offset="1" stop-color="#cf4320"/></linearGradient>
      <linearGradient id="dish" x2="0" y2="1"><stop stop-color="#ff8157"/><stop offset="1" stop-color="#f36c42"/></linearGradient>
      <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
    </defs>
    <rect x="4" y="4" width="92" height="92" rx="25" fill="url(#room)"/>
    <g transform="translate(19.2 18.6) scale(2.2)">
      <ellipse cx="14.8" cy="26.3" rx="11.6" ry="1.5" fill="#8a5a10" opacity=".5" filter="url(#soft)"/>
      ${mark('url(#cap)', '#2a1d08')}
      <path d="M8.3 9.7 9.5 5.9A2.1 2.1 0 0 1 11.5 4.5h5a2.1 2.1 0 0 1 2 1.4l1.2 3.8a1.9 1.9 0 0 1-1.8 2.5H10.1a1.9 1.9 0 0 1-1.8-2.5Z" fill="url(#dish)"/>
    </g></svg>`],
  'tray.png': [64, small('#ff6a3d')],
  'trayTemplate.png': [36, small('#000')],
};

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // Paint each SVG onto a canvas of the exact size inside the page: independent of screen size and DPI.
  const w = new BrowserWindow({ width: 200, height: 200, show: false, webPreferences: { offscreen: true } });
  await w.loadURL('data:text/html,<html><body></body></html>');
  for (const [name, [size, svg]] of Object.entries(ICONS)) {
    const url = await w.webContents.executeJavaScript(`new Promise((done) => {
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = ${size};
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, ${size}, ${size}); done(c.toDataURL('image/png')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(${JSON.stringify(svg.replace('<svg ', `<svg width="${size}" height="${size}" `))});
    })`);
    fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', name, size);
  }
  w.destroy();
  app.exit(0);
});
