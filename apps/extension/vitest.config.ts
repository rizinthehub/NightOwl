import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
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