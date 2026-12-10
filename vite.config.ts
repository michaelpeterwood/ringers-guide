import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Served from https://michaelpeterwood.github.io/ringers-guide/
export default defineConfig({
  base: '/ringers-guide/',
  plugins: [preact()],
});
