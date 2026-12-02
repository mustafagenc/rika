import { describe, expect, it } from 'vitest'
import { SAMPLE_PRESETS } from '../presets'
import { WALLPAPER_PRESETS } from '../wallpapers'
import { renderLlmsTxt, renderPresetDetailHtml, renderSitemapXml, SITE_URL } from '../seoGenerator'
import {
  buildWallpaperEditUrl,
  getWallpaperPaths,
  WALLPAPER_THEMES,
  wallpaperFileName,
} from '../wallpapers'
import { renderWallpaperRoute } from '../wallpaperPages'

const ld = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))

describe('telefon duvar kâğıdı sayfaları', () => {
  it('50 yolun tümü sayfa üretir, kendine canonical verir, JSON-LD çözülür', () => {
    const paths = getWallpaperPaths()
    expect(paths).toHaveLength(50)
    for (const p of paths) {
      const html = renderWallpaperRoute(p)!
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${p}" />`)
      expect(ld(html).length).toBeGreaterThan(0)
      expect(html).not.toContain('FAQPage')
    }
  })
  it('bilinmeyen yollar null döner', () => {
    for (const p of ['/duvar-kagidi/yok', '/duvar-kagitlari/renk/yok', '/duvar-kagitlari/tema/risale-i-nur', '/duvar-kagitlari/'])
      expect(renderWallpaperRoute(p)).toBeNull()
  })
  it('levha sayfası beş indirme, beş düzenleme ve örnek bağlantısı içerir', () => {
    const html = renderWallpaperRoute('/duvar-kagidi/huvel-baki')!
    for (const t of WALLPAPER_THEMES) {
      expect(html).toContain(`href="/ornek-gorsel/${wallpaperFileName('huvel-baki', t.id)}" download`)
      expect(html).toContain(
        buildWallpaperEditUrl(SAMPLE_PRESETS.find((p) => p.id === 'huvel-baki')!, t).replace(/&/g, '&amp;')
      )
    }
    expect(html).toContain('href="/ornek/huvel-baki"')
    expect(JSON.stringify(ld(html)).match(/"ImageObject"/g)).toHaveLength(5)
    expect(html).not.toMatch(/<script(?![^>]*(src=|application\/ld\+json))/)
  })
  it('renk sayfası 40, konu sayfası kendi levhalarını tembel görsellerle listeler', () => {
    const card = /class="wp-card"/g
    expect(renderWallpaperRoute('/duvar-kagitlari/renk/siyah')!.match(card)).toHaveLength(40)
    expect(renderWallpaperRoute('/duvar-kagitlari/tema/tasavvuf-divan')!.match(card)).toHaveLength(4)
    expect(renderWallpaperRoute('/duvar-kagitlari')!).toContain('loading="lazy"')
  })
  it('sitemap, llms ve örnek sayfaları karşılıklı bağlanır', () => {
    const sitemap = renderSitemapXml()
    for (const p of getWallpaperPaths()) expect(sitemap).toContain(`<loc>${SITE_URL}${p}</loc>`)
    expect(sitemap.match(/-duvar-kagidi-/g)).toHaveLength(200)
    expect(renderLlmsTxt()).toContain(`${SITE_URL}/duvar-kagitlari`)
    const detail = (id: string) => renderPresetDetailHtml(SAMPLE_PRESETS.find((p) => p.id === id)!, 0)
    expect(detail('besmele')).toContain('href="/duvar-kagidi/besmele"')
    expect(detail('salavat-uzun')).not.toContain('href="/duvar-kagidi/')
  })
  it('üst menü dar ekranda tek satırda kalır ve her bağlantının erişilebilir adı vardır', () => {
    for (const p of ['/duvar-kagitlari', '/duvar-kagidi/besmele']) {
      const html = renderWallpaperRoute(p)!
      expect(html).toContain('aria-label="Örnekler"')
      expect(html).toContain('aria-label="Duvar Kâğıtları"')
      expect(html).toMatch(/@media \(max-width: 640px\) \{\s*\.nav-actions \{ flex-wrap: nowrap;/)
      expect(html).toContain('.btn-icon .nav-label { display: none; }')
    }
  })
  it('kilit ekranı tarihi sabit ve gizlidir', () => {
    const html = renderWallpaperRoute('/duvar-kagidi/besmele')!
    expect(html).toContain('<div class="wp-phone-date" aria-hidden="true">Cuma, 1 Ocak</div>')
  })
  it('kesme işaretli başlık ve not JSON-LD içinde olduğu gibi kalır', () => {
    const preset = WALLPAPER_PRESETS.find((p) => /['’]/.test(p.title + p.note))!
    expect(preset).toBeDefined()
    const html = renderWallpaperRoute(`/duvar-kagidi/${preset.id}`)!
    const page = ld(html)[0]
    expect(page.name).toBe(`${preset.title} Telefon Duvar Kâğıdı`)
    expect(page.description).toContain(preset.note)
    expect(page.image[0].description).toBe(`${preset.reading} — ${preset.note}`)
  })
})
