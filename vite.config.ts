import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Every view has its own path (/all, /edit…), so a static host must answer an unknown path with the app.
 * GitHub Pages serves 404.html for any path it has no file for; a copy of index.html makes that the app.
 */
function spaFallback(): Plugin {
  let out = 'dist'
  return {
    name: 'spa-fallback',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      copyFileSync(resolve(out, 'index.html'), resolve(out, '404.html'))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Paths need an absolute base. CI sets BASE_PATH=/prompt-studio/ for GitHub Pages; a domain root uses the default.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), spaFallback()],
})
