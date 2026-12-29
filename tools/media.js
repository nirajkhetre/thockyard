// node tools/media.js  - turns the pictures and the film in shots/ into the ones the README and the website use (needs ffmpeg).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { COLORWAYS } from '../src/shared/colorways.js';

const ROOT = path.join(import.meta.dirname, '..');
const shot = (n) => path.join(ROOT, 'shots', n), out = (n) => path.join(ROOT, 'docs', 'media', n);
const ff = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

const PAGES = { board: 'board', switches: 'switches', forge: 'forge', tone: 'tone', weather: 'weather', rules: 'rules', stats: 'fingerprint' };
for (const [from, to] of Object.entries(PAGES)) ff('-i', shot(`${from}.png`), '-vf', 'scale=1200:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '86', out(`${to}.webp`));
ff('-i', shot('banner.png'), '-vf', 'scale=1600:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '90', out('banner.webp'));
ff('-i', shot('social-preview.png'), '-vf', 'scale=1280:640:flags=lanczos', '-q:v', '3', out('social-preview.jpg'));

// all the colours in one picture, four across
const n = COLORWAYS.length, W = 480, H = 315;
ff(...COLORWAYS.flatMap((c) => ['-i', shot(`colour-${c.id}.png`)]), '-filter_complex',
  `${COLORWAYS.map((_, i) => `[${i}]scale=${W}:${H}:flags=lanczos[c${i}]`).join(';')};${COLORWAYS.map((_, i) => `[c${i}]`).join('')}xstack=inputs=${n}:layout=${COLORWAYS.map((_, i) => `${(i % 4) * W}_${Math.floor(i / 4) * H}`).join('|')}`,
  '-c:v', 'libwebp', '-quality', '86', out('colours.webp'));

// the film takes a few minutes, so only when it is new
const age = (f) => fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs || 0;
if (age(shot('film.mp4')) > age(out('demo.webp'))) ff('-i', shot('film.mp4'), '-vf', 'fps=20,scale=860:-2:flags=lanczos', '-c:v', 'libwebp_anim', '-quality', '62', '-compression_level', '6', '-loop', '0', out('demo.webp'));
for (const f of fs.readdirSync(out(''))) console.log(f, Math.round(fs.statSync(out(f)).size / 1024), 'kB');
