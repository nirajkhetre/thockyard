// npm run shots: types a demo sentence through the real pipeline (muted), checks the engine made
// sound, and saves a picture of every page, the island, every colour and the README banner to shots/.
// npm run shots -- --film records the README demo instead.
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { COLORWAYS } from '../src/shared/colorways.js';

const CODES = { q: 16, w: 17, e: 18, r: 19, t: 20, y: 21, u: 22, i: 23, o: 24, p: 25, a: 30, s: 31, d: 32, f: 33, g: 34, h: 35, j: 36, k: 37, l: 38, z: 44, x: 45, c: 46, v: 47, b: 48, n: 49, m: 50, ' ': 57, '.': 52, ',': 51, '\n': 28 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function run({ getWin, getOverlay, onKey, applySettings, toast, ROOT }) {
  const out = path.join(ROOT, 'shots');
  fs.mkdirSync(out, { recursive: true });
  const win = getWin();
  const overlay = getOverlay();
  const loaded = (w) => (w.webContents.isLoading() ? new Promise((r) => w.webContents.once('did-finish-load', r)) : Promise.resolve());
  await loaded(win);
  await loaded(overlay);
  win.setContentSize(1280, 840);
  win.center();
  win.show();
  applySettings({ volume: 0.7, island: true, colorway: 'butter', weather: { kind: 'rain' } });
  await wait(1200);
  // Silence the speakers without touching the settings the pictures show.
  await overlay.webContents.executeJavaScript(`(() => { const e = window.__engine; const set = e.setLevels.bind(e);
    e.setLevels = (v, s) => set(0, s); e.setLevels(0, 1); e.ambBus.gain.value = 0; })()`);

  // Measure what the engine actually produces, before the (muted) master volume.
  await overlay.webContents.executeJavaScript(`(() => {
    const e = window.__engine; const a = e.ctx.createAnalyser(); a.fftSize = 2048; e.keys.connect(a);
    const buf = new Float32Array(a.fftSize); window.__peak = 0; window.__voices = 0;
    const v = e.voice.bind(e); e.voice = (...args) => { window.__voices++; return v(...args); };
    setInterval(() => { a.getFloatTimeDomainData(buf); for (const x of buf) window.__peak = Math.max(window.__peak, Math.abs(x)); }, 20);
    return e.ctx.state;
  })()`);

  const typeText = async (text, gap = 95) => {
    for (const ch of text) {
      const c = CODES[ch];
      if (c == null) continue;
      onKey(c, true);
      await wait(25);
      onKey(c, false);
      await wait(gap * (0.7 + Math.random() * 0.6));
    }
  };

  const shot = async (w, name) => {
    const img = await w.webContents.capturePage();
    fs.writeFileSync(path.join(out, `${name}.png`), img.toPNG());
  };

  const go = (page) => win.webContents.executeJavaScript(`window.__go(${JSON.stringify(page)})`);
  const js = (code) => win.webContents.executeJavaScript(code);

  // --film: the app in use, recorded as it happens, for the README
  if (process.argv.includes('--film')) {
    await js('document.querySelector(".win").style.visibility = "hidden"');
    await wait(4500);
    const { spawn } = await import('node:child_process');
    let last = null, ff = null, clock = null, frames = 0;
    win.webContents.beginFrameSubscription(false, (img) => { last = img; });
    win.webContents.invalidate();
    while (!last) await wait(20);
    const { width, height } = last.getSize();
    ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${width}x${height}`, '-r', '30', '-i', '-', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '10', '-pix_fmt', 'yuv444p', path.join(out, 'film.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = performance.now();
    clock = setInterval(() => { while (frames < (performance.now() - t0) * 0.03) { ff.stdin.write(last.toBitmap()); frames++; } }, 8);
    const click = (sel, n) => js(`document.querySelectorAll('.view.on ${sel}')[${n}].click()`);
    await wait(300);
    await typeText('the quick brown fox', 70);
    applySettings({ colorway: 'silver' }); await wait(1350);
    await go('switches'); await wait(1900);
    applySettings({ colorway: 'navy' }); await go('forge'); await wait(1500);
    await js('document.querySelectorAll(".parts button")[6].click()'); await wait(350); await click('.dock button', 3); await wait(1100);
    applySettings({ colorway: 'lilac' }); await go('tone'); await wait(1300); await click('.dock button', 4); await wait(1200);
    await go('weather'); await wait(700); await typeText('jumps over it', 70); await wait(700);
    applySettings({ colorway: 'butter' }); await go('board'); await wait(1700);
    clearInterval(clock);
    win.webContents.endFrameSubscription();
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(`[shots] film ${frames} frames, ${width}x${height}, ${(frames / 30).toFixed(1)} s`);
    app.exit(0);
    return;
  }

  // the island while typing, then a toast
  const typing = typeText('the quick brown fox jumps over the lazy dog and keeps on running', 70);
  await wait(3200);
  await shot(overlay, 'island-live');
  await typing;
  const report = await overlay.webContents.executeJavaScript('({ state: window.__engine.ctx.state, peak: window.__peak, voices: window.__voices, switch: window.__engine.cur && window.__engine.cur.name })');
  console.log('[shots] engine', JSON.stringify(report));
  fs.writeFileSync(path.join(out, 'engine.json'), JSON.stringify(report, null, 2));
  await wait(1800);
  toast('Deep Cocoa', 'Switched from your favourites', 'switch');
  await wait(800);
  await shot(overlay, 'island-toast');

  // Every page in a colour of its own, then the board in all of them.
  const pages = { board: 'butter', switches: 'ewhite', forge: 'navy', tone: 'lilac', weather: 'butter', more: 'moss', stats: 'blush', score: 'silver', rules: 'moss', settings: 'graphite' };
  for (const [p, colour] of Object.entries(pages)) {
    applySettings({ colorway: colour });
    await go(p);
    await wait(250);
    if (p === 'board' || p === 'forge') await typeText('thock', 90);
    await wait(1900);
    await shot(win, p);
  }
  await go('board');
  for (const { id } of COLORWAYS) {
    applySettings({ colorway: id });
    await wait(1700);
    await shot(win, `colour-${id}`);
  }

  // The README banner and the social preview: the same stage, with the words beside it.
  applySettings({ colorway: 'butter' });
  win.setMinimumSize(1, 1);
  await js(`document.querySelectorAll('header, main').forEach((e) => { e.style.display = 'none'; });
    document.body.insertAdjacentHTML('beforeend', '<div id="poster" style="position:fixed;left:64px;top:0;bottom:0;width:560px;display:grid;align-content:center;z-index:9"><div class="brand" style="font-size:24px;gap:14px">' + document.querySelector('.logo').outerHTML.replace(/(width|height)="26"/g, '$1="38"') + 'thockyard</div><h1 style="display:block;font-size:58px;margin-top:30px">Mechanical keyboard sounds for any keyboard</h1><p style="font-size:19px;color:var(--soft);margin-top:22px">Free and open source. Windows, Linux and macOS.</p></div>')`);
  for (const [name, w, h, zoom] of [['banner', 1280, 512, 0.92], ['social-preview', 1280, 640, 0.76]]) {
    win.setContentSize(w, h);
    await wait(400);
    await js(`window.__stage.go('board', { move: [0.42, 0.02], zoom: ${zoom} })`);
    await wait(2400);
    await shot(win, name);
  }
  console.log('[shots] saved to', out);
  app.exit(0);
}
