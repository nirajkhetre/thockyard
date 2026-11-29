import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  // The dev server's hot reload needs an inline script, so the strict policy applies to builds only.
  plugins: [react(), { name: 'csp-dev', apply: 'serve', transformIndexHtml: (html) => html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '') }],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome140',
    rollupOptions: { input: { index: resolve(import.meta.dirname, 'index.html'), overlay: resolve(import.meta.dirname, 'overlay.html') } },
  },
  server: { port: 5199, strictPort: true },
});
