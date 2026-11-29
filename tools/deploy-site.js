// npm run site:deploy  - builds the website and publishes it to the gh-pages branch (GitHub Pages).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

execFileSync('npm', ['run', 'site:build'], { cwd: root, stdio: 'inherit', shell: true });
const remote = git(['remote', 'get-url', 'origin'], root);
const rev = git(['rev-parse', '--short', 'HEAD'], root);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'thockyard-pages-'));
fs.cpSync(path.join(root, 'site-dist'), tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
git(['init', '-q', '-b', 'gh-pages'], tmp);
git(['add', '-A'], tmp);
git(['commit', '-q', '-m', `Site build from ${rev}`], tmp);
git(['push', '-q', '-f', remote, 'gh-pages'], tmp);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Published the site from ${rev}. GitHub Pages updates in about a minute.`);
