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
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'logo192.png'],
      workbox: {
        // ✅ NOVO: o Service Worker gerado pelo VitePWA passa a carregar o
        // public/push-handler.js, que é quem MOSTRA a notificação de água.
        // Antes o app registrava um segundo SW ('/service-worker.js') no mesmo
        // escopo e os dois ficavam se substituindo — por isso o push falhava.
        importScripts: ['push-handler.js'],
      },
      manifest: {
        name: 'Treino Fit - Consultoria IA',
        short_name: 'Treino Fit',
        description: 'Sua dieta e treino personalizados com IA',
        theme_color: '#10b981',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'logo192.png', sizes: '192x192', type: 'image/png' },
          { src: 'logo512.png', sizes: '512x512', type: 'image/png' },
          { src: 'logo512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      }
    })
  ],
})
