/** @file Vite configuration: React, dev server on the demo hostname, /api proxied to the local api. */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Vite's usual port; the api keeps 8787, so both can run side by side during development.
const DEVELOPMENT_SERVER_PORT = 5173;
const LOCAL_API_URL = 'http://127.0.0.1:8787';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: DEVELOPMENT_SERVER_PORT,
    strictPort: true,
    proxy: {
      '/api': LOCAL_API_URL,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
