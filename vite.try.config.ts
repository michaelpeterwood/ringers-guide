import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Builds try.html: the chamber and live ringing as one self-contained preview.
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { outDir: '/tmp/try', emptyOutDir: true, rollupOptions: { input: 'try.html' } },
});
