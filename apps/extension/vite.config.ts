import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import webExtension from 'vite-plugin-web-extension';
import manifest from './manifest.config';
import path from 'path';

const sharedDir = (pkg: string) => path.resolve(__dirname, '../../packages', pkg, 'src');

export default defineConfig({
  plugins: [
    react(),
    webExtension({
      manifest: () => manifest,
      additionalInputs: [
        'src/extension-dashboard/index.html',
      ],
      browser: process.env.TARGET === 'firefox' ? 'firefox' : 'chrome',
    }),
  ],
  resolve: {
    alias: {
      'nightowl-shared-types': sharedDir('shared-types'),
      'nightowl-shared-db': sharedDir('shared-db'),
      'nightowl-shared-classifier': sharedDir('shared-classifier'),
      'nightowl-shared-tokens': sharedDir('shared-tokens'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
});
