// electron tools/media.js  - renders the README banner and the social preview from real screenshots.
// Run `npm run shots` first: it reads shots/board.png and shots/switches.png.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs', 'media');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const font = (pkg, file) => url(`node_modules/@fontsource-variable/${pkg}/files/${file}`);

const KEYCAP = `<svg viewBox="0 0 40 40" width="100%" height="100%"><rect x="3" y="8" width="34" height="29" rx="9" fill="#0b0b0c"/>
  <rect x="3" y="3" width="34" height="30" rx="9" fill="#ffb23e" stroke="#0b0b0c" stroke-width="2.5"/>
  <rect x="17.5" y="9.5" width="5" height="15" rx="1.6" fill="#0b0b0c"/><rect x="12.5" y="14.5" width="15" height="5" rx="1.6" fill="#0b0b0c"/></svg>`;

const css = `
@font-face { font-family: Archivo; src: url(${font('archivo', 'archivo-latin-wdth-normal.woff2')}) format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; }
@font-face { font-family: Doto; src: url(${font('doto', 'doto-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: var(--w); height: var(--h); overflow: hidden; font-family: Archivo; color: #ebe8e1;
  background: radial-gradient(900px 420px at 70% -10%, rgba(255,255,255,.09), transparent 70%), radial-gradient(600px 400px at 85% 90%, rgba(255,178,62,.13), transparent 70%), #0c0d0f; }
body::before { content: ''; position: fixed; inset: 0; opacity: .9;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23f)'/%3E%3C/svg%3E"); }
.brand { display: flex; align-items: center; gap: 16px; }
.brand i { width: 58px; height: 58px; display: block; }
.brand b { font-size: 50px; font-weight: 800; font-stretch: 125%; letter-spacing: -.02em; }
h1 { font-size: 34px; font-weight: 700; line-height: 1.12; letter-spacing: -.01em; margin-top: 26px; }
h1 em { font-style: normal; font-family: Doto; font-weight: 800; color: #ffb23e; text-shadow: 0 0 14px rgba(255,178,62,.5); }
p { margin-top: 16px; font-size: 16px; color: #9a978f; line-height: 1.5; }
.chips { display: flex; gap: 10px; margin-top: 26px; flex-wrap: wrap; }
.chip { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 99px; font-size: 11px; font-weight: 700; font-stretch: 125%; letter-spacing: .16em; text-transform: uppercase;
  background: #060708; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); color: #d6d3cb; }
.chip::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #ffb23e; box-shadow: 0 0 8px #ffb23e; }
.shot { position: absolute; border-radius: 14px; box-shadow: 0 40px 80px -20px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.08), 0 0 60px rgba(255,178,62,.12); }
`;

const PAGES = {
  // README banner, 1280x512 CSS
  'banner.png': [1280, 512, `
    <div style="position:absolute;left:64px;top:76px;width:540px">
      <div class="brand"><i>${KEYCAP}</i><b>thockyard</b></div>
      <h1 style="font-size:36px;white-space:nowrap">Mechanical keyboard sounds<br>for <em>any</em> keyboard</h1>
      <p>31 synthesized switches, a forge to build your own, Mechvibes packs.<br>Free and open source for Windows, Linux and macOS.</p>
      <div class="chips"><span class="chip">Free &amp; open source</span><span class="chip">No recordings</span></div>
    </div>
    <img class="shot" src="${url('shots/board.png')}" style="width:700px;left:620px;top:52px;transform:perspective(1800px) rotateY(-16deg) rotateX(5deg)">`],
  // social preview (GitHub, X, Discord, Slack), 1024x512 CSS -> 1280x640
  'social-preview.jpg': [1024, 512, `
    <div style="position:absolute;left:56px;top:58px;width:470px">
      <div class="brand"><i>${KEYCAP}</i><b>thockyard</b></div>
      <h1 style="font-size:31px">Mechanical keyboard sounds for <em>any</em> keyboard</h1>
      <p>Free, open source. Windows, Linux, macOS.</p>
      <div class="chips"><span class="chip">31 switches</span><span class="chip">Build your own</span></div>
    </div>
    <img class="shot" src="${url('shots/board.png')}" style="width:620px;left:500px;top:70px;transform:perspective(1600px) rotateY(-18deg) rotateX(5deg)">`],
};

const SIZE = { 'banner.png': [1600, 640], 'social-preview.jpg': [1280, 640] };

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // one window for everything: a second window fails to load on this setup
  const win = new BrowserWindow({ width: 1280, height: 512, useContentSize: true, show: false, frame: false, enableLargerThanScreen: true, webPreferences: { webSecurity: false } });
  for (const [name, [w, h, body]] of Object.entries(PAGES)) {
    const file = path.join(app.getPath('temp'), `thockyard-media-${name.split('.')[0]}.html`);
    fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><style>:root{--w:${w}px;--h:${h}px}${css}</style></head><body>${body}</body></html>`);
    win.setContentSize(w, h);
    await win.loadFile(file);
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode())))');
    await new Promise((r) => setTimeout(r, 300));
    const img = (await win.webContents.capturePage()).resize({ width: SIZE[name][0], height: SIZE[name][1], quality: 'best' });
    fs.writeFileSync(path.join(OUT, name), name.endsWith('.jpg') ? img.toJPEG(88) : img.toPNG());
    console.log('wrote', name, img.getSize());
    fs.rmSync(file);
  }
  win.destroy();
  app.exit(0);
});
