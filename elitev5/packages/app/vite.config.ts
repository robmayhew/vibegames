import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: { port: 3000 },
  build: { outDir: 'dist' },
  resolve: {
    alias: {
      '@space/core': resolve(__dirname, '../core/src/index.ts'),
      '@space/renderer': resolve(__dirname, '../renderer/src/index.ts'),
      '@space/world': resolve(__dirname, '../world/src/index.ts'),
      '@space/player': resolve(__dirname, '../player/src/index.ts'),
      '@space/physics': resolve(__dirname, '../physics/src/index.ts'),
      '@space/economy': resolve(__dirname, '../economy/src/index.ts'),
      '@space/ui': resolve(__dirname, '../ui/src/index.ts'),
      '@space/audio': resolve(__dirname, '../audio/src/index.ts'),
    },
  },
});
