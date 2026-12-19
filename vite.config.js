import { spawn } from 'node:child_process'
import http from 'node:http'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const OTP_PORT = Number(process.env.OTP_SERVER_PORT || 5050)
const API_TARGET = `http://127.0.0.1:${OTP_PORT}`

/**
 * Automatically starts the local File DB + Gmail OTP server during `vite dev`
 * if port 5050 is not already listening, so a single `npm run dev` suffices locally.
 */
function autoStartBackendPlugin() {
  return {
    name: 'auto-start-smriticare-backend',
    configureServer(server) {
      let child = null
      const probe = http.get(`${API_TARGET}/api/health`, (res) => {
        res.resume()
      })
      probe.setTimeout(600, () => probe.destroy())
      probe.on('error', () => {
        child = spawn(process.execPath, ['server/otp-server.mjs'], {
          stdio: 'inherit',
          env: process.env,
        })
      })
      const stopChild = () => {
        if (child && !child.killed) {
          child.kill()
          child = null
        }
      }
      server.httpServer?.once('close', stopChild)
      process.once('exit', stopChild)
    },
  }
}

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), blockSourceMapsPlugin(), autoStartBackendPlugin()],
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
