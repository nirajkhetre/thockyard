// npm run shots: types a demo sentence through the real pipeline (muted), checks the engine made
// sound, and saves a picture of every page, the island, and a few colorways to shots/.
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';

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
  applySettings({ volume: 0.7, colorway: 'graphite', weather: { kind: 'rain' } });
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

  // --gif: frames of the Board while a sentence is typed, switching switch halfway, for the README
  if (process.argv.includes('--gif')) {
    const dir = path.join(out, 'gif');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir);
    await win.webContents.executeJavaScript(`window.__go('board')`);
    await wait(1000);
    // Raw frames stay in memory while recording; encoding PNGs here would stall the typing.
    const frames = [];
    let size = null, recording = true;
    const t0 = Date.now();
    const rec = (async () => {
      while (recording) {
        const t = Date.now();
        const img = (await win.webContents.capturePage()).resize({ width: 960, quality: 'good' });
        size ||= img.getSize();
        frames.push(img.toBitmap());
        await wait(Math.max(0, 66 - (Date.now() - t)));
      }
    })();
    await wait(600);
    await typeText('the quick brown fox', 95);
    applySettings({ switchId: 'deep-cocoa' });
    await wait(500);
    await typeText(' jumps over the lazy dog', 95);
    await wait(1200);
    recording = false;
    await rec;
    const secs = (Date.now() - t0) / 1000;
    fs.writeFileSync(path.join(dir, 'frames.bgra'), Buffer.concat(frames));
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ ...size, fps: frames.length / secs }));
    console.log(`[shots] gif ${frames.length} frames ${size.width}x${size.height} in ${secs.toFixed(1)} s = ${(frames.length / secs).toFixed(1)} fps`);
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

  const pages = ['board', 'switches', 'forge', 'weather', 'score', 'rules', 'stats', 'settings'];
  for (const p of pages) {
    await win.webContents.executeJavaScript(`window.__go(${JSON.stringify(p)})`);
    await wait(250);
    if (p === 'board' || p === 'forge') {
      const t = typeText('thock', 90);
      await wait(200);
      await t;
    }
    await wait(900);
    await shot(win, p);
  }
  await win.webContents.executeJavaScript(`document.querySelector('.main').scrollTo({ top: 99999 })`);
  await wait(500);
  await shot(win, 'settings-bottom');

  for (const [cw, page] of [['silver', 'board'], ['ewhite', 'switches'], ['navy', 'forge'], ['lilac', 'weather'], ['moss', 'stats']]) {
    applySettings({ colorway: cw });
    await win.webContents.executeJavaScript(`window.__go(${JSON.stringify(page)})`);
    await wait(1100);
    await shot(win, `cw-${cw}-${page}`);
  }
  console.log('[shots] saved to', out);
  app.exit(0);
}
