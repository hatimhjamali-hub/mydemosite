import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/coffee/',
  plugins: [react()],
  server: { port: 5300 },
})
