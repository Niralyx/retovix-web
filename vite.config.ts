import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { performanceBuild } from './vite.performance.ts';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // The API allows only this address, and the public site links to it.
  server: { port: 5173, strictPort: true },
  build: performanceBuild,
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    testTimeout: 30_000,
    env: { VITE_API_URL: 'http://localhost/api', VITE_API_MOCK: 'false' },
  },
});
