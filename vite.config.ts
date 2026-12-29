import { execFileSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'check-published-cases',
      apply: 'build',
      buildStart() {
        execFileSync(process.execPath, ['scripts/cases.mjs', 'check'], { stdio: 'inherit' });
      },
    },
  ],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
});
