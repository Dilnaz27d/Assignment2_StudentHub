import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

// Настройки сборки.
// visualizer после `npm run build` создаёт bundle-report.html — карту бандла:
// какие библиотеки и файлы сколько весят и в какой чанк попали.
export default defineConfig({
  plugins: [
    react(),
    visualizer({ filename: 'bundle-report.html', gzipSize: true, template: 'treemap', title: 'StudentHub — optimized' }),
  ],
  build: {
    manifest: true, // dist/.vite/manifest.json — список чанков, нужен для анализа бандла
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5174, open: true },
});
