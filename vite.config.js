import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/zhoudao/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,webp,webmanifest}'] },
      manifest: {
        name: '周到｜小助手',
        short_name: '周到',
        description: '專案續接、圖庫、作品集與每日事項整理助手',
        theme_color: '#f5efe5',
        background_color: '#f5efe5',
        display: 'standalone',
        start_url: '/zhoudao/',
        scope: '/zhoudao/',
        icons: [
          { src: '/zhoudao/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      }
    })
  ]
})