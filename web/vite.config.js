import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Everything (JS, CSS and the Python-generated dataset) is inlined into one
// index.html, so the build opens straight from disk and works on GitHub Pages.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
