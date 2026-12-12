import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { offlinePlugin } from './src/offline/vitePlugin';

// Served from https://michaelpeterwood.github.io/ringers-guide/
export default defineConfig({
  base: '/ringers-guide/',
  plugins: [preact(), offlinePlugin()],
});
