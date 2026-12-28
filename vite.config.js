import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Satu file HTML: dist/index.html bisa dibuka langsung dengan klik dua kali.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000 },
})
