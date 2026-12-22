import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], build: { outDir: process.env.OUT || 'dist-base', emptyOutDir: true, assetsInlineLimit: 1e9, cssCodeSplit: false, rollupOptions: { input: 'proto.html', output: { inlineDynamicImports: true, entryFileNames: 'a.js', assetFileNames: 'a[extname]' } } } })
