/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Telefon duvar kâğıdı statik sayfaları: galeri, renk, konu ve levha sayfaları.
 * Bağımlılık yönü: wallpaperPages → seoGenerator → wallpapers.
 */
import fs from 'node:fs'
import type { SamplePreset } from './presets'
import {
  clipMetaDescription,
  escapeHtml,
  FAVICON_HEAD_LINKS,
  getBaseStyles,
  PRESET_IMAGE_PREFIX,
  renderAnalyticsHeadHtml,
  renderFooter,
  renderTopbar,
  SCHEMA_WEBSITE_REF,
  SITE_URL,
  writeHtmlRoute,
} from './seoGenerator'
import {
  buildWallpaperEditUrl,
  getWallpaperPaths,
  WALLPAPER_GALLERY_PATH,
  WALLPAPER_PRESETS,
  WALLPAPER_PREVIEW_THEME,
  WALLPAPER_THEMES,
  WALLPAPER_TOPICS,
  wallpaperDetailPath,
  wallpaperFileName,
  wallpaperGalleryCardTheme,
  wallpaperThemePath,
  wallpaperTopicPath,
  type WallpaperTheme,
} from './wallpapers'

const BRAND_SUFFIX = "Rik'a Hat Atölyesi"
const ORGANIZATION_REF = { '@id': `${SITE_URL}/#organization` }
const ARTWORK_CREDIT = "Rik'a Hat Atölyesi • rikapp.tr"
const ARTWORK_COPYRIGHT =
  "rikapp.tr — Bu görsel Rik'a Hat Atölyesi (https://rikapp.tr) uygulamasında hazırlanmıştır."
const LICENSE_URL = `${SITE_URL}/LICENSE.txt`
const EAGER_CARD_COUNT = 5 // geniş ekranda ilk satır

const imageSrc = (id: string, theme: WallpaperTheme, small: boolean) =>
  `${PRESET_IMAGE_PREFIX}/${wallpaperFileName(id, theme.id, small)}`

const wallpaperImageAlt = (preset: SamplePreset, theme: WallpaperTheme) =>
  `${preset.title} telefon duvar kâğıdı — ${theme.name}`

interface PageSpec {
  path: string
  title: string
  description: string
  metaDescription?: string
  ogImage: string
  ogImageAlt: string
  jsonLd: object[]
  body: string
  scripts?: string
}

const WALLPAPER_STYLES = `
    .wp-hero { padding: 28px 0 20px; border-bottom: 1px solid #2b241d; }
    .wp-hero h1 { margin: 10px 0 8px; font-size: clamp(1.6rem, 3vw, 2.3rem); color: #f6ebd6; }
    .crumb { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.8125rem; color: #9e8e78; margin-bottom: 10px; }
    .crumb a { text-decoration: none; }
    .crumb a:hover { color: #e9c983; }
    .wp-intro { margin: 0; color: #b8a78f; max-width: 760px; }
    .wp-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
    .wp-pill-active { background: #c69c53; color: #181310; border-color: #c69c53; }
    .wp-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; margin: 24px 0 8px; }
    @media (max-width: 1000px) { .wp-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    @media (max-width: 760px) { .wp-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } }
    @media (max-width: 520px) { .wp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .wp-card { display: block; text-decoration: none; color: inherit; }
    .wp-card img, .wp-theme img { display: block; width: 100%; height: auto; aspect-ratio: 540 / 1170; object-fit: cover; border-radius: 18px; border: 1px solid #382f26; background: #1e1a15; }
    .wp-card:hover img { border-color: #c69c53; }
    .wp-card-title { display: block; margin-top: 8px; font-size: 0.8125rem; font-weight: 600; color: #ded0ba; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .wp-section { margin: 30px 0 0; }
    .wp-section h2 { font-size: 1.15rem; color: #f6ebd6; margin: 0 0 8px; }
    .wp-detail { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 32px; margin-top: 24px; align-items: start; }
    @media (max-width: 720px) { .wp-detail { grid-template-columns: 1fr; justify-items: center; } }
    .wp-phone { position: relative; width: 260px; aspect-ratio: 1080 / 2340; border-radius: 38px; border: 6px solid #2b241d; overflow: hidden; background: #161310; }
    .wp-phone img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .wp-phone-date, .wp-phone-clock { position: absolute; left: 0; right: 0; text-align: center; color: #fff; text-shadow: 0 1px 6px rgba(0,0,0,0.55); }
    .wp-phone-date { top: 5%; font-size: 0.7rem; }
    .wp-phone-clock { top: 8%; font-size: 3rem; font-weight: 600; line-height: 1; }
    .wp-phone-bar { position: absolute; bottom: 3%; left: 8%; right: 8%; display: flex; justify-content: space-between; }
    .wp-phone-bar span { width: 34px; height: 34px; border-radius: 50%; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.25); }
    .wp-reading { margin: 0 0 6px; font-size: 1.15rem; color: #f6ebd6; }
    .wp-note { margin: 0 0 8px; color: #d6c5ab; }
    .wp-themes { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; margin-top: 12px; }
    @media (max-width: 1000px) { .wp-themes { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 520px) { .wp-themes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .wp-theme { display: flex; flex-direction: column; gap: 8px; }
    .wp-theme h3 { margin: 0; font-size: 0.875rem; color: #f6ebd6; }
    .wp-theme .btn { justify-content: center; text-align: center; font-size: 0.8125rem; }
`

function breadcrumb(items: { name: string; path: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  }
}

function renderCrumb(items: { name: string; path?: string }[]): string {
  return `<nav class="crumb" aria-label="İçerik Haritası">${items
    .map((it, i) => {
      const last = i === items.length - 1
      const label = it.path && !last ? `<a href="${escapeHtml(it.path)}">${escapeHtml(it.name)}</a>` : `<span style="color:#d6c5ab;">${escapeHtml(it.name)}</span>`
      return (i > 0 ? '<span aria-hidden="true">/</span>' : '') + label
    })
    .join('')}</nav>`
}

function renderCards(presets: SamplePreset[], themeAt: (index: number) => WallpaperTheme): string {
  return `<div class="wp-grid">${presets
    .map(
      (p, i) => `
      <a class="wp-card" href="${escapeHtml(wallpaperDetailPath(p.id))}">
        <img${i < EAGER_CARD_COUNT ? '' : ' loading="lazy"'} src="${escapeHtml(imageSrc(p.id, themeAt(i), true))}" alt="${escapeHtml(wallpaperImageAlt(p, themeAt(i)))}" width="540" height="1170" />
        <span class="wp-card-title">${escapeHtml(p.title)}</span>
      </a>`
    )
    .join('')}
    </div>`
}

function renderNavPills(active: string | null): string {
  const pill = (href: string, label: string) =>
    `<a class="btn${href === active ? ' wp-pill-active' : ''}"${href === active ? ' aria-current="page"' : ''} href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
  return `<nav class="wp-pills" aria-label="Renkler ve konular">
      ${pill(WALLPAPER_GALLERY_PATH, `Tümü (${WALLPAPER_PRESETS.length})`)}
      ${WALLPAPER_THEMES.map((t) => pill(wallpaperThemePath(t.id), t.name)).join('')}
      ${WALLPAPER_TOPICS.map((t) => pill(wallpaperTopicPath(t.slug), `${t.name} (${t.items.length})`)).join('')}
    </nav>`
}

/** Liste kartındaki duvar kâğıdı: sayfada gösterilen renkteki görseli ve lisans bilgisi. */
function cardArtworkLd(preset: SamplePreset, theme: WallpaperTheme): object {
  const pageUrl = `${SITE_URL}${wallpaperDetailPath(preset.id)}`
  const imageUrl = `${SITE_URL}${imageSrc(preset.id, theme, true)}`
  const rights = {
    creditText: ARTWORK_CREDIT,
    copyrightNotice: ARTWORK_COPYRIGHT,
    license: LICENSE_URL,
    acquireLicensePage: `${SITE_URL}/`,
  }
  return {
    '@type': 'VisualArtwork',
    url: pageUrl,
    name: `${preset.title} Telefon Duvar Kâğıdı`,
    alternateName: preset.reading,
    description: `${preset.reading} — ${preset.note}`,
    artform: 'Calligraphy',
    genre: preset.category,
    creator: ORGANIZATION_REF,
    ...rights,
    image: {
      '@type': 'ImageObject',
      url: imageUrl,
      contentUrl: imageUrl,
      width: 540,
      height: 1170,
      encodingFormat: 'image/webp',
      caption: wallpaperImageAlt(preset, theme),
      creator: ORGANIZATION_REF,
      ...rights,
    },
  }
}

function collectionLd(
  spec: { path: string; title: string; description: string },
  items: SamplePreset[],
  themeAt: (index: number) => WallpaperTheme
): object {
  const url = `${SITE_URL}${spec.path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': url,
    name: spec.title,
    description: spec.description,
    url,
    inLanguage: 'tr-TR',
    isPartOf: SCHEMA_WEBSITE_REF,
    publisher: ORGANIZATION_REF,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}${wallpaperDetailPath(p.id)}`,
        name: p.title,
        item: cardArtworkLd(p, themeAt(i)),
      })),
    },
  }
}

function collectionSpec(opts: {
  path: string
  title: string
  description: string
  intro?: string
  items: SamplePreset[]
  themeAt: (index: number) => WallpaperTheme
  crumbs: { name: string; path: string }[]
}): PageSpec {
  const { path, title, description, intro = description, items, themeAt, crumbs } = opts
  return {
    path,
    title,
    description,
    ogImage: `${SITE_URL}${imageSrc(items[0].id, themeAt(0), true)}`,
    ogImageAlt: wallpaperImageAlt(items[0], themeAt(0)),
    jsonLd: [
      collectionLd({ path, title, description }, items, themeAt),
      breadcrumb([{ name: 'Ana Sayfa', path: '/' }, ...crumbs]),
    ],
    body: `
    <section class="wp-hero">
      ${renderCrumb([{ name: 'Ana Sayfa', path: '/' }, ...crumbs])}
      <span class="pill">${items.length} Levha · Telefon Duvar Kâğıdı</span>
      <h1>${escapeHtml(title)}</h1>
      <p class="wp-intro">${escapeHtml(intro)}</p>
      ${renderNavPills(path)}
    </section>
    ${renderCards(items, themeAt)}`,
  }
}

function gallerySpec(): PageSpec {
  return collectionSpec({
    path: WALLPAPER_GALLERY_PATH,
    title: 'Hat Yazılı Telefon Duvar Kâğıtları',
    description: `Rik'a hattıyla yazılmış ${WALLPAPER_PRESETS.length} levha, beş renkte: ücretsiz, 1440×3120 telefon duvar kâğıtları. Dua, âyet, hadis ve tasavvuf sözlerini kilit ekranınıza taşıyın ya da atölyede kendinize göre düzenleyin.`,
    intro: `Bu galeride Rik'a hattıyla yazılmış ${WALLPAPER_PRESETS.length} levha, beş renk seçeneğiyle telefon duvar kâğıdı olarak yer alır. Görseller 1440×3120 WebP biçimindedir ve kişisel kullanım için ücretsiz indirilir. Her birini atölyede açıp kendinize göre düzenleyebilirsiniz.`,
    items: WALLPAPER_PRESETS,
    themeAt: wallpaperGalleryCardTheme,
    crumbs: [{ name: 'Duvar Kâğıtları', path: WALLPAPER_GALLERY_PATH }],
  })
}

function themeSpec(theme: WallpaperTheme): PageSpec {
  return collectionSpec({
    path: wallpaperThemePath(theme.id),
    title: `${theme.name} Hat Telefon Duvar Kâğıtları`,
    description: theme.intro,
    items: WALLPAPER_PRESETS,
    themeAt: () => theme,
    crumbs: [
      { name: 'Duvar Kâğıtları', path: WALLPAPER_GALLERY_PATH },
      { name: theme.name, path: wallpaperThemePath(theme.id) },
    ],
  })
}

function topicSpec(topic: (typeof WALLPAPER_TOPICS)[number]): PageSpec {
  return collectionSpec({
    path: wallpaperTopicPath(topic.slug),
    title: `${topic.name} Telefon Duvar Kâğıtları`,
    description: `${topic.name} konusundan ${topic.items.length} Rik'a hat levhası, beş renkte 1440×3120 telefon duvar kâğıdı olarak. Her levhanın sayfasında okunuşu, anlamı ve indirme bağlantıları yer alır.`,
    items: topic.items,
    themeAt: () => WALLPAPER_PREVIEW_THEME,
    crumbs: [
      { name: 'Duvar Kâğıtları', path: WALLPAPER_GALLERY_PATH },
      { name: topic.name, path: wallpaperTopicPath(topic.slug) },
    ],
  })
}

function detailSpec(preset: SamplePreset): PageSpec {
  const path = wallpaperDetailPath(preset.id)
  const url = `${SITE_URL}${path}`
  const title = `${preset.title} Telefon Duvar Kâğıdı`
  const description = `${preset.title} — "${preset.reading}". ${preset.note} Beş renkte 1440×3120 telefon duvar kâğıdı olarak ücretsiz indirin.`
  const topic = WALLPAPER_TOPICS.find((t) => t.items.some((p) => p.id === preset.id))
  const crumbs = [
    { name: 'Duvar Kâğıtları', path: WALLPAPER_GALLERY_PATH },
    ...(topic ? [{ name: topic.name, path: wallpaperTopicPath(topic.slug) }] : []),
    { name: preset.title, path },
  ]

  const images = WALLPAPER_THEMES.map((t) => ({
    '@type': 'ImageObject',
    contentUrl: `${SITE_URL}${imageSrc(preset.id, t, false)}`,
    url: `${SITE_URL}${imageSrc(preset.id, t, false)}`,
    thumbnailUrl: `${SITE_URL}${imageSrc(preset.id, t, true)}`,
    name: `${preset.title} — ${t.name} telefon duvar kâğıdı`,
    description: `${preset.reading} — ${preset.note}`,
    encodingFormat: 'image/webp',
    width: 1440,
    height: 3120,
    license: LICENSE_URL,
    acquireLicensePage: `${SITE_URL}/`,
    creditText: ARTWORK_CREDIT,
    copyrightNotice: ARTWORK_COPYRIGHT,
  }))

  const themeBlocks = WALLPAPER_THEMES.map((t) => {
    const file = imageSrc(preset.id, t, false)
    return `
        <div class="wp-theme">
          <img loading="lazy" src="${escapeHtml(imageSrc(preset.id, t, true))}" alt="${escapeHtml(wallpaperImageAlt(preset, t))}" width="540" height="1170" />
          <h3>${escapeHtml(t.name)}</h3>
          <a class="btn btn-primary" href="${escapeHtml(file)}" download data-track-cta="download_wallpaper" aria-label="${escapeHtml(`İndir (.webp): ${preset.title} — ${t.name}`)}">İndir (.webp)</a>
          <a class="btn" href="${escapeHtml(buildWallpaperEditUrl(preset, t))}" aria-label="${escapeHtml(`Atölyede düzenle: ${preset.title} — ${t.name}`)}">Atölyede düzenle</a>
        </div>`
  }).join('')

  return {
    path,
    title,
    description,
    metaDescription: clipMetaDescription(description),
    ogImage: `${SITE_URL}${imageSrc(preset.id, WALLPAPER_PREVIEW_THEME, true)}`,
    ogImageAlt: wallpaperImageAlt(preset, WALLPAPER_PREVIEW_THEME),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': url,
        url,
        name: title,
        description,
        inLanguage: 'tr-TR',
        isPartOf: SCHEMA_WEBSITE_REF,
        publisher: ORGANIZATION_REF,
        image: images,
      },
      breadcrumb([{ name: 'Ana Sayfa', path: '/' }, ...crumbs]),
    ],
    scripts: `<script defer src="/js/ornek-sayfa.js" data-preset-id="${escapeHtml(preset.id)}" data-preset-category="${escapeHtml(preset.category)}"></script>`,
    body: `
    <section class="wp-hero">
      ${renderCrumb([{ name: 'Ana Sayfa', path: '/' }, ...crumbs])}
      <span class="pill">${escapeHtml(preset.category)}</span>
      <h1>${escapeHtml(title)}</h1>
    </section>

    <div class="wp-detail">
      <div class="wp-phone">
        <img src="${escapeHtml(imageSrc(preset.id, WALLPAPER_PREVIEW_THEME, true))}" alt="${escapeHtml(`${preset.title} kilit ekranı önizlemesi`)}" width="540" height="1170" />
        <div class="wp-phone-date" aria-hidden="true">Cuma, 1 Ocak</div>
        <div class="wp-phone-clock" aria-hidden="true">09:41</div>
        <div class="wp-phone-bar" aria-hidden="true"><span></span><span></span></div>
      </div>
      <div>
        <p class="wp-reading font-serif-display">${escapeHtml(preset.reading)}</p>
        <p class="wp-note">${escapeHtml(preset.note)}</p>
        ${preset.source ? `<p class="wp-note" style="color:#9e8e78;">Kaynak: ${escapeHtml(preset.source)}</p>` : ''}
        <div class="cta-row">
          <a class="btn" href="/ornek/${escapeHtml(preset.id)}">Levha Sayfası</a>
          ${topic ? `<a class="btn" href="${escapeHtml(wallpaperTopicPath(topic.slug))}">${escapeHtml(topic.name)}</a>` : ''}
          <a class="btn" href="${WALLPAPER_GALLERY_PATH}">Tüm Duvar Kâğıtları</a>
        </div>
      </div>
    </div>

    <section class="wp-section" aria-labelledby="wp-colors">
      <h2 id="wp-colors">Beş renk, indirmeye hazır</h2>
      <div class="wp-themes">${themeBlocks}
      </div>
    </section>`,
  }
}

function renderPage(spec: PageSpec, gaMeasurementId?: string): string {
  const canonicalUrl = `${SITE_URL}${spec.path}`
  const metaDescription = spec.metaDescription ?? spec.description
  const fullTitle = `${spec.title} | ${BRAND_SUFFIX}`
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#1b1713" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDescription)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Rik'a Hat Atölyesi" />
  <meta property="og:locale" content="tr_TR" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(spec.title)}" />
  <meta property="og:description" content="${escapeHtml(metaDescription)}" />
  <meta property="og:image" content="${escapeHtml(spec.ogImage)}" />
  <meta property="og:image:width" content="540" />
  <meta property="og:image:height" content="1170" />
  <meta property="og:image:alt" content="${escapeHtml(spec.ogImageAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(spec.title)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDescription)}" />
  <meta name="twitter:image" content="${escapeHtml(spec.ogImage)}" />
${FAVICON_HEAD_LINKS}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Naskh+Arabic:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
${spec.jsonLd.map((ld) => `  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`).join('\n')}
${renderAnalyticsHeadHtml(gaMeasurementId)}
  <style>
    ${getBaseStyles()}
    ${WALLPAPER_STYLES}
  </style>
</head>
<body>
  ${renderTopbar(true)}
  <main class="container">${spec.body}
  </main>
  ${renderFooter()}
  ${spec.scripts ?? ''}
</body>
</html>
`
}

function findSpec(routePath: string): PageSpec | null {
  if (routePath === WALLPAPER_GALLERY_PATH) return gallerySpec()
  const theme = WALLPAPER_THEMES.find((t) => wallpaperThemePath(t.id) === routePath)
  if (theme) return themeSpec(theme)
  const topic = WALLPAPER_TOPICS.find((t) => wallpaperTopicPath(t.slug) === routePath)
  if (topic) return topicSpec(topic)
  const preset = WALLPAPER_PRESETS.find((p) => wallpaperDetailPath(p.id) === routePath)
  return preset ? detailSpec(preset) : null
}

/** Bilinmeyen yol için null döner. */
export function renderWallpaperRoute(routePath: string, gaMeasurementId?: string): string | null {
  const spec = findSpec(routePath)
  return spec ? renderPage(spec, gaMeasurementId) : null
}

export function generateWallpaperDistAssets(
  outDir: string,
  options?: { gaMeasurementId?: string }
): void {
  fs.mkdirSync(outDir, { recursive: true })
  for (const routePath of getWallpaperPaths()) {
    writeHtmlRoute(outDir, routePath, renderWallpaperRoute(routePath, options?.gaMeasurementId)!)
  }
}
