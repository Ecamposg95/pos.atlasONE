import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const core = process.env.CORE_URL ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: { port: 5178, proxy: { '/api': { target: core, changeOrigin: true }, '/static': { target: core, changeOrigin: true } } },
})
