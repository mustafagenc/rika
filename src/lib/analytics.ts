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
const VALID_GA_TAG_RE = /^(G|GT|GTM)-[A-Z0-9]+$/i

let initialized = false
const debounceTimers = new Map<string, number>()

export type AnalyticsParams = Record<string, string | number | boolean>

/**
 * Üretim ortamında VITE_GA_MEASUREMENT_ID tanımlıysa:
 * - "GTM-..." ile başlıyorsa Google Tag / Tag Manager (gtm.js)
 * - "G-..." veya "GT-..." ile başlıyorsa Google Analytics (gtag/js)
 * betiğini düşük ağ önceliğiyle (`fetchPriority = 'low'`) otomatik seçerek yükler.
 */
export function initGoogleAnalytics(): void {
  if (initialized || typeof window === 'undefined') return
  if (!import.meta.env.PROD || !TAG_ID || !VALID_GA_TAG_RE.test(TAG_ID)) return

  initialized = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args)
  }

  const isGtm = TAG_ID.toUpperCase().startsWith('GTM-')
  const script = document.createElement('script')
  script.async = true
  if ('fetchPriority' in script) {
    script.fetchPriority = 'low'
  }

  if (isGtm) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' })
    window.gtag('js', new Date())
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(TAG_ID)}`
    document.head.appendChild(script)
  } else {
    window.gtag('js', new Date())
    window.gtag('config', TAG_ID, {
      anonymize_ip: true,
    })
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(TAG_ID)}`
    document.head.appendChild(script)
  }
}

/**
 * Özel etkileşim olaylarını (PNG/SVG/PDF indirme, örnek seçimi, panel kullanımı vb.) güvenli şekilde dataLayer / GA4'e iletir.
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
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

/**
 * Kaydırıcı (slider), metin yazma ve arama gibi sık tetiklenen etkileşimleri bekletip (debounce)
 * yalnızca kullanıcı durduğunda tek bir GA4 olayı olarak gönderir.
 */
export function trackDebouncedEvent(
  key: string,
  eventName: string,
  params?: AnalyticsParams,
  delayMs = 900
): void {
  if (typeof window === 'undefined') return
  const prev = debounceTimers.get(key)
  if (prev !== undefined) {
    window.clearTimeout(prev)
  }
  const timer = window.setTimeout(() => {
    debounceTimers.delete(key)
    trackEvent(eventName, params)
  }, delayMs)
  debounceTimers.set(key, timer)
}

/**
 * Gizlilik odaklı veri azaltma (data minimization): kullanıcının yazdığı özel metni göndermeden
 * yalnızca kaba kelime sayısı aralığını döndürür.
 */
export function getWordCountBucket(text: string): '0' | '1-3' | '4-10' | '11+' {
  const trimmed = text.trim()
  if (!trimmed) return '0'
  const count = trimmed.split(/\s+/).length
  if (count <= 3) return '1-3'
  if (count <= 10) return '4-10'
  return '11+'
}
