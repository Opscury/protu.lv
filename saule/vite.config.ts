import { defineConfig } from 'vite'

export default defineConfig({
  worker: { format: 'es' },
  build: {
    chunkSizeWarningLimit: 1400,
    rollupOptions: { input: { index: 'index.html', skrien: 'skrien.html', druka: 'druka.html' } },
  },
})
