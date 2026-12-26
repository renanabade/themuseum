import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // works in any subfolder
  server: { port: 8124, strictPort: true },
  build: { chunkSizeWarningLimit: 700 },
});
