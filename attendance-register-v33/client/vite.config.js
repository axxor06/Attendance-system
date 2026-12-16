import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Local HTTPS for the dev server (the camera used by QR attendance needs a secure context
 * on phones that open the app over the LAN).
 *
 * SECURITY: the private key must never live in this source tree. This function is only called
 * for `vite` / `vite preview` (never for `vite build`), and looks for the key pair OUTSIDE the
 * project, in this order:
 *   1. VITE_DEV_HTTPS_KEY + VITE_DEV_HTTPS_CERT   explicit file paths
 *   2. VITE_DEV_CERT_DIR                          a directory holding attendance-key.pem / attendance-cert.pem
 *   3. ~/.attendance-register/certs               the default, created by `npm run dev:certs`
 *   4. client/certs                               LEGACY local fallback. It is git-ignored,
 *                                                 docker-ignored and excluded from release ZIPs;
 *                                                 `npm run dev:certs -- --migrate` moves it out.
 * If nothing is found the dev server starts over plain HTTP and says how to enable HTTPS.
 * Set VITE_DEV_HTTPS=false to force HTTP.
 */
function resolveDevHttps() {
  if (String(process.env.VITE_DEV_HTTPS || '').toLowerCase() === 'false') return undefined

  const keyName = 'attendance-key.pem'
  const certName = 'attendance-cert.pem'
  const candidates = []
  if (process.env.VITE_DEV_HTTPS_KEY && process.env.VITE_DEV_HTTPS_CERT) {
    candidates.push({ key: process.env.VITE_DEV_HTTPS_KEY, cert: process.env.VITE_DEV_HTTPS_CERT, where: 'VITE_DEV_HTTPS_KEY/CERT' })
  }
  const dirs = [
    process.env.VITE_DEV_CERT_DIR,
    path.join(os.homedir(), '.attendance-register', 'certs'),
    path.resolve(__dirname, 'certs'),
  ].filter(Boolean)
  for (const dir of dirs) candidates.push({ key: path.join(dir, keyName), cert: path.join(dir, certName), where: dir })

  for (const candidate of candidates) {
    if (fs.existsSync(candidate.key) && fs.existsSync(candidate.cert)) {
      if (candidate.where === path.resolve(__dirname, 'certs')) {
        console.warn('[vite] Using the legacy in-project client/certs key pair. Run `npm run dev:certs -- --migrate` to move it out of the source tree.')
      }
      return { key: fs.readFileSync(candidate.key), cert: fs.readFileSync(candidate.cert) }
    }
  }
  console.warn('[vite] No development HTTPS certificate found; serving over plain HTTP. Run `npm run dev:certs` to enable local HTTPS (needed for phone camera access over the LAN).')
  return undefined
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    host: process.env.VITE_DEV_HOST || '0.0.0.0',
    port: Number(process.env.VITE_DEV_PORT || 5173),
    strictPort: true,
    // Evaluated only when serving; a production build never reads (or needs) any key material.
    https: command === 'serve' ? resolveDevHttps() : undefined,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('react-router')) {
              return 'vendor-react';
            }
            if (id.includes('recharts') || id.includes('d3-')) {
              return 'vendor-charts';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
          }
        },
      },
    },
  },
}))
