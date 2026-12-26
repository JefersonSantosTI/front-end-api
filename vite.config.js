import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.ico', 'logo192.png', 'logo512.png', 'icone-192.png', 'icone-512.png', 'icone-maskable-512.png', 'icone-iphone-180.png', 'manifest-usuario.webmanifest', 'manifest-pro.webmanifest'],

      // ✅ DOIS APPS: o VitePWA NÃO gera mais um manifest único.
      // Os manifests ficam em public/ (manifest-usuario e manifest-pro) e o
      // index.html escolhe qual usar pelo endereço (/ ou /pro).
      manifest: false,

      workbox: {
        // O Service Worker gerado carrega o public/push-handler.js, que mostra
        // a notificação de água e trata o botão "✅ Bebi".
        importScripts: ['push-handler.js'],
        // /pro e qualquer outra rota abrem o app mesmo sem internet
        navigateFallback: 'index.html',
      },
    })
  ],
})
