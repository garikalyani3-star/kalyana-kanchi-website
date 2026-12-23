import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: {
      // Project folder inside htdocs must be kalyana-kanchi-website
      '/api': { target: 'http://localhost', rewrite: p => '/kalyana-kanchi-website' + p }
    }
  }
})
