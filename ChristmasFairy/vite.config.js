import { defineConfig } from 'vite';
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  publicDir: process.env.VITE_PUBLIC_DIR || 'public',
  server: { host: '0.0.0.0' },
  build: { target: 'esnext', emptyOutDir: false },
});
