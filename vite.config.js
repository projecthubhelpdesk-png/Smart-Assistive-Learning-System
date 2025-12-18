import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import fs from 'fs'

export default defineConfig({
  plugins: [
    react(),
    // Custom plugin to handle /admin/* routes
    {
      name: 'admin-spa-fallback',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // Redirect /admin and /admin/* to admin.html
          if (req.url.startsWith('/admin')) {
            req.url = '/admin.html'
          }
          next()
        })
      }
    }
  ],
  server: {
    port: 3000,
    host: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html')
      }
    }
  }
})