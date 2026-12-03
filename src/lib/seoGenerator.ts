/**
 * Rik'a Hat Atölyesi — Statik SEO Sayfaları, Galeri, Kategori Sayfalama, Sitemap, Robots ve LLMs Üreticisi
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { renderRikaLogoSvg, RIKA_BRAND_NAME, RIKA_BRAND_TAGLINE } from './brandLogo'
import { convertToRikaScript } from './ottomanEngine'
import SITEMAP_LASTMOD from './sitemap-lastmod.json'
import { PRESET_CATEGORIES, SAMPLE_PRESETS, type PresetCategory, type SamplePreset } from './presets'
import {
  getWallpaperListing,
  getWallpaperPaths,
  isWallpaperPreset,
  WALLPAPER_GALLERY_PATH,
  WALLPAPER_PRESETS,
  WALLPAPER_THEMES,
  WALLPAPER_TOPICS,
  wallpaperDetailPath,
  wallpaperFileName,
  wallpaperRikaText,
  wallpaperThemePath,
  wallpaperTopicPath,
  type WallpaperThemeId,
} from './wallpapers'

export const SITE_URL = 'https://rikapp.tr'
export const GALLERY_PATH = '/ornekler'
export const PRESET_IMAGE_PREFIX = '/ornek-gorsel'
export const PAGE_SIZE = 9

const SCHEMA_SOCIAL_PROFILES = [
  "https://www.instagram.com/rikapp.tr",
  "https://www.facebook.com/rikapp.tr/",
  "https://pinterest.com/rikaapptr/",
  "https://www.youtube.com/@rikapp-tr",
  "https://www.tiktok.com/@rikapp.tr",
];

const SCHEMA_ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: RIKA_BRAND_NAME,
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/pwa-512x512.png`,
    width: 512,
    height: 512,
  },
  sameAs: SCHEMA_SOCIAL_PROFILES,
}

export const SCHEMA_WEBSITE_REF = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: RIKA_BRAND_NAME,
}

export const FAVICON_HEAD_LINKS = [
  '  <link rel="icon" href="/favicon.ico" sizes="48x48" />',
  '  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />',
  '  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />',
  '  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
  '  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
].join('\n')

const VALID_GA_TAG_RE = /^(G|GT|GTM)-[A-Z0-9]+$/i

export function renderAnalyticsHeadHtml(gaMeasurementId?: string): string {
  const tagId = gaMeasurementId?.trim()
  if (!tagId || !VALID_GA_TAG_RE.test(tagId)) return ''

  const encodedId = encodeURIComponent(tagId)
  // CSP (script-src 'self') gereği başlatıcı satır içi değil, ayrı dosya olarak yüklenir
  const initScript = `  <script src="/js/analytics-init.js" data-tag-id="${tagId}"></script>`
  const loaderPath = tagId.toUpperCase().startsWith('GTM-') ? 'gtm.js' : 'gtag/js'

  return [
    initScript,
    `  <script async fetchpriority="low" src="https://www.googletagmanager.com/${loaderPath}?id=${encodedId}"></script>`,
  ].join('\n')
}

export interface CategoryMeta {
  name: PresetCategory
  slug: string
  intro: string
  items: SamplePreset[]
  totalPages: number
}

const CATEGORY_EDITORIAL_INTROS: Record<PresetCategory, string> = {
  'Dualar & Salavatlar':
    "Besmele-i Şerîfe, Salavat-ı Şerîfe, Rabbi Yessir ve günlük hayatta en sık okunan seçkin duaların klasik Rik'a hattıyla yazılmış levha koleksiyonu. Her levha sayfasında Arapça asıl metin, Türkçe okunuş ve meâlinin yanında PNG, SVG, PDF ve kamış kalem animasyonlu MP4 indirme seçenekleri yer alır.",
  'Klasik Levhalar':
    "Geleneksel Türk-İslam hat sanatında öne çıkan veciz ibareler ve tek kelimelik klasik Rik'a levhaları. Davetiyelerden duvar tablolarına ve sosyal medya paylaşımlarına kadar her alanda kullanılabilen dengeli istif örneklerini inceleyip atölyede dilediğiniz kağıt ve mürekkeple özelleştirebilirsiniz.",
  'Ayet & Hadisler':
    "Kur'an-ı Kerîm'den seçilmiş kısa sureler, ayet-i kerîmeler ve Hz. Peygamber'den (s.a.v.) nakledilen hadis-i şeriflerin Rik'a kaligrafisiyle hazırlanmış örnek levhaları. Her eserde özgün Arapça imlâ, Türkçe okunuş ve açıklaması bir arada sunulur.",
  'Tasavvuf & Divan':
    "Mevlânâ, Yunus Emre, Fuzûlî ve klasik Osmanlı tasavvuf geleneğinden süzülen hikmetli beyit ve sözlerin Osmanlıca imlâ ile Rik'a hattına dönüştürülmüş levha koleksiyonu. Seçtiğiniz sözü atölyede geleneksel ebru kağıtları ve tezhip çerçevelerle yeniden tasarlayabilirsiniz.",
  'Osmanlıca Edebi':
    "Türkçe atasözleri, özdeyişler ve edebî ibarelerin Osmanlı Türkçesi imlâ kurallarıyla Rik'a hattına uyarlanmış örnek levhaları. Her levha sayfasında Osmanlıca yazı, Türkçe okunuş ve açıklama bilgileri birlikte yer alır.",
  'Risale-i Nur':
    "Bediüzzaman Said Nursî'nin Risale-i Nur Külliyatı'ndan seçilmiş iman, ihlâs, uhuvvet, sabır ve tefekkür sözlerinin Osmanlıca imlâ ile Rik'a hattına dönüştürülmüş levha koleksiyonu. Her levha sayfasında Osmanlıca yazı, Türkçe okunuş, sade açıklama ve geçtiği eser birlikte yer alır.",
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function slugifyCategory(cat: string): string {
  return cat
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/[ıİ]/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const CATEGORY_LIST: CategoryMeta[] = PRESET_CATEGORIES.map((name) => {
  const items = SAMPLE_PRESETS.filter((p) => p.category === name)
  return {
    name,
    slug: slugifyCategory(name),
    intro: CATEGORY_EDITORIAL_INTROS[name],
    items,
    totalPages: Math.max(1, Math.ceil(items.length / PAGE_SIZE)),
  }
})

export function getGalleryPagePath(categorySlug: string | null, page: number): string {
  const base = categorySlug ? `${GALLERY_PATH}/kategori/${categorySlug}` : GALLERY_PATH
  return page <= 1 ? base : `${base}/sayfa/${page}`
}

export function getBaseStyles(): string {
  return `
    @font-face {
      font-family: 'RikaOttoman';
      src: url('/fonts/ArefRuqaaOttoman-Regular.ttf') format('truetype');
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    :root {
      color-scheme: dark;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: #161310;
      color: #f3ece1;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      line-height: 1.6;
    }
    main { flex: 1; width: 100%; }
    a { color: inherit; }
    .font-serif-display { font-family: 'Cormorant Garamond', Georgia, serif; }
    .font-rika {
      font-family: 'RikaOttoman', 'Noto Naskh Arabic', serif;
      font-feature-settings: "kern" 1, "liga" 1, "rlig" 1, "calt" 1, "curs" 1;
    }
    .container { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
    .topbar {
      border-bottom: 1px solid #2e2720;
      background: rgba(27, 23, 19, 0.9);
      backdrop-filter: blur(10px);
      position: sticky;
      top: 0;
      z-index: 30;
    }
    .topbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 20px;
      height: 64px;
      max-width: 1120px;
      margin: 0 auto;
    }
    @media (max-width: 640px) {
      .topbar-inner { height: 56px; padding: 0 12px; }
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      min-width: 0;
    }
    .brand-logo {
      width: 44px;
      height: 44px;
      flex-shrink: 0;
      filter: drop-shadow(0 4px 12px rgba(198, 156, 83, 0.2));
    }
    @media (max-width: 640px) {
      .brand { gap: 8px; }
      .brand-logo { width: 32px; height: 32px; }
    }
    .brand-text { min-width: 0; }
    .brand-title {
      display: block;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.5rem;
      line-height: 1.15;
      font-weight: 600;
      letter-spacing: 0.025em;
      color: #f7eedc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (max-width: 640px) {
      .brand-title { font-size: 1rem; }
    }
    .brand-tagline {
      display: block;
      font-size: 0.75rem;
      line-height: 1.25;
      color: #9f917d;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (max-width: 640px) {
      .brand-tagline { display: none; }
    }
    .nav-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .nav-icon { display: none; flex-shrink: 0; }
    @media (max-width: 640px) {
      .nav-actions { flex-wrap: nowrap; gap: 6px; flex-shrink: 0; }
      .nav-actions .btn { padding: 8px 10px; white-space: nowrap; }
      .nav-actions .btn-icon { width: 36px; padding: 8px 0; }
      .btn-icon .nav-label { display: none; }
      .btn-icon .nav-icon { display: block; }
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid #3a3127;
      background: #221d18;
      color: #e7d9c3;
      transition: border-color 0.15s, background 0.15s, color 0.15s;
    }
    .btn:hover { border-color: #c69c53; background: #2a231c; }
    .btn-primary {
      background: #c69c53;
      color: #181310;
      border-color: #c69c53;
    }
    .btn-primary:hover { background: #d6ae65; border-color: #d6ae65; }
    .card {
      background: #1e1a15;
      border: 1px solid #302820;
      border-radius: 18px;
      padding: 20px;
    }
    .pill {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
      color: #e9c983;
      background: rgba(198, 156, 83, 0.14);
      border: 1px solid rgba(198, 156, 83, 0.35);
      text-decoration: none;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    @media (max-width: 900px) {
      .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 560px) {
      .grid-3 { grid-template-columns: 1fr; }
    }
    .square-card {
      display: flex;
      flex-direction: column;
      text-decoration: none;
      background: #1b1713;
      border: 1px solid #2e261f;
      border-radius: 16px;
      overflow: hidden;
      transition: border-color 0.15s, transform 0.15s;
    }
    .square-card:hover { border-color: #c69c53; transform: translateY(-2px); }
    .square-card img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 1 / 1;
      object-fit: cover;
      background: #110e0b;
    }
    .square-card-body {
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      flex: 1;
    }
    .square-card-title {
      margin: 0;
      font-size: 0.9375rem;
      font-weight: 700;
      color: #f3e6cf;
    }
    .square-card-reading {
      margin: 0;
      font-size: 0.875rem;
      color: #cbbba2;
      font-style: italic;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .square-card-note {
      margin: 0;
      font-size: 0.75rem;
      color: #8f806c;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .footer {
      border-top: 1px solid #2a231c;
      background: #14110e;
      padding: 24px 20px;
      margin-top: 56px;
      font-size: 0.75rem;
      color: #7a6d5b;
      text-align: center;
    }
    .footer-inner {
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .footer-disclaimer {
      margin: 0;
      line-height: 1.6;
      color: #7a6d5b;
    }
    .footer-meta {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.75rem;
      color: #8f806c;
    }
    .footer-link {
      color: #cbbba2;
      text-decoration: underline;
      text-underline-offset: 2px;
      text-decoration-color: rgba(198, 156, 83, 0.45);
      transition: color 0.15s;
    }
    .footer-link:hover { color: #f2d8a0; }
    .footer-license {
      color: #9c8d78;
      text-decoration: underline;
      text-underline-offset: 2px;
      text-decoration-color: rgba(122, 109, 91, 0.5);
    }
    .footer-license:hover { color: #cbbba2; }
    .footer-mail {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 7px;
      color: #b7a58d;
      transition: color 0.15s, background 0.15s;
    }
    .footer-mail:hover { color: #f2d8a0; background: #262019; }
    .footer-home {
      max-width: 1520px;
      width: 100%;
      margin: 0 auto;
      padding: 0 24px 20px;
    }
    .footer-home-bar {
      border-top: 1px solid #2a231c;
      padding-top: 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.6875rem;
      color: #a69781;
    }
    .footer-socials {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .footer-social-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      color: #b7a58d;
      text-decoration: none;
      transition: color 0.15s, background 0.15s;
    }
    .footer-social-btn:hover { color: #f2d8a0; background: #262019; }
    @media (max-width: 640px) {
      .footer-home { padding: 0 16px 20px; }
      .footer-home-bar { flex-direction: column; text-align: center; }
    }
    .error-main {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px 20px;
    }
    .error-card {
      max-width: 540px;
      width: 100%;
      text-align: center;
      padding: 36px 28px;
      border-radius: 20px;
      background: #1e1a15;
      border: 1px solid #302820;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }
    .error-code {
      margin: 14px 0 8px;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(2.1rem, 5vw, 2.75rem);
      font-weight: 600;
      line-height: 1.15;
      color: #f7eedc;
    }
    .error-desc {
      margin: 0 auto 24px;
      max-width: 44ch;
      font-size: 0.9375rem;
      color: #b7a58d;
    }
    .error-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
  `
}

export function renderTopbar(includeGalleryButton = true, maxWidth1520 = false): string {
  const innerStyle = maxWidth1520 ? ' style="max-width:1520px;"' : ''
  return `
  <header class="topbar">
    <div class="topbar-inner"${innerStyle}>
      <a class="brand" href="/">
        ${renderRikaLogoSvg('brand-logo')}
        <span class="brand-text">
          <span class="brand-title">${escapeHtml(RIKA_BRAND_NAME)}</span>
          <span class="brand-tagline">${escapeHtml(RIKA_BRAND_TAGLINE)}</span>
        </span>
      </a>
      <nav class="nav-actions" aria-label="Üst Menü">
        ${includeGalleryButton ? `<a class="btn btn-icon" href="${GALLERY_PATH}" aria-label="Örnekler"><svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></svg><span class="nav-label">Örnekler</span></a>` : ''}
        <a class="btn btn-icon" href="${WALLPAPER_GALLERY_PATH}" aria-label="Duvar Kâğıtları"><svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" /></svg><span class="nav-label">Duvar Kâğıtları</span></a>
        <a class="btn btn-primary" href="/">Atölyeyi Aç</a>
      </nav>
    </div>
  </header>`
}

function renderSocialLinks(): string {
  return `
      <div class="footer-socials">
        <a href="https://www.youtube.com/@rikapp-tr" target="_blank" rel="noopener noreferrer" title="YouTube — @rikapp-tr" aria-label="YouTube" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
            <path d="m10 15 5-3-5-3z" />
          </svg>
        </a>
        <a href="https://www.instagram.com/rikapp.tr" target="_blank" rel="noopener noreferrer" title="Instagram — @rikapp.tr" aria-label="Instagram" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </a>
        <a href="https://www.facebook.com/rikapp.tr/" target="_blank" rel="noopener noreferrer" title="Facebook — rikapp.tr" aria-label="Facebook" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
          </svg>
        </a>
        <a href="https://pinterest.com/rikaapptr/" target="_blank" rel="noopener noreferrer" title="Pinterest — rikaapptr" aria-label="Pinterest" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M8.5 20.5 11 11" />
            <path d="M10.5 14.5c.8.9 2.1 1.4 3.4 1.1 2.2-.5 3.4-2.8 3.1-5.1-.4-2.7-2.8-4.5-5.6-4.2-3 .3-5 2.7-4.5 5.4.2 1 .8 1.9 1.6 2.3" />
          </svg>
        </a>
        <a href="https://www.tiktok.com/@rikapp.tr" target="_blank" rel="noopener noreferrer" title="TikTok — @rikapp.tr" aria-label="TikTok" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 12a4 4 0 1 0 4 4V2a5 5 0 0 0 5 5" />
          </svg>
        </a>
        <a href="https://mustafagenc.com/iletisim" target="_blank" rel="noopener noreferrer" title="İletişim" aria-label="İletişim" class="footer-social-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </a>
      </div>`;
}

function renderCopyrightLine(): string {
  return `
      <span>
        © 2026
        <a href="https://mustafagenc.com" target="_blank" rel="noopener noreferrer" class="footer-link">Mustafa Genç</a>
        · Tüm hakları saklıdır ·
        <a href="/LICENSE.txt" target="_blank" rel="noopener noreferrer" title="PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir" class="footer-license">Lisans</a>
      </span>`
}

function renderHomeStyleFooter(): string {
  return `
  <footer class="footer-home">
    <div class="footer-home-bar">
      ${renderSocialLinks()}
      <div>
        ${renderCopyrightLine()}
      </div>
    </div>
  </footer>`
}

export function renderFooter(): string {
  return `
  <footer class="footer">
    <div class="footer-inner">
      <p class="footer-disclaimer">
        Sorumluluk reddi: Otomatik Osmanlıca imlâ çevirisi, hat dizgisi ve hazır örnek meâllerinde sehven hata bulunabilir; dinî, resmî veya akademik kullanım öncesinde metinlerin doğruluğunu kontrol etmeniz önerilir.
      </p>
      <div class="footer-meta">
        ${renderCopyrightLine()}
        ${renderSocialLinks()}
      </div>
    </div>
  </footer>`
}

function buildPinDescription(preset: SamplePreset): string {
  return [
    preset.reading && preset.reading.trim() !== preset.title.trim()
      ? `${preset.title} — ${preset.reading}`
      : preset.title,
    preset.note,
    "Rik'a Hat Atölyesi • #RikaHat #HatSanati #Osmanlica #Kaligrafi",
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Meta açıklamasını 165 karaktere kırpar. */
export function clipMetaDescription(description: string): string {
  return description.length > 165 ? `${description.slice(0, 162)}...` : description
}

const ARTWORK_CREDIT = "Rik'a Hat Atölyesi • rikapp.tr"
const ARTWORK_COPYRIGHT =
  "rikapp.tr — Bu levha Rik'a Hat Atölyesi (https://rikapp.tr) uygulamasında hazırlanmıştır."
const ARTWORK_LICENSE_URL = `${SITE_URL}/LICENSE.txt`
const ORGANIZATION_REF = { '@id': `${SITE_URL}/#organization` }

/** Galeri kartındaki levha: künyesi, sayfadaki kare görseli ve lisans bilgisi (Google Görseller için). */
function galleryArtworkLd(preset: SamplePreset): object {
  const pageUrl = `${SITE_URL}/ornek/${preset.id}`
  const imageUrl = `${SITE_URL}${PRESET_IMAGE_PREFIX}/${preset.id}-kare.webp`
  const rights = {
    creditText: ARTWORK_CREDIT,
    copyrightNotice: ARTWORK_COPYRIGHT,
    license: ARTWORK_LICENSE_URL,
    acquireLicensePage: `${SITE_URL}/`,
  }
  return {
    '@type': 'VisualArtwork',
    '@id': pageUrl,
    url: pageUrl,
    name: preset.title,
    alternateName: preset.reading,
    description: `${preset.reading} — ${preset.note}`,
    artform: 'Calligraphy',
    artMedium: "Rik'a Hat (Osmanlıca / Arapça Vektörel Kaligrafi)",
    genre: preset.category,
    creator: ORGANIZATION_REF,
    ...rights,
    image: {
      '@type': 'ImageObject',
      url: imageUrl,
      contentUrl: imageUrl,
      width: 900,
      height: 900,
      encodingFormat: 'image/webp',
      caption: `${preset.title} — ${preset.reading}`,
      creator: ORGANIZATION_REF,
      ...rights,
    },
  }
}

export function renderPresetDetailHtml(
  preset: SamplePreset,
  index: number,
  gaMeasurementId?: string
): string {
  const pageUrl = `${SITE_URL}/ornek/${preset.id}`
  const imageUrl = `${SITE_URL}${PRESET_IMAGE_PREFIX}/${preset.id}.webp`
  const imageRelUrl = `${PRESET_IMAGE_PREFIX}/${preset.id}.webp`
  const pinImageUrl = `${SITE_URL}${PRESET_IMAGE_PREFIX}/${preset.id}-pin.webp`
  const pinDescription = buildPinDescription(preset)
  const rikaScript = convertToRikaScript(preset.input, { mode: preset.mode, removeHarakat: false })
  const isArabic = preset.mode === 'direct-arabic'
  const categorySlug = slugifyCategory(preset.category)
  const categoryPath = getGalleryPagePath(categorySlug, 1)

  const metaDescription = `${preset.title} — Türkçe yazılışı: "${preset.reading}". ${preset.note} Rik'a hattıyla yazılmış yüksek çözünürlüklü hat levhası, Arapça/Osmanlıca metni ve açıklaması.`
  const clippedDesc = clipMetaDescription(metaDescription)

  const prevPreset = SAMPLE_PRESETS[(index - 1 + SAMPLE_PRESETS.length) % SAMPLE_PRESETS.length]
  const nextPreset = SAMPLE_PRESETS[(index + 1) % SAMPLE_PRESETS.length]
  const sameCategory = SAMPLE_PRESETS.filter(
    (p) => p.category === preset.category && p.id !== preset.id
  ).slice(0, 3)

  const artworkCredit = ARTWORK_CREDIT
  const artworkCopyright = ARTWORK_COPYRIGHT
  const artworkLicenseUrl = ARTWORK_LICENSE_URL
  const keywordList = Array.from(
    new Set([
      preset.category,
      ...(preset.tags ?? []),
      ...(preset.source ? [preset.source] : []),
      "Rik'a Hat",
      isArabic ? 'Arapça Kaligrafi' : 'Osmanlıca',
      'Hat Sanatı',
      'rikapp.tr',
    ])
  )

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'VisualArtwork',
      '@id': pageUrl,
      name: preset.title,
      headline: `${preset.title} — Rik'a Hat Levhası`,
      alternateName: preset.reading,
      description: `${preset.reading} — ${preset.note}`,
      text: rikaScript,
      artMedium: "Rik'a Hat (Osmanlıca / Arapça Vektörel Kaligrafi)",
      artform: 'Calligraphy',
      artworkSurface: 'Aharlı Hat Kağıdı ve Klasik Tezhip Cetveli',
      inLanguage: isArabic ? ['ar', 'tr'] : ['ota', 'tr'],
      keywords: keywordList.join(', '),
      ...(preset.source ? { citation: preset.source } : {}),
      creditText: artworkCredit,
      copyrightNotice: artworkCopyright,
      license: artworkLicenseUrl,
      acquireLicensePage: `${SITE_URL}/`,
      image: {
        '@type': 'ImageObject',
        url: imageUrl,
        contentUrl: imageUrl,
        width: 1200,
        height: 630,
        encodingFormat: 'image/webp',
        caption: `${preset.title} — ${preset.reading}`,
        creditText: artworkCredit,
        copyrightNotice: artworkCopyright,
        license: artworkLicenseUrl,
        acquireLicensePage: `${SITE_URL}/`,
        creator: SCHEMA_ORGANIZATION,
      },
      url: pageUrl,
      creator: SCHEMA_ORGANIZATION,
      copyrightHolder: SCHEMA_ORGANIZATION,
      publisher: SCHEMA_ORGANIZATION,
      isPartOf: SCHEMA_WEBSITE_REF,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Örnek Görseller', item: `${SITE_URL}${GALLERY_PATH}` },
        { '@type': 'ListItem', position: 3, name: preset.category, item: `${SITE_URL}${categoryPath}` },
        { '@type': 'ListItem', position: 4, name: preset.title, item: pageUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `${preset.title} Türkçe yazılışı ve okunuşu nedir?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${preset.reading} — ${preset.note}`,
          },
        },
        {
          '@type': 'Question',
          name: `${preset.title} Rik'a hat levhası hangi formatlarda indirilebilir?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: "Bu Örneği Atölyede Düzenle butonuna tıklayarak kağıt dokusu, tezhip cetveli, mürekkep rengi ve alt yazı ayarlarını özelleştirebilir; 3x PNG, vektörel SVG, PDF veya kamış kalem yazılış animasyonlu MP4 olarak indirebilirsiniz.",
          },
        },
      ],
    },
  ]

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#1b1713" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <title>${escapeHtml(preset.title)} — Rik&#39;a Hat Levhası ve Okunuşu | Rik&#39;a Hat Atölyesi</title>
  <meta name="description" content="${escapeHtml(clippedDesc)}" />
  <meta name="keywords" content="${escapeHtml(keywordList.join(', '))}" />
  <meta name="author" content="rikapp.tr" />
  <meta name="copyright" content="${escapeHtml(artworkCopyright)}" />
  <link rel="canonical" href="${escapeHtml(pageUrl)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Rik'a Hat Atölyesi" />
  <meta property="og:locale" content="tr_TR" />
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta property="og:title" content="${escapeHtml(preset.title)} — Rik'a Hat Levhası" />
  <meta property="og:description" content="${escapeHtml(clippedDesc)}" />
  <meta property="og:image" content="${escapeHtml(imageUrl)}" />
  <meta property="og:image:type" content="image/webp" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(preset.title)} — ${escapeHtml(preset.reading)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(preset.title)} — Rik'a Hat Levhası" />
  <meta name="twitter:description" content="${escapeHtml(clippedDesc)}" />
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
${FAVICON_HEAD_LINKS}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Naskh+Arabic:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
${renderAnalyticsHeadHtml(gaMeasurementId)}
  <style>
    ${getBaseStyles()}
    .crumb {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.8125rem;
      color: #9e8e78;
      margin: 22px 0 14px;
    }
    .crumb a { text-decoration: none; }
    .crumb a:hover { color: #e9c983; }
    h1 {
      margin: 10px 0 18px;
      font-size: clamp(1.5rem, 3vw, 2.25rem);
      line-height: 1.25;
      color: #f6ebd6;
    }
    .hero-img-wrap {
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid #3d3328;
      background: #120f0c;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    }
    .hero-img-wrap img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 1200 / 630;
      object-fit: cover;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
      margin-top: 20px;
    }
    .field-label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #c69c53;
      font-weight: 700;
      margin: 0 0 8px;
    }
    .field-value-tr {
      margin: 0;
      font-size: 1.125rem;
      color: #f4ead9;
      font-weight: 500;
    }
    .field-value-ar {
      margin: 0;
      font-size: 1.85rem;
      line-height: 1.75;
      color: #fff6e6;
      text-align: right;
    }
    .field-value-note {
      margin: 0;
      font-size: 1rem;
      color: #d6c5ab;
    }
    .cta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }
    .share-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 14px;
      background: #1a1612;
      border: 1px solid #2b241d;
    }
    .share-strip-label {
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #a89982;
      margin-right: 4px;
    }
    .btn-share {
      padding: 6px 11px;
      border-radius: 9px;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-pinterest:hover {
      border-color: #e60023;
      color: #ffd9de;
    }
    .nav-prev-next {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
      margin-top: 24px;
      padding-top: 18px;
      border-top: 1px solid #2b241d;
    }
  </style>
</head>
<body>
  ${renderTopbar(true)}
  <main class="container">
    <nav class="crumb" aria-label="İçerik Haritası">
      <a href="/">Ana Sayfa</a>
      <span aria-hidden="true">/</span>
      <a href="${GALLERY_PATH}">Örnek Görseller</a>
      <span aria-hidden="true">/</span>
      <a href="${escapeHtml(categoryPath)}">${escapeHtml(preset.category)}</a>
      <span aria-hidden="true">/</span>
      <span style="color:#d6c5ab;">${escapeHtml(preset.title)}</span>
    </nav>

    <a class="pill" href="${escapeHtml(categoryPath)}">${escapeHtml(preset.category)} · ${isArabic ? 'Özgün Arapça Hat' : 'Türkçe → Osmanlıca Rik&#39;a'}</a>
    <h1>${escapeHtml(preset.title)}</h1>

    <figure style="margin:0;">
      <div class="hero-img-wrap">
        <img
          src="${escapeHtml(imageRelUrl)}"
          alt="${escapeHtml(preset.title)} — ${escapeHtml(preset.reading)} Rik'a Hat Levhası"
          width="1200"
          height="630"
          data-pin-url="${escapeHtml(pageUrl)}"
          data-pin-media="${escapeHtml(pinImageUrl)}"
          data-pin-description="${escapeHtml(pinDescription)}"
        />
      </div>
      <figcaption style="margin-top:8px;font-size:0.8125rem;color:#988872;text-align:center;">
        ${escapeHtml(preset.title)} — Aharlı kağıt üzerinde Klasik Rûmî tezhip çerçeveli Rik&#39;a hat levhası
      </figcaption>
    </figure>

    <section class="detail-grid" aria-label="Metin ve Açıklama Bilgileri">
      <div class="card">
        <h2 class="field-label">Türkçe Yazılışı / Okunuşu</h2>
        <p class="field-value-tr font-serif-display">${escapeHtml(preset.reading)}</p>
        ${
          !isArabic && preset.input.trim() !== preset.reading.trim()
            ? `<p style="margin:8px 0 0;font-size:0.8125rem;color:#9e8e78;">Kaynak girişi: ${escapeHtml(preset.input)}</p>`
            : ''
        }
      </div>

      <div class="card">
        <h2 class="field-label">${isArabic ? 'Arapça Asıl Metni' : 'Osmanlıca İmlâsı (Rik&#39;a)'}</h2>
        <p class="field-value-ar font-rika" dir="rtl" lang="${isArabic ? 'ar' : 'ota'}">${escapeHtml(rikaScript)}</p>
      </div>

      <div class="card">
        <h2 class="field-label">Açıklaması / Meâli</h2>
        <p class="field-value-note">${escapeHtml(preset.note)}</p>
      </div>

      <div class="card">
        <h2 class="field-label">Kaynak &amp; Levha Künyesi</h2>
        ${
          preset.source
            ? `<p style="margin:0 0 8px;font-size:0.95rem;color:#f3e6cf;font-weight:600;">${escapeHtml(preset.source)}</p>`
            : ''
        }
        <p style="margin:0;font-size:0.8125rem;color:#a89982;line-height:1.55;">
          Bu levha <strong>rikapp.tr</strong> (Rik&#39;a Hat Atölyesi) uygulamasında hazırlanmıştır.
        </p>
        ${
          preset.tags && preset.tags.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">${preset.tags
                .map(
                  (tag) =>
                    `<span style="font-size:0.72rem;padding:2px 8px;border-radius:999px;background:#161310;border:1px solid #302820;color:#cbbba2;">#${escapeHtml(tag)}</span>`
                )
                .join('')}</div>`
            : ''
        }
      </div>
    </section>

    <div class="cta-row">
      <a class="btn btn-primary" href="/?ornek=${escapeHtml(preset.id)}" data-track-cta="open_preset_in_atelier">Bu Örneği Atölyede Düzenle</a>
      <a class="btn" href="${escapeHtml(imageRelUrl)}" download="${escapeHtml(preset.id)}.webp" data-track-cta="download_preset_webp">Levha Görselini İndir (.webp)</a>
      <a class="btn" href="${escapeHtml(categoryPath)}">${escapeHtml(preset.category)} Kategorisi</a>
      ${isWallpaperPreset(preset.id) ? `<a class="btn" href="${escapeHtml(wallpaperDetailPath(preset.id))}">Telefon Duvar Kâğıdı</a>` : ''}
    </div>

    <div class="share-strip" aria-label="Sosyal Medyada Paylaş">
      <span class="share-strip-label">Paylaş:</span>
      <a
        class="btn btn-share btn-pinterest"
        href="${escapeHtml(`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(pageUrl)}&media=${encodeURIComponent(pinImageUrl)}&description=${encodeURIComponent(pinDescription)}`)}"
        data-pin-copy="${escapeHtml(pinDescription)}"
        data-track-share="pinterest"
        target="_blank"
        rel="noopener noreferrer"
      >Pinterest&#39;te Kaydet</a>
      <a
        class="btn btn-share"
        href="${escapeHtml(`https://wa.me/?text=${encodeURIComponent(`${preset.title} (${preset.reading}) — Rik'a Hat Levhası\n${pageUrl}`)}`)}"
        data-track-share="whatsapp"
        target="_blank"
        rel="noopener noreferrer"
      >WhatsApp</a>
      <a
        class="btn btn-share"
        href="${escapeHtml(`https://x.com/intent/tweet?text=${encodeURIComponent(`${preset.title} — ${preset.reading} | Rik'a Hat Atölyesi`)}&url=${encodeURIComponent(pageUrl)}`)}"
        data-track-share="x"
        target="_blank"
        rel="noopener noreferrer"
      >X (Twitter)</a>
      <a
        class="btn btn-share"
        href="${escapeHtml(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`)}"
        data-track-share="facebook"
        target="_blank"
        rel="noopener noreferrer"
      >Facebook</a>
      <button type="button" class="btn btn-share" data-copy-url="${escapeHtml(pageUrl)}" data-track-share="copy_link">Bağlantıyı Kopyala</button>
      <span id="pin-copy-hint" style="display:none;width:100%;font-size:0.75rem;color:#e9c983;margin-top:2px;">Açıklama panoya kopyalandı — Pinterest&#39;te açıklama alanına yapıştırabilirsiniz.</span>
    </div>

    <section class="card" style="margin-top:20px;" aria-label="Kullanım ve İndirme Seçenekleri">
      <h2 class="field-label" style="margin-bottom:6px;">Rik&#39;a Hat Levhası Hakkında</h2>
      <p style="margin:0;font-size:0.9rem;color:#c9b89f;">
        <strong style="color:#f3e6cf;">${escapeHtml(preset.title)}</strong> eseri Aref Ruqaa Ottoman tabanlı HarfBuzz OpenType Rik&#39;a motoruyla şekillendirilmiştir. Atölyede 20 farklı ebru ve aharlı kağıt dokusu, 10 tezhip cetveli, mürekkep rengi ve isteğe bağlı Türkçe alt yazı seçenekleriyle düzenleyip yüksek çözünürlüklü <strong style="color:#efe2cd;">PNG</strong>, vektörel <strong style="color:#efe2cd;">SVG</strong>, baskılık <strong style="color:#efe2cd;">PDF</strong> ve kamış kalem animasyonlu <strong style="color:#efe2cd;">MP4</strong> olarak kaydedebilirsiniz.
      </p>
    </section>

    <nav class="nav-prev-next" aria-label="Önceki ve Sonraki Örnekler">
      <a class="btn" href="/ornek/${escapeHtml(prevPreset.id)}">← ${escapeHtml(prevPreset.title)}</a>
      <a class="btn" href="/ornek/${escapeHtml(nextPreset.id)}">${escapeHtml(nextPreset.title)} →</a>
    </nav>

    <section style="margin-top:36px;" aria-label="Aynı Kategoriden Diğer Örnekler">
      <h2 style="font-size:1.125rem;color:#e7d5b5;margin:0 0 14px;">${escapeHtml(preset.category)} Kategorisinden Diğer Levhalar</h2>
      <div class="grid-3">
        ${sameCategory
          .map(
            (rel) => `
        <a class="square-card" href="/ornek/${escapeHtml(rel.id)}">
          <img loading="lazy" src="${escapeHtml(PRESET_IMAGE_PREFIX)}/${escapeHtml(rel.id)}-kare.webp" alt="${escapeHtml(rel.title)}" width="900" height="900" />
          <div class="square-card-body">
            <h3 class="square-card-title">${escapeHtml(rel.title)}</h3>
            <p class="square-card-reading font-serif-display">${escapeHtml(rel.reading)}</p>
          </div>
        </a>`
          )
          .join('')}
      </div>
    </section>
  </main>
  ${renderFooter()}
  <script defer src="/js/ornek-sayfa.js" data-preset-id="${escapeHtml(preset.id)}" data-preset-category="${escapeHtml(preset.category)}"></script>
</body>
</html>
`
}

function renderPagination(
  categorySlug: string | null,
  currentPage: number,
  totalPages: number
): string {
  if (totalPages <= 1) return ''

  const prevHref =
    currentPage > 1 ? getGalleryPagePath(categorySlug, currentPage - 1) : null
  const nextHref =
    currentPage < totalPages ? getGalleryPagePath(categorySlug, currentPage + 1) : null

  const pageLinks: string[] = []
  for (let p = 1; p <= totalPages; p++) {
    const href = getGalleryPagePath(categorySlug, p)
    const isActive = p === currentPage
    pageLinks.push(
      isActive
        ? `<span class="page-btn page-btn-active" aria-current="page">${p}</span>`
        : `<a class="page-btn" href="${escapeHtml(href)}">${p}</a>`
    )
  }

  return `
  <nav class="pagination" aria-label="Sayfalama">
    ${
      prevHref
        ? `<a class="page-btn" href="${escapeHtml(prevHref)}" rel="prev">← Önceki</a>`
        : `<span class="page-btn page-btn-disabled" aria-disabled="true">← Önceki</span>`
    }
    <div class="page-numbers">
      ${pageLinks.join('')}
    </div>
    ${
      nextHref
        ? `<a class="page-btn" href="${escapeHtml(nextHref)}" rel="next">Sonraki →</a>`
        : `<span class="page-btn page-btn-disabled" aria-disabled="true">Sonraki →</span>`
    }
  </nav>`
}

export function renderGalleryPageHtml(
  activeCategory: CategoryMeta | null = null,
  page = 1,
  gaMeasurementId?: string
): string {
  const allItems = activeCategory ? activeCategory.items : SAMPLE_PRESETS
  const totalPages = Math.max(1, Math.ceil(allItems.length / PAGE_SIZE))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const pageItems = allItems.slice(startIdx, startIdx + PAGE_SIZE)

  const relPath = getGalleryPagePath(activeCategory?.slug ?? null, safePage)
  const canonicalUrl = `${SITE_URL}${relPath}`
  const prevUrl =
    safePage > 1 ? `${SITE_URL}${getGalleryPagePath(activeCategory?.slug ?? null, safePage - 1)}` : null
  const nextUrl =
    safePage < totalPages
      ? `${SITE_URL}${getGalleryPagePath(activeCategory?.slug ?? null, safePage + 1)}`
      : null

  const firstItem = pageItems[0] ?? SAMPLE_PRESETS[0]
  const ogImageUrl = `${SITE_URL}${PRESET_IMAGE_PREFIX}/${firstItem.id}-kare.webp`

  const headingTitle = activeCategory
    ? `${activeCategory.name} Hat Levhaları`
    : "Örnek Rik'a Hat Levhaları Galerisi"

  const pageSuffix = safePage > 1 ? ` — Sayfa ${safePage}/${totalPages}` : ''
  const titleText = `${headingTitle} (${allItems.length} Eser)${pageSuffix} | Rik'a Hat Atölyesi`
  const description = activeCategory
    ? activeCategory.intro
    : `Rik'a Hat Atölyesi tarafından hazırlanan ${SAMPLE_PRESETS.length} adet Osmanlıca ve Arapça Rik'a hat levhası galerisi: dualar, ayetler, hadisler, tasavvuf sözleri ve atasözleri.`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': canonicalUrl,
    name: headingTitle,
    description,
    url: canonicalUrl,
    inLanguage: 'tr-TR',
    isPartOf: SCHEMA_WEBSITE_REF,
    publisher: SCHEMA_ORGANIZATION,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: pageItems.length,
      itemListElement: pageItems.map((p, idx) => ({
        '@type': 'ListItem',
        position: startIdx + idx + 1,
        url: `${SITE_URL}/ornek/${p.id}`,
        name: p.title,
        item: galleryArtworkLd(p),
      })),
    },
  }

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#1b1713" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <title>${escapeHtml(titleText)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="alternate" type="application/rss+xml" title="Rik&#39;a Hat Atölyesi — Pinterest RSS" href="${SITE_URL}/pinterest-feed.xml" />
  ${prevUrl ? `<link rel="prev" href="${escapeHtml(prevUrl)}" />` : ''}
  ${nextUrl ? `<link rel="next" href="${escapeHtml(nextUrl)}" />` : ''}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Rik'a Hat Atölyesi" />
  <meta property="og:locale" content="tr_TR" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(headingTitle)}${escapeHtml(pageSuffix)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
${FAVICON_HEAD_LINKS}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Naskh+Arabic:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
${renderAnalyticsHeadHtml(gaMeasurementId)}
  <style>
    ${getBaseStyles()}
    .hero {
      padding: 28px 0 20px;
      border-bottom: 1px solid #2b241d;
    }
    .crumb {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.8125rem;
      color: #9e8e78;
      margin-bottom: 10px;
    }
    .crumb a { text-decoration: none; }
    .crumb a:hover { color: #e9c983; }
    .hero h1 {
      margin: 10px 0 8px;
      font-size: clamp(1.6rem, 3vw, 2.3rem);
      color: #f6ebd6;
    }
    .cat-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 16px;
    }
    .cat-pill-active {
      background: #c69c53;
      color: #181310;
      border-color: #c69c53;
    }
    .cat-pill-active:hover {
      background: #d6ae65;
      border-color: #d6ae65;
    }
    .status-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 22px 0 16px;
      font-size: 0.8125rem;
      color: #9e8e78;
    }
    .pagination {
      margin-top: 30px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .page-numbers {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .page-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      height: 36px;
      padding: 0 12px;
      border-radius: 10px;
      font-size: 0.8125rem;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid #382f26;
      background: #1e1a15;
      color: #ded0ba;
      transition: border-color 0.15s, background 0.15s;
    }
    .page-btn:hover { border-color: #c69c53; background: #29221c; }
    .page-btn-active {
      background: #c69c53;
      color: #181310;
      border-color: #c69c53;
    }
    .page-btn-disabled {
      opacity: 0.35;
      pointer-events: none;
    }
  </style>
</head>
<body>
  ${renderTopbar(false)}
  <main class="container">
    <section class="hero">
      <nav class="crumb" aria-label="İçerik Haritası">
        <a href="/">Ana Sayfa</a>
        <span aria-hidden="true">/</span>
        ${
          activeCategory
            ? `<a href="${GALLERY_PATH}">Örnek Görseller</a><span aria-hidden="true">/</span><span style="color:#d6c5ab;">${escapeHtml(activeCategory.name)}</span>`
            : `<span style="color:#d6c5ab;">Örnek Görseller</span>`
        }
      </nav>

      <span class="pill">${allItems.length} Hazır Örnek · Sayfa ${safePage} / ${totalPages}</span>
      <h1>${escapeHtml(headingTitle)}</h1>
      <p style="margin:0;color:#b8a78f;max-width:760px;">
        ${escapeHtml(description)}
      </p>

      <div class="cat-pills" aria-label="Kategoriler">
        <a class="btn ${!activeCategory ? 'cat-pill-active' : ''}" href="${GALLERY_PATH}">
          Tümü (${SAMPLE_PRESETS.length})
        </a>
        ${CATEGORY_LIST.map((cat) => {
          const isCurrent = activeCategory?.slug === cat.slug
          return `<a class="btn ${isCurrent ? 'cat-pill-active' : ''}" href="${escapeHtml(getGalleryPagePath(cat.slug, 1))}">${escapeHtml(cat.name)} (${cat.items.length})</a>`
        }).join('')}
      </div>
    </section>

    <div class="status-row">
      <span>
        ${startIdx + 1}–${startIdx + pageItems.length} / ${allItems.length} levha gösteriliyor
      </span>
      <span>Sayfa ${safePage} / ${totalPages}</span>
    </div>

    <div class="grid-3">
      ${pageItems
        .map(
          (p) => `
      <a class="square-card" href="/ornek/${escapeHtml(p.id)}">
        <img loading="lazy" src="${escapeHtml(PRESET_IMAGE_PREFIX)}/${escapeHtml(p.id)}-kare.webp" alt="${escapeHtml(p.title)} — ${escapeHtml(p.reading)}" width="900" height="900" />
        <div class="square-card-body">
          <h2 class="square-card-title">${escapeHtml(p.title)}</h2>
          <p class="square-card-reading font-serif-display">${escapeHtml(p.reading)}</p>
          <p class="square-card-note">${escapeHtml(p.note)}</p>
        </div>
      </a>`
        )
        .join('')}
    </div>

    ${renderPagination(activeCategory?.slug ?? null, safePage, totalPages)}
  </main>
  ${renderFooter()}
</body>
</html>
`
}

export function renderPinterestFeedXml(): string {
  const baseEpochMs = Date.UTC(2026, 11, 2, 0, 0, 0)
  const lastBuildDate = new Date(baseEpochMs).toUTCString()

  const items = SAMPLE_PRESETS.map((preset, idx) => {
    const pageUrl = `${SITE_URL}/ornek/${preset.id}`
    const pinImageUrl = `${SITE_URL}${PRESET_IMAGE_PREFIX}/${preset.id}-pin.webp`
    const pubDate = new Date(baseEpochMs - idx * 3600_000).toUTCString()
    const desc = buildPinDescription(preset)

    return `  <item>
    <title>${escapeXml(`${preset.title} — Rik'a Hat Levhası`)}</title>
    <link>${escapeXml(pageUrl)}</link>
    <guid isPermaLink="true">${escapeXml(pageUrl)}</guid>
    <pubDate>${escapeXml(pubDate)}</pubDate>
    <category>${escapeXml(preset.category)}</category>
    <description>${escapeXml(desc)}</description>
    <enclosure url="${escapeXml(pinImageUrl)}" length="250000" type="image/webp" />
    <media:content url="${escapeXml(pinImageUrl)}" medium="image" type="image/webp" width="1000" height="1500">
      <media:title type="plain">${escapeXml(preset.title)}</media:title>
      <media:description type="plain">${escapeXml(desc)}</media:description>
      <media:credit role="author">rikapp.tr</media:credit>
      <media:copyright url="${SITE_URL}/LICENSE.txt">rikapp.tr — Bu levha Rik&#39;a Hat Atölyesi uygulamasında hazırlanmıştır.</media:copyright>
    </media:content>
  </item>`
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapeXml("Rik'a Hat Atölyesi — Hazır Örnek Levhalar")}</title>
  <link>${SITE_URL}${GALLERY_PATH}</link>
  <atom:link href="${SITE_URL}/pinterest-feed.xml" rel="self" type="application/rss+xml" />
  <description>${escapeXml(`Osmanlıca imlâ ve Arapça Rik'a hattıyla hazırlanmış ${SAMPLE_PRESETS.length} seçkin hat levhası: dualar, salavatlar, ayetler, hadisler, tasavvuf, edebî ve Risale-i Nur sözleri.`)}</description>
  <language>tr</language>
  <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
  <image>
    <url>${SITE_URL}/pwa-512x512.png</url>
    <title>${escapeXml("Rik'a Hat Atölyesi")}</title>
    <link>${SITE_URL}/</link>
  </image>
${items}
</channel>
</rss>
`
}

interface SitemapImage {
  loc: string
  title?: string
  caption?: string
}

interface SitemapEntry {
  path: string
  changefreq: 'weekly' | 'monthly'
  priority: string
  images: SitemapImage[]
  /** Sayfanın içeriğini belirleyen veri; değişince lastmod güncellenir. Yoksa lastmod yazılmaz. */
  content?: unknown
}

function getSitemapEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = [{ path: '/', changefreq: 'weekly', priority: '1.0', images: [] }]

  const galleryImages = (items: SamplePreset[]): SitemapImage[] =>
    items.map((p) => ({ loc: `${SITE_URL}${PRESET_IMAGE_PREFIX}/${p.id}-kare.webp` }))

  const allGalleryPages = Math.max(1, Math.ceil(SAMPLE_PRESETS.length / PAGE_SIZE))
  for (let p = 1; p <= allGalleryPages; p++) {
    const items = SAMPLE_PRESETS.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE)
    entries.push({
      path: getGalleryPagePath(null, p),
      changefreq: 'weekly',
      priority: p === 1 ? '0.9' : '0.7',
      images: galleryImages(items),
      content: { total: SAMPLE_PRESETS.length, items },
    })
  }

  for (const cat of CATEGORY_LIST) {
    for (let p = 1; p <= cat.totalPages; p++) {
      const items = cat.items.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE)
      entries.push({
        path: getGalleryPagePath(cat.slug, p),
        changefreq: 'weekly',
        priority: p === 1 ? '0.85' : '0.7',
        images: galleryImages(items),
        content: { intro: cat.intro, total: cat.items.length, items },
      })
    }
  }

  for (const preset of SAMPLE_PRESETS) {
    entries.push({
      path: `/ornek/${preset.id}`,
      changefreq: 'monthly',
      priority: '0.8',
      images: [
        {
          loc: `${SITE_URL}${PRESET_IMAGE_PREFIX}/${preset.id}.webp`,
          title: `${preset.title} — Rik'a Hat Levhası`,
          caption: `${preset.reading} — ${preset.note}`,
        },
      ],
      content: preset,
    })
  }

  const wallpaperImage = (id: string, theme: WallpaperThemeId, small: boolean) =>
    `${SITE_URL}${PRESET_IMAGE_PREFIX}/${wallpaperFileName(id, theme, small)}`

  for (const wpPath of getWallpaperPaths()) {
    const listing = getWallpaperListing(wpPath)
    if (listing) {
      // Galeri, renk ve konu sayfaları: sayfadaki küçük kart görselleri
      const cards = listing.items.map((p, i) => ({ id: p.id, title: p.title, theme: listing.themeAt(i).id }))
      entries.push({
        path: wpPath,
        changefreq: 'monthly',
        priority: wpPath === WALLPAPER_GALLERY_PATH ? '0.8' : '0.7',
        images: cards.map((c) => ({ loc: wallpaperImage(c.id, c.theme, true) })),
        content: { cards, themes: WALLPAPER_THEMES },
      })
      continue
    }
    const preset = WALLPAPER_PRESETS.find((p) => wallpaperDetailPath(p.id) === wpPath)
    if (!preset) continue
    // Levha sayfası: her rengin indirilen tam boy görseli
    entries.push({
      path: wpPath,
      changefreq: 'monthly',
      priority: '0.6',
      images: WALLPAPER_THEMES.map((t) => ({
        loc: wallpaperImage(preset.id, t.id, false),
        title: `${preset.title} — Telefon Duvar Kâğıdı (${t.name})`,
      })),
      content: { preset, text: wallpaperRikaText(preset), themes: WALLPAPER_THEMES },
    })
  }

  return entries
}

function fingerprint(content: unknown): string {
  return createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0, 16)
}

export interface SitemapLastmodRecord {
  hash: string
  date: string
}

export type SitemapLastmodManifest = Record<string, SitemapLastmodRecord>

/**
 * Kayıtlı lastmod tarihlerini güncel içerikle karşılaştırır: içeriği değişmeyen sayfa eski tarihini
 * korur, yeni ya da değişen sayfa `today` alır. `pnpm sitemap:lastmod` bu sonucu dosyaya yazar.
 */
export function buildSitemapLastmodManifest(
  previous: SitemapLastmodManifest,
  today: string
): SitemapLastmodManifest {
  const next: SitemapLastmodManifest = {}
  for (const entry of getSitemapEntries()) {
    if (entry.content === undefined) continue
    const hash = fingerprint(entry.content)
    const prev = previous[entry.path]
    next[entry.path] = prev && prev.hash === hash ? prev : { hash, date: today }
  }
  return next
}

function renderSitemapImage(image: SitemapImage): string {
  return `
    <image:image>
      <image:loc>${escapeXml(image.loc)}</image:loc>${image.title ? `
      <image:title>${escapeXml(image.title)}</image:title>` : ''}${image.caption ? `
      <image:caption>${escapeXml(image.caption)}</image:caption>` : ''}
    </image:image>`
}

export function renderSitemapXml(manifest: SitemapLastmodManifest = SITEMAP_LASTMOD): string {
  const today = new Date().toISOString().slice(0, 10)
  const urls = getSitemapEntries().map((entry) => {
    let lastmod = ''
    if (entry.content !== undefined) {
      // Kayıt güncel değilse (sitemap:lastmod çalıştırılmamış) sayfa değişmiş sayılır
      const record = manifest[entry.path]
      const date = record && record.hash === fingerprint(entry.content) ? record.date : today
      lastmod = `
    <lastmod>${date}</lastmod>`
    }
    return `  <url>
    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>${lastmod}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>${entry.images.map(renderSitemapImage).join('')}
  </url>`
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`
}

export function renderRobotsTxt(): string {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`
}

export function renderArdManifestJson(): string {
  const manifest = {
    specVersion: '0.91',
    host: {
      displayName: RIKA_BRAND_NAME,
      identifier: 'rikapp.tr',
    },
    entries: [
      {
        identifier: 'urn:air:rikapp.tr:content:atelier',
        displayName: "Rik'a Hat Atölyesi",
        type: 'text/html',
        url: `${SITE_URL}/`,
        description:
          "Türkçe (Osmanlıca İmlâ) ve Arapça metinleri HarfBuzz OpenType motoruyla Rik'a hattına dönüştüren, kamış kalem animasyonlu vektörel hat levhası uygulaması.",
        representativeQueries: [
          "Türkçe metni Osmanlıca Rik'a hattına çevir",
          'Besmele hat levhası PNG SVG PDF indir',
          'Kamış kalem hat animasyonu oluştur',
        ],
        trustManifest: {
          identity: SITE_URL,
          identityType: 'https',
        },
      },
      {
        identifier: 'urn:air:rikapp.tr:content:gallery',
        displayName: "Örnek Rik'a Hat Levhaları Galerisi",
        type: 'text/html',
        url: `${SITE_URL}${GALLERY_PATH}`,
        description: `${SAMPLE_PRESETS.length} hazır Osmanlıca ve Arapça Rik'a hat levhası galerisi (dualar, salavatlar, ayetler, hadisler, tasavvuf, edebî ve Risale-i Nur sözleri).`,
        representativeQueries: [
          "Osmanlıca hazır hat levhaları örnekleri",
          "Arapça dua ve ayet Rik'a hat galerisi",
          'Hazır hat yazıları ve Türkçe okunuşları',
        ],
        trustManifest: {
          identity: SITE_URL,
          identityType: 'https',
        },
      },
      {
        identifier: 'urn:air:rikapp.tr:content:llms-full',
        displayName: "Rik'a Hat Atölyesi Tam Eser Kataloğu (LLMs Full)",
        type: 'text/markdown',
        url: `${SITE_URL}/llms-full.txt`,
        description: `${SAMPLE_PRESETS.length} hazır Rik'a hat levhasının Türkçe okunuş, Osmanlıca/Arapça metin, açıklama, kaynak/müellif, konu etiketleri ve görsel bağlantılarını içeren tam Markdown kataloğu.`,
        representativeQueries: [
          `${SAMPLE_PRESETS.length} Rik'a hat örneğinin tam listesi ve mealleri`,
          'Osmanlıca hat sözlerinin Türkçe okunuş kataloğu',
        ],
        trustManifest: {
          identity: SITE_URL,
          identityType: 'https',
        },
      },
    ],
  }
  return JSON.stringify(manifest, null, 2) + '\n'
}

export function renderLlmsTxt(): string {
  const categoryLinks = CATEGORY_LIST.map((cat) => {
    return `- [${cat.name} (${cat.items.length} örnek)](${SITE_URL}${getGalleryPagePath(cat.slug, 1)})`
  }).join('\n')

  const featuredLinks = SAMPLE_PRESETS.slice(0, 15)
    .map((p) => `- [${p.title}](${SITE_URL}/ornek/${p.id}): ${p.reading} — ${p.note}`)
    .join('\n')

  const wallpaperThemeLinks = WALLPAPER_THEMES.map(
    (t) => `- [${t.name}](${SITE_URL}${wallpaperThemePath(t.id)})`,
  ).join('\n')
  const wallpaperTopicLinks = WALLPAPER_TOPICS.map(
    (t) => `- [${t.name} (${t.items.length} levha)](${SITE_URL}${wallpaperTopicPath(t.slug)})`,
  ).join('\n')

  return `# Rik'a Hat Atölyesi

> Türkçe (Osmanlıca İmlâ) ve Arapça metinleri HarfBuzz OpenType motoruyla gerçek Rik'a hattına dönüştüren, kamış kalem animasyonlu, geleneksel ebru kağıtlı ve tezhip çerçeveli vektörel hat levhası stüdyosu.

- Ana Uygulama: ${SITE_URL}/
- Örnek Levha Galerisi (${SAMPLE_PRESETS.length} eser): ${SITE_URL}${GALLERY_PATH}
- Hat Yazılı Telefon Duvar Kâğıtları (${WALLPAPER_PRESETS.length} levha, ${WALLPAPER_PRESETS.length * WALLPAPER_THEMES.length} görsel): ${SITE_URL}${WALLPAPER_GALLERY_PATH}
- Tam Katalog (LLM Full): ${SITE_URL}/llms-full.txt
- Site Haritası: ${SITE_URL}/sitemap.xml

## Özellikler
- Türkçe metinleri Osmanlı Türkçesi alfabesine dönüştürme ve doğrudan Arapça metin desteği
- Aref Ruqaa Ottoman tabanlı HarfBuzz OpenType Rik'a kaligrafisi ve harf müdahalesi klavyesi
- 20 kağıt ve geleneksel ebru dokusu, 10 tezhip cetveli ve çerçeve stili, özelleştirilebilir mürekkep
- Hat altına Türkçe okunuş/metin ekleme (renk, 3 kademe boyut ve tek satıra sığdırma)
- Yüksek çözünürlüklü PNG (300 DPI), vektörel SVG, baskılık PDF ve kamış kalem yazılış animasyonlu MP4 dışa aktarım
- Çıktılara XMP/IPTC ve rikapp.tr dijital eser künyesi gömme; indirilen PNG, SVG, PDF, MP4 ve WebP dosyalarından tasarımı geri yükleme

## Örnek Kategorileri
${categoryLinks}

## Telefon Duvar Kâğıdı Renkleri
${wallpaperThemeLinks}

## Telefon Duvar Kâğıdı Konuları
${wallpaperTopicLinks}

## Seçme Örnek Levhalar
${featuredLinks}
`
}

export function renderLlmsFullTxt(): string {
  const sections = CATEGORY_LIST.map((cat) => {
    const lines = cat.items.map((p) => {
      const rika = convertToRikaScript(p.input, { mode: p.mode, removeHarakat: false })
      return [
        `### ${p.title}`,
        `- Sayfa: ${SITE_URL}/ornek/${p.id}`,
        `- Görsel (Geniş): ${SITE_URL}${PRESET_IMAGE_PREFIX}/${p.id}.webp`,
        `- Önizleme (Kare): ${SITE_URL}${PRESET_IMAGE_PREFIX}/${p.id}-kare.webp`,
        `- Atölyede Aç: ${SITE_URL}/?ornek=${p.id}`,
        `- Türkçe Yazılışı / Okunuşu: ${p.reading}`,
        `- Osmanlıca / Arapça Metin: ${rika}`,
        `- Açıklama / Meâl: ${p.note}`,
        ...(p.source ? [`- Kaynak / Müellif: ${p.source}`] : []),
        ...(p.tags && p.tags.length > 0 ? [`- Etiketler: ${p.tags.join(', ')}`] : []),
      ].join('\n')
    })
    return `## ${cat.name} (${cat.items.length}) — ${SITE_URL}${getGalleryPagePath(cat.slug, 1)}\n\n${lines.join('\n\n')}`
  }).join('\n\n')

  const wallpaperEntries = WALLPAPER_PRESETS.map((p) =>
    [
      `### ${p.title}`,
      `- Sayfa: ${SITE_URL}${wallpaperDetailPath(p.id)}`,
      `- Kategori: ${p.category}`,
      `- Türkçe Yazılışı / Okunuşu: ${p.reading}`,
      `- Osmanlıca / Arapça Metin: ${wallpaperRikaText(p).replace(/\s+/g, ' ')}`,
      ...WALLPAPER_THEMES.map(
        (t) => `- ${t.name} (1440×3120 WebP): ${SITE_URL}${PRESET_IMAGE_PREFIX}/${wallpaperFileName(p.id, t.id)}`,
      ),
    ].join('\n'),
  ).join('\n\n')
  const wallpaperSection = `## Telefon Duvar Kâğıtları (${WALLPAPER_PRESETS.length} levha × ${WALLPAPER_THEMES.length} renk) — ${SITE_URL}${WALLPAPER_GALLERY_PATH}

> Seçilmiş kısa levhaların telefon kilit ekranına göre hazırlanmış 1440×3120 WebP duvar kâğıtları. Kişisel kullanım için ücretsiz indirilir; her renk atölyede açılıp düzenlenebilir.

- Renkler: ${WALLPAPER_THEMES.map((t) => `${t.name} (${SITE_URL}${wallpaperThemePath(t.id)})`).join(', ')}

${wallpaperEntries}`

  return `# Rik'a Hat Atölyesi — Tam Eser Kataloğu (${SAMPLE_PRESETS.length} Hazır Örnek)

> ${SITE_URL} üzerinde yer alan tüm hazır Rik'a hat levhalarının Türkçe yazılış/okunuş, Osmanlıca/Arapça metin, açıklama, kaynak/müellif, konu etiketleri ve görsel bağlantıları. Tüm levhalar rikapp.tr (Rik'a Hat Atölyesi) uygulamasında hazırlanmıştır.

- Ana Sayfa: ${SITE_URL}/
- Örnek Galerisi: ${SITE_URL}${GALLERY_PATH}
- Telefon Duvar Kâğıtları: ${SITE_URL}${WALLPAPER_GALLERY_PATH}
- Site Haritası: ${SITE_URL}/sitemap.xml

${sections}

${wallpaperSection}
`
}

export function writeHtmlRoute(outDir: string, routePath: string, html: string): void {
  const relPath = routePath.replace(/^\/+/, '').replace(/\/+$/, '') || 'index'
  const filePath = path.join(outDir, `${relPath}.html`)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, html, 'utf8')
}

export function renderNotFoundPageHtml(gaMeasurementId?: string): string {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#1b1713" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Sayfa Bulunamadı (404) | Rik&#39;a Hat Atölyesi</title>
${FAVICON_HEAD_LINKS}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
${renderAnalyticsHeadHtml(gaMeasurementId)}
  <style>
    ${getBaseStyles()}
  </style>
</head>
<body>
  ${renderTopbar(true, true)}
  <main class="error-main">
    <section class="error-card" aria-labelledby="error-heading">
      <span class="pill">404 · Sayfa Bulunamadı</span>
      <h1 id="error-heading" class="error-code">Aradığınız Sayfa Bulunamadı</h1>
      <p class="error-desc">
        Ulaşmaya çalıştığınız sayfa veya hat levhası kaldırılmış, bağlantısı değişmiş ya da hiç var olmamış olabilir.
      </p>
      <div class="error-actions">
        <a class="btn btn-primary" href="/">Ana Sayfaya Dön</a>
        <a class="btn" href="${GALLERY_PATH}">Örnek Levhaları İncele</a>
      </div>
    </section>
  </main>
  ${renderHomeStyleFooter()}
</body>
</html>`
}

export function generateSeoDistAssets(
  outDir: string,
  options?: { gaMeasurementId?: string }
): void {
  const gaId = options?.gaMeasurementId
  // Ana galeri sayfaları (/ornekler ve /ornekler/sayfa/2..N)
  const totalGalleryPages = Math.max(1, Math.ceil(SAMPLE_PRESETS.length / PAGE_SIZE))
  for (let p = 1; p <= totalGalleryPages; p++) {
    writeHtmlRoute(outDir, getGalleryPagePath(null, p), renderGalleryPageHtml(null, p, gaId))
  }

  // Her kategori için ayrı sayfalar (/ornekler/kategori/<slug> ve /sayfa/2..N)
  for (const cat of CATEGORY_LIST) {
    for (let p = 1; p <= cat.totalPages; p++) {
      writeHtmlRoute(outDir, getGalleryPagePath(cat.slug, p), renderGalleryPageHtml(cat, p, gaId))
    }
  }

  // Her preset için ayrı SEO detay sayfası (/ornek/<id>)
  SAMPLE_PRESETS.forEach((preset, idx) => {
    writeHtmlRoute(outDir, `/ornek/${preset.id}`, renderPresetDetailHtml(preset, idx, gaId))
  })

  // 404 hata sayfası (Vercel / statik sunucu fallback)
  fs.writeFileSync(path.join(outDir, '404.html'), renderNotFoundPageHtml(gaId), 'utf8')

  // Pinterest RSS Beslemesi (/pinterest-feed.xml), sitemap.xml, robots.txt, llms.txt, llms-full.txt, .well-known/ard.json
  fs.writeFileSync(path.join(outDir, 'pinterest-feed.xml'), renderPinterestFeedXml(), 'utf8')
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), renderSitemapXml(), 'utf8')
  fs.writeFileSync(path.join(outDir, 'robots.txt'), renderRobotsTxt(), 'utf8')
  fs.writeFileSync(path.join(outDir, 'llms.txt'), renderLlmsTxt(), 'utf8')
  fs.writeFileSync(path.join(outDir, 'llms-full.txt'), renderLlmsFullTxt(), 'utf8')
  const wellKnownDir = path.join(outDir, '.well-known')
  fs.mkdirSync(wellKnownDir, { recursive: true })
  fs.writeFileSync(path.join(wellKnownDir, 'ard.json'), renderArdManifestJson(), 'utf8')
}
