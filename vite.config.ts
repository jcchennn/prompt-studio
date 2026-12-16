import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths work both under /prompt-studio/ (GitHub Pages) and at a domain root (Cloudflare Pages).
  base: './',
  plugins: [react()],
})
