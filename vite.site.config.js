// The website (GitHub Pages): npm run site:build -> site-dist/, npm run site:preview to look at it
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const here = import.meta.dirname;

export default defineConfig({
  root: resolve(here, 'site'),
  base: '/thockyard/',
  publicDir: resolve(here, 'site/public'),
  build: { outDir: resolve(here, 'site-dist'), emptyOutDir: true, target: 'es2022' },
  server: { port: 5198, strictPort: true, fs: { allow: [here] } },
});
