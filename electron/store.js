// Settings and stats on disk, as plain JSON in the app's data folder.
import fs from 'node:fs';
import path from 'node:path';

import { DEFAULTS } from '../src/shared/defaults.js';

export { DEFAULTS };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function merge(base, over) {
  if (!isObj(over)) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) {
    if (isObj(v) && isObj(out[k]) && k !== 'apps') out[k] = merge(out[k], v);
    else out[k] = structuredClone(v);
  }
  return out;
}

export class JsonFile {
  constructor(dir, name, fallback) {
    this.file = path.join(dir, name);
    this.fallback = fallback;
    this.timer = null;
  }

  read() {
    try { return JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { return this.fallback; }
  }

  write(value) {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file + '.tmp', JSON.stringify(value, null, 1));
      fs.renameSync(this.file + '.tmp', this.file);
    } catch (e) {
      console.error('[store] could not save', this.file, e.message);
    }
  }

  later(value, ms = 400) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.write(typeof value === 'function' ? value() : value), ms);
  }
}
