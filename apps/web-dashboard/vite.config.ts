import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  resolve: {
    alias: {
      'nightowl-shared-types': resolve(__dirname, '../../packages/shared-types/src/index.ts'),
      'nightowl-shared-tokens': resolve(__dirname, '../../packages/shared-tokens/src/index.ts'),
      'nightowl-shared-classifier': resolve(__dirname, '../../packages/shared-classifier/src/index.ts'),
      'nightowl-shared-db': resolve(__dirname, '../../packages/shared-db/src/index.ts'),
    },
  },
});