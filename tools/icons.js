// electron tools/icons.js  - draws the app and tray icons from the logo, into build/.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'build');
const ACCENT = '#ff6b1a', INK = '#1c1814', CREAM = '#f1eadb';

const cap = (fill, line, cross) => `
  <rect x="3" y="8" width="34" height="29" rx="9" fill="${line}"/>
  <rect x="3" y="3" width="34" height="30" rx="9" fill="${fill}" stroke="${line}" stroke-width="2.5"/>
  <rect x="8.5" y="7" width="23" height="20" rx="6" fill="none" stroke="${line}" stroke-opacity=".25" stroke-width="1.5"/>
  <rect x="17.5" y="9.5" width="5" height="15" rx="1.6" fill="${cross}"/>
  <rect x="12.5" y="14.5" width="15" height="5" rx="1.6" fill="${cross}"/>`;

const ICONS = {
  // app icon: the keycap on a cream tile with a hard shadow, like the app's plates
  'icon.png': [1024, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect x="9" y="11" width="84" height="84" rx="22" fill="${INK}"/>
    <rect x="6" y="6" width="84" height="84" rx="22" fill="${CREAM}" stroke="${INK}" stroke-width="3.5"/>
    <g transform="translate(17 16) scale(1.55)">${cap(ACCENT, INK, INK)}</g></svg>`],
  'tray.png': [64, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${cap(ACCENT, INK, INK)}</svg>`],
  'trayTemplate.png': [36, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
    <rect x="3" y="3" width="34" height="34" rx="9" fill="#000"/>
    <rect x="17.5" y="9.5" width="5" height="17" rx="1.6" fill="#fff"/><rect x="11.5" y="15.5" width="17" height="5" rx="1.6" fill="#fff"/></svg>`],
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
