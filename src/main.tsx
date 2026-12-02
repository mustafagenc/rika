/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
/// <reference types="vite/client" />
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SpeedInsights } from '@vercel/speed-insights/react'
import './index.css'
import App from './App.tsx'
import { initGoogleAnalytics } from './lib/analytics.ts'

initGoogleAnalytics()

// Google Fonts'u engellemeden yükle (CSP gereği satır içi onload yerine burada etkinleştirilir)
document.querySelectorAll<HTMLLinkElement>('link[data-async-style]').forEach((link) => {
  const activate = () => {
    link.media = 'all'
  }
  if (link.sheet) activate()
  else link.addEventListener('load', activate, { once: true })
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service Worker kaydı başarısız:', err)
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <SpeedInsights />
  </StrictMode>,
)
