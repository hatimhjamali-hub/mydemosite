import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/cars/',
  plugins: [react()],
  server: { proxy: { '/cars/api': 'http://127.0.0.1:8100', '/cars/uploads': 'http://127.0.0.1:8100' } },
  build: { chunkSizeWarningLimit: 900 },
})
