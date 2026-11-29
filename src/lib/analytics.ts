/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
/// <reference types="vite/client" />

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const TAG_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim()

let initialized = false

/**
 * Üretim ortamında VITE_GA_MEASUREMENT_ID tanımlıysa:
 * - "GTM-..." ile başlıyorsa Google Tag / Tag Manager (gtm.js)
 * - "G-..." veya "GT-..." ile başlıyorsa Google Analytics (gtag/js)
 * betiğini otomatik seçerek yükler.
 */
export function initGoogleAnalytics(): void {
  if (initialized || typeof window === 'undefined') return
  if (!import.meta.env.PROD || !TAG_ID) return

  initialized = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args)
  }

  const isGtm = TAG_ID.toUpperCase().startsWith('GTM-')

  if (isGtm) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' })
    window.gtag('js', new Date())

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(TAG_ID)}`
    document.head.appendChild(script)
  } else {
    window.gtag('js', new Date())
    window.gtag('config', TAG_ID, {
      anonymize_ip: true,
    })

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(TAG_ID)}`
    document.head.appendChild(script)
  }
}

/**
 * Özel etkileşim olaylarını (PNG/SVG/PDF indirme, örnek seçimi vb.) güvenli şekilde dataLayer / GA4'e iletir.
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params)
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...params })
    }
  } catch {
    // Reklam engelleyici vb. durumlarda uygulamayı etkileme
  }
}
