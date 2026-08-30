import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API_PORT = process.env.PORT ?? '3000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    // Everything the browser asks for under these prefixes is handled by the
    // API server. Keep this list in sync with src/server/app.ts.
    proxy: {
      '/api': `http://localhost:${API_PORT}`,
      '/__dev': `http://localhost:${API_PORT}`,
    },
  },
})
