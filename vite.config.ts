import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { PAGES } from './src/pages'

/**
 * Every view has its own path (/all, /edit…), so a static host must answer it with the app. The app is written out as
 * each view's page (all.html), which GitHub Pages serves for /all with a 200, and as 404.html, which it serves with a
 * 404 for any path it has no file for, so a mistyped link still opens the app (at the home page).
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
      const app = resolve(out, 'index.html')
      for (const page of [...PAGES, '404']) copyFileSync(app, resolve(out, `${page}.html`))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Paths need an absolute base. CI sets BASE_PATH=/prompt-studio/ for GitHub Pages; a domain root uses the default.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), spaFallback()],
})
