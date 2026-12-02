/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Statik SEO sayfaları için Google Tag Manager / GA4 başlatıcısı. CSP gereği satır içi değil,
 * ayrı dosya olarak yüklenir; etiket kimliği <script data-tag-id> niteliğinden okunur.
 * gtm.js / gtag.js'den önce (async olmadan) yüklenmelidir.
 */
(function () {
  var self = document.currentScript
  var tagId = (self && self.getAttribute('data-tag-id')) || ''
  if (!/^(G|GT|GTM)-[A-Z0-9]+$/i.test(tagId)) return

  window.dataLayer = window.dataLayer || []
  function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag = gtag

  if (tagId.toUpperCase().indexOf('GTM-') === 0) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' })
  } else {
    gtag('js', new Date())
    gtag('config', tagId, { anonymize_ip: true })
  }
})()
