import { describe, expect, it } from 'vitest'
import { SAMPLE_PRESETS } from '../presets'
import { WALLPAPER_PRESETS } from '../wallpapers'
import {
  clipMetaDescription,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderPresetDetailHtml,
  renderSitemapXml,
  SITE_URL,
} from '../seoGenerator'
import {
  buildWallpaperEditUrl,
  getWallpaperPaths,
  WALLPAPER_THEMES,
  WALLPAPER_TOPICS,
  wallpaperFileName,
  wallpaperRikaText,
  wallpaperThemePath,
  wallpaperTopicPath,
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
  it('liste sayfalarının ItemList öğeleri karttaki görseli lisansıyla verir', () => {
    for (const [path, theme] of [
      ['/duvar-kagitlari/renk/lacivert', 'lacivert'],
      ['/duvar-kagitlari/tema/tasavvuf-divan', 'siyah'],
    ]) {
      const html = renderWallpaperRoute(path)!
      const list = ld(html).find((b) => b['@type'] === 'CollectionPage').mainEntity
      for (const el of list.itemListElement) {
        const img = el.item.image
        expect(img.license).toBe(`${SITE_URL}/LICENSE.txt`)
        expect(img.contentUrl).toMatch(new RegExp(`-duvar-kagidi-${theme}-kucuk\\.webp$`))
        expect(html).toContain(`src="${img.contentUrl.slice(SITE_URL.length)}"`)
      }
    }
  })

  it('sitemap, llms ve örnek sayfaları karşılıklı bağlanır', () => {
    const sitemap = renderSitemapXml()
    for (const p of getWallpaperPaths()) expect(sitemap).toContain(`<loc>${SITE_URL}${p}</loc>`)
    // Levha sayfaları: 40 × 5 tam boy; galeri, renk ve konu sayfaları: kart başına bir küçük görsel
    expect(sitemap.match(/-duvar-kagidi-[a-z-]+?(?<!-kucuk)\.webp/g)).toHaveLength(200)
    const cardCount = 40 + WALLPAPER_THEMES.length * 40 + WALLPAPER_TOPICS.reduce((n, t) => n + t.items.length, 0)
    expect(sitemap.match(/-duvar-kagidi-[a-z-]+-kucuk\.webp/g)).toHaveLength(cardCount)
    expect(renderLlmsTxt()).toContain(`${SITE_URL}/duvar-kagitlari`)
    const detail = (id: string) => renderPresetDetailHtml(SAMPLE_PRESETS.find((p) => p.id === id)!, 0)
    expect(detail('besmele')).toContain('href="/duvar-kagidi/besmele"')
    expect(detail('salavat-uzun')).not.toContain('href="/duvar-kagidi/')
  })
  it('llms.txt renk ve konu sayfalarını, llms-full.txt her levhayı listeler', () => {
    const llms = renderLlmsTxt()
    for (const t of WALLPAPER_THEMES) expect(llms).toContain(`${SITE_URL}${wallpaperThemePath(t.id)}`)
    for (const t of WALLPAPER_TOPICS) expect(llms).toContain(`${SITE_URL}${wallpaperTopicPath(t.slug)}`)
    const full = renderLlmsFullTxt()
    expect(full).toContain('## Telefon Duvar Kâğıtları')
    for (const p of WALLPAPER_PRESETS) {
      expect(full).toContain(`${SITE_URL}/duvar-kagidi/${p.id}`)
      expect(full).toContain(wallpaperRikaText(p).replace(/\s+/g, ' '))
      for (const t of WALLPAPER_THEMES) {
        expect(full).toContain(`${SITE_URL}/ornek-gorsel/${wallpaperFileName(p.id, t.id)}`)
      }
    }
    expect(full.match(/-duvar-kagidi-[a-z-]+\.webp/g)).toHaveLength(200)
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
  it('galeri kartları temaları sırayla kullanır, konu sayfası siyah kalır', () => {
    const themesOf = (html: string) =>
      [...html.matchAll(/class="wp-card"[\s\S]*?src="[^"]*-duvar-kagidi-([a-z-]+)-kucuk\.webp"/g)].map((m) => m[1])
    const ids = WALLPAPER_THEMES.map((t) => t.id)
    const gallery = renderWallpaperRoute('/duvar-kagitlari')!
    expect(themesOf(gallery)).toEqual(WALLPAPER_PRESETS.map((_, i) => ids[i % 5]))
    expect(new Set(themesOf(renderWallpaperRoute('/duvar-kagitlari/renk/siyah')!))).toEqual(new Set(['siyah']))
    expect(new Set(themesOf(renderWallpaperRoute('/duvar-kagitlari/tema/ayet-hadisler')!))).toEqual(new Set(['siyah']))
  })
  it('galerinin kendi tanıtımı vardır', () => {
    const intro = renderWallpaperRoute('/duvar-kagitlari')!.match(/<p class="wp-intro">([\s\S]*?)<\/p>/)![1]
    for (const part of ['40 levha', 'beş renk', '1440×3120', 'WebP', 'kişisel kullanım', 'atölyede']) expect(intro).toContain(part)
    expect(intro.match(/\.(\s|$)/g)!.length).toBeGreaterThanOrEqual(2)
    expect(intro.match(/\.(\s|$)/g)!.length).toBeLessThanOrEqual(3)
  })
  it('levha sayfalarının açıklaması ortak kuralla 165 karaktere kırpılır', () => {
    expect(clipMetaDescription('a'.repeat(165))).toBe('a'.repeat(165))
    expect(clipMetaDescription('a'.repeat(166))).toBe(`${'a'.repeat(162)}...`)
    const unescape = (t: string) =>
      t.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    for (const p of WALLPAPER_PRESETS) {
      const html = renderWallpaperRoute(`/duvar-kagidi/${p.id}`)!
      const meta = (attr: string) => unescape(html.match(new RegExp(`<meta ${attr} content="([^"]*)"`))![1])
      const desc = meta('name="description"')
      expect(desc.length, p.id).toBeLessThanOrEqual(165)
      expect(meta('property="og:description"')).toBe(desc)
      expect(meta('name="twitter:description"')).toBe(desc)
    }
  })
  it('sosyal görsel küçük dosyadır; ölçü, alt ve twitter alanları yazılır', () => {
    for (const p of getWallpaperPaths()) {
      const html = renderWallpaperRoute(p)!
      const og = html.match(/<meta property="og:image" content="([^"]*)" \/>/)![1]
      expect(og, p).toMatch(/-duvar-kagidi-[a-z-]+-kucuk\.webp$/)
      expect(html).toContain('<meta property="og:image:width" content="540" />')
      expect(html).toContain('<meta property="og:image:height" content="1170" />')
      expect(html).toMatch(/<meta property="og:image:alt" content="[^"]+" \/>/)
      expect(html).toMatch(/<meta name="twitter:title" content="[^"]+" \/>/)
      expect(html).toMatch(/<meta name="twitter:description" content="[^"]+" \/>/)
      expect(html).toContain(`<meta name="twitter:image" content="${og}" />`)
    }
  })
  it('tekrarlanan bağlantılar tema ve levha adını taşır', () => {
    const html = renderWallpaperRoute('/duvar-kagidi/besmele')!
    const title = WALLPAPER_PRESETS.find((p) => p.id === 'besmele')!.title
    for (const t of WALLPAPER_THEMES) {
      const label = `${title} — ${t.name}`.replace(/&/g, '&amp;')
      expect(html).toContain(`aria-label="İndir (.webp): ${label}"`)
      expect(html).toContain(`aria-label="Atölyede düzenle: ${label}"`)
    }
  })
  it('renk ve konu bağlantıları nav içindedir, etkin olan işaretlenir', () => {
    for (const p of getWallpaperPaths().filter((x) => x.startsWith('/duvar-kagitlari'))) {
      const html = renderWallpaperRoute(p)!
      expect(html).toContain('<nav class="wp-pills" aria-label="Renkler ve konular">')
      const current = [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map((m) => m[0])
      expect(current, p).toHaveLength(1)
      expect(current[0]).toContain(`href="${p}"`)
    }
  })
  it('ilk beş kart hemen, kalanı tembel yüklenir', () => {
    for (const p of ['/duvar-kagitlari', '/duvar-kagitlari/renk/siyah', '/duvar-kagitlari/tema/ayet-hadisler']) {
      const imgs = [...renderWallpaperRoute(p)!.matchAll(/class="wp-card"[^>]*>\s*(<img [^>]*>)/g)].map((m) => m[1])
      expect(imgs.map((x) => x.includes('loading="lazy"'))).toEqual(imgs.map((_, i) => i >= 5))
    }
  })
})
