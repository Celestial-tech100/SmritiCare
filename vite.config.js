import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Blocks access to source map (.map) files in Vite preview before SPA fallback runs,
 * and prevents CDNs/proxies from caching .map responses.
 */
function blockSourceMapsPlugin() {
  return {
    name: 'block-source-maps',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawPath = (req.url || '').split(/[?#]/)[0]
        let decodedPath = rawPath
        try {
          decodedPath = decodeURIComponent(rawPath)
        } catch {
          // Malformed URI encoding falls back to raw path check
        }
        const normalized = decodedPath.replace(/\/+$/, '').toLowerCase()
        if (normalized.endsWith('.map')) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
          res.end('Not Found')
          return
        }
        next()
      })
    },
  }
}

const API_TARGET = `http://127.0.0.1:${process.env.OTP_SERVER_PORT || 5050}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), blockSourceMapsPlugin()],
  server: {
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  preview: {
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  css: {
    devSourcemap: true,
  },
  build: {
    sourcemap: false,
  },
})
