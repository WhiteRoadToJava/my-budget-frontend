import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // The app on the phone without internet (PWA, phase 1): the service worker keeps the
    // app's files, so it opens offline. It never answers /api: the data comes later (phase 2).
    VitePWA({
      // a new version waits until the user presses "Update" (UpdatePrompt)
      registerType: 'prompt',
      // public/site.webmanifest is the manifest already linked in index.html
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // the big images of the landing pages are not needed offline
        globIgnores: ['og-image.png', 'help/**', 'sv/**', 'en/**', 'landing.html', 'privacy/**', 'delete-account/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // every app page opens index.html offline; not the API, the public pages or "/"
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/help\//, /^\/sv\//, /^\/en\//, /^\/privacy\//, /^\/delete-account\//, /^\/$/, /\.[a-z0-9]+$/i],
        cleanupOutdatedCaches: true,
        // notifications on the phone (phase 4): public/push-sw.js
        importScripts: ['/push-sw.js'],
      },
    }),
  ],
  server: {
    host: true,
    allowedHosts: ['.trycloudflare.com', 'mybudget.win', 'www.mybudget.win'],
  },
})
