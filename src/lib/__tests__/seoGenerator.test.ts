import { describe, expect, it } from 'vitest'
import { explainOttomanConversion } from '../ottomanEngine'
import { PRESET_CATEGORIES, SAMPLE_PRESETS } from '../presets'
import {
  CATEGORY_LIST,
  PAGE_SIZE,
  renderArdManifestJson,
  renderGalleryPageHtml,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderNotFoundPageHtml,
  renderPinterestFeedXml,
  renderPresetDetailHtml,
  renderRobotsTxt,
  renderSitemapXml,
  SITE_URL,
} from '../seoGenerator'

describe('Hazır örnek koleksiyonu bütünlüğü', () => {
  it('tüm örneklerin benzersiz slug ve dolu alanlara sahip olduğunu doğrular', () => {
    expect(SAMPLE_PRESETS.length).toBeGreaterThanOrEqual(100)
    const ids = new Set<string>()

    for (const preset of SAMPLE_PRESETS) {
      expect(preset.id).toMatch(/^[a-z0-9-]+$/)
      expect(ids.has(preset.id)).toBe(false)
      ids.add(preset.id)
      expect(preset.title.trim().length).toBeGreaterThan(0)
      expect(preset.input.trim().length).toBeGreaterThan(0)
      expect(preset.reading.trim().length).toBeGreaterThan(0)
      expect(preset.note.trim().length).toBeGreaterThan(0)
      expect(preset.source && preset.source.trim().length > 0).toBe(true)
      expect(Array.isArray(preset.tags) && preset.tags.length > 0).toBe(true)
      expect(PRESET_CATEGORIES).toContain(preset.category)
      expect(['auto', 'tr-to-ota', 'direct-arabic']).toContain(preset.mode)
    }
  })
})

describe('Risale-i Nur kategorisi', () => {
  const items = SAMPLE_PRESETS.filter((p) => p.category === 'Risale-i Nur')

  it('114 sözü eser kaynağıyla ve tekrarsız içerir', () => {
    expect(items).toHaveLength(114)
    expect(new Set(SAMPLE_PRESETS.map((p) => p.input)).size).toBe(SAMPLE_PRESETS.length)
    for (const p of items) {
      expect(p.source).toMatch(/^Bediüzzaman Said Nursî, /)
      expect(p.input).not.toMatch(/[âîûÂÎÛ()]/)
    }
    expect(CATEGORY_LIST.find((c) => c.slug === 'risale-i-nur')?.items).toHaveLength(114)
  })

  it('sözlükle yazılır; fonetik yedeğe düşmez', () => {
    for (const p of items) {
      const options = { mode: p.mode, removeHarakat: false }
      const phonetic = explainOttomanConversion(p.input, options).filter(
        (e) => e.method === 'phonetic' || e.method === 'apostrophe'
      )
      expect(phonetic.map((e) => e.source)).toEqual([])
    }
  })
})

describe('SEO ve statik çıktı üreticileri', () => {
  it('sitemap.xml ve robots.txt beklenen URL ve kuralları içerir', () => {
    const robots = renderRobotsTxt()
    expect(robots).toContain('Allow: /')
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)

    const sitemap = renderSitemapXml()
    expect(sitemap).toContain(`<loc>${SITE_URL}/</loc>`)
    expect(sitemap).toContain(`<loc>${SITE_URL}/ornekler</loc>`)
    for (const p of SAMPLE_PRESETS) {
      expect(sitemap).toContain(`<loc>${SITE_URL}/ornek/${p.id}</loc>`)
    }
  })

  it('ard.json geçerli Agent Readiness Discovery şeması döndürür', () => {
    const ard = JSON.parse(renderArdManifestJson()) as {
      specVersion: string
      host: { identifier: string }
      entries: Array<{ url: string; identifier: string; description: string }>
    }
    expect(ard.specVersion).toBe('0.91')
    expect(ard.host.identifier).toBe('rikapp.tr')
    expect(ard.entries.length).toBeGreaterThanOrEqual(1)
    expect(ard.entries[0].url).toBe(`${SITE_URL}/`)
    expect(ard.entries[1].description).toContain('Risale-i Nur')
  })

  it('pinterest-feed.xml tüm örnekler için 2:3 -pin.webp öğeleri üretir', () => {
    const xml = renderPinterestFeedXml()
    expect(xml).toContain('xmlns:media="http://search.yahoo.com/mrss/"')
    expect(xml).toContain(`${SITE_URL}/pinterest-feed.xml`)
    const items = xml.match(/<item>/g) ?? []
    expect(items).toHaveLength(SAMPLE_PRESETS.length)
    expect(xml).toContain(`${SITE_URL}/ornek-gorsel/${SAMPLE_PRESETS[0].id}-pin.webp`)
    expect(xml).toContain('width="1000" height="1500"')
  })

  it('404.html noindex, favicon ve ana sayfa sosyal medya ikonlarını içerir', () => {
    const html = renderNotFoundPageHtml()
    expect(html).toContain('noindex, nofollow')
    expect(html).toContain('href="/favicon.ico"')
    expect(html).toContain('https://www.instagram.com/rikapp.tr')
    expect(html).toContain('https://www.facebook.com/rikapp.tr/')
    expect(html).toContain("https://pinterest.com/rikaapptr/")
    expect(html).toContain("https://www.youtube.com/@rikapp-tr");
    expect(html).toContain('https://www.tiktok.com/@rikapp.tr')
  })

  it('örnek detay sayfası geçerli JSON-LD grafı ve Pinterest paylaşım öznitelikleri içerir', () => {
    const preset = SAMPLE_PRESETS[0]
    const html = renderPresetDetailHtml(preset, 0)
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    expect(match).not.toBeNull()

    const parsed = JSON.parse(match![1]) as Array<{
      '@type': string
      creditText?: string
      copyrightNotice?: string
      license?: string
      citation?: string
      image?: { '@type': string; creditText?: string; copyrightNotice?: string }
      isPartOf?: { '@id': string }
      publisher?: { '@id': string; sameAs?: string[] }
    }>
    expect(parsed.map((n) => n['@type'])).toEqual(['VisualArtwork', 'BreadcrumbList', 'FAQPage'])
    expect(parsed[0].isPartOf?.['@id']).toBe(`${SITE_URL}/#website`)
    expect(parsed[0].publisher?.['@id']).toBe(`${SITE_URL}/#organization`)
    expect(parsed[0].publisher?.sameAs).toContain('https://pinterest.com/rikaapptr/')
    expect(parsed[0].publisher?.sameAs).toContain('https://www.tiktok.com/@rikapp.tr')
    expect(parsed[0].creditText).toContain('rikapp.tr')
    expect(parsed[0].copyrightNotice).toContain('rikapp.tr')
    expect(parsed[0].copyrightNotice).toContain('hazırlanmıştır')
    expect(parsed[0].license).toBe(`${SITE_URL}/LICENSE.txt`)
    expect(parsed[0].citation).toBe(preset.source)
    expect(parsed[0].image?.['@type']).toBe('ImageObject')
    expect(parsed[0].image?.copyrightNotice).toContain('rikapp.tr')

    expect(html).toContain(`data-pin-media="${SITE_URL}/ornek-gorsel/${preset.id}-pin.webp"`)
    expect(html).toContain('data-pin-description=')
    expect(html).toContain('data-pin-copy=')
  })

  it('galeri ve kategori sayfalarını sayfalama ve geçerli JSON-LD ile üretir', () => {
    const page1 = renderGalleryPageHtml(null, 1)
    expect(page1).toContain(`rel="next" href="${SITE_URL}/ornekler/sayfa/2"`)
    expect(page1).not.toContain('rel="prev"')
    expect(page1).toContain('type="application/rss+xml"')
    expect(page1.indexOf('Tüm hakları saklıdır')).toBeGreaterThan(-1)
    expect(page1.indexOf('<div class="footer-socials">')).toBeGreaterThan(
      page1.indexOf('Tüm hakları saklıdır')
    )

    const page1LdMatch = page1.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    expect(page1LdMatch).not.toBeNull()
    const page1Ld = JSON.parse(page1LdMatch![1]) as {
      '@type': string
      isPartOf?: { '@id': string }
      publisher?: { '@id': string }
      mainEntity?: { numberOfItems: number }
    }
    expect(page1Ld['@type']).toBe('CollectionPage')
    expect(page1Ld.isPartOf?.['@id']).toBe(`${SITE_URL}/#website`)
    expect(page1Ld.publisher?.['@id']).toBe(`${SITE_URL}/#organization`)
    expect(page1Ld.mainEntity?.numberOfItems).toBe(PAGE_SIZE)

    const page2 = renderGalleryPageHtml(null, 2)
    expect(page2).toContain(`rel="prev" href="${SITE_URL}/ornekler"`)

    for (const cat of CATEGORY_LIST) {
      const catHtml = renderGalleryPageHtml(cat, 1)
      expect(catHtml).toContain(`rel="canonical" href="${SITE_URL}/ornekler/kategori/${cat.slug}"`)
      expect(catHtml).toContain(cat.name)
    }
  })

  it('llms.txt ve llms-full.txt tüm kategorileri ve tüm örnekleri listeler', () => {
    const llms = renderLlmsTxt()
    const llmsFull = renderLlmsFullTxt()
    expect(llms).toContain(`${SITE_URL}/ornekler`)
    expect(llms).toContain('300 DPI')
    expect(llms).toContain('XMP/IPTC')
    expect(llmsFull).toContain('Kaynak / Müellif:')
    expect(llmsFull).toContain('Etiketler:')
    for (const cat of CATEGORY_LIST) {
      expect(llms).toContain(`/ornekler/kategori/${cat.slug}`)
      expect(llmsFull).toContain(cat.name)
    }
    for (const p of SAMPLE_PRESETS) {
      expect(llmsFull).toContain(`${SITE_URL}/ornek/${p.id}`)
      expect(llmsFull).toContain(`- Kaynak / Müellif: ${p.source}`)
    }
  })

  it('tüm 114 örnek detay sayfasının JSON-LD bloğu hatasız JSON.parse edilir', () => {
    SAMPLE_PRESETS.forEach((preset, idx) => {
      const html = renderPresetDetailHtml(preset, idx)
      const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
      expect(match, preset.id).not.toBeNull()
      expect(() => JSON.parse(match![1])).not.toThrow()
    })
  })

  it('statik SEO sayfalarına geçerli GA4 veya GTM etiketini fetchpriority="low" ile ekler', () => {
    const preset = SAMPLE_PRESETS[0]
    const withoutGa = renderPresetDetailHtml(preset, 0)
    expect(withoutGa).not.toContain('googletagmanager.com')

    const invalidGa = renderPresetDetailHtml(preset, 0, 'invalid<script>')
    expect(invalidGa).not.toContain('googletagmanager.com')

    const withGa4 = renderPresetDetailHtml(preset, 0, 'G-TEST123456')
    expect(withGa4).toContain(
      '<script async fetchpriority="low" src="https://www.googletagmanager.com/gtag/js?id=G-TEST123456"></script>'
    )
    expect(withGa4).toContain('<script src="/js/analytics-init.js" data-tag-id="G-TEST123456"></script>')
    expect(withGa4).toContain('<script defer src="/js/ornek-sayfa.js" data-preset-id=')
    // CSP: statik sayfalarda çalıştırılabilir satır içi betik kalmamalı (yalnızca JSON-LD veri blokları)
    const pages = [withGa4, renderGalleryPageHtml(null, 1, 'G-TEST123456'), renderNotFoundPageHtml('GTM-ABC999')]
    for (const html of pages) {
      expect(html).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/)
      expect(html).not.toMatch(/\son[a-z]+="/)
    }
    expect(withGa4).toContain('data-track-cta="open_preset_in_atelier"')

    const galleryWithGa4 = renderGalleryPageHtml(null, 1, 'G-TEST123456')
    expect(galleryWithGa4).toContain('gtag/js?id=G-TEST123456')

    const notFoundWithGtm = renderNotFoundPageHtml('GTM-ABC999')
    expect(notFoundWithGtm).toContain(
      '<script async fetchpriority="low" src="https://www.googletagmanager.com/gtm.js?id=GTM-ABC999"></script>'
    )
  })
})
