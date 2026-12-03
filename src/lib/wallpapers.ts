/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Telefon duvar kâğıdı seçkisi ve temaları. Görsel üretici (tarayıcı), seoGenerator ve
 * onun üzerinden vite.config.ts (Node) içe aktarır; bu yüzden üst düzeyde DOM erişimi
 * yoktur ve seoGenerator'a bağımlı değildir (bağımlılık tek yönlüdür).
 */
import { DEFAULT_ATELIER_STATE } from './atelierState'
import type { LevhaSnapshot } from './history'
import { convertToRikaScript } from './ottomanEngine'
import type { PaperStyleId } from './paperTextures'
import { SAMPLE_PRESETS, type PresetCategory, type SamplePreset } from './presets'
import { buildShareableDesignUrl, sanitizeLevhaSnapshot } from './shareLink'

export const WALLPAPER_GALLERY_PATH = '/duvar-kagitlari'
export const WALLPAPER_PEN_NIB_MM = 5

export type WallpaperThemeId = 'aharli' | 'siyah' | 'lacivert' | 'zumrut' | 'ebru-gece'

export interface WallpaperTheme {
  id: WallpaperThemeId
  name: string
  paperStyle: PaperStyleId
  paperColor?: string
  inkColor: string
  intro: string
}

export const WALLPAPER_THEMES: WallpaperTheme[] = [
  {
    id: 'aharli',
    name: 'Aharlı',
    paperStyle: 'aharli',
    inkColor: '#181310',
    intro:
      "Aharlı kâğıdın sıcak fildişi zemini üzerine is mürekkebiyle yazılmış Rik'a hat duvar kâğıtları. Açık temayı sevenler için sade, klasik bir kilit ekranı.",
  },
  {
    id: 'siyah',
    name: 'Siyah & Altın',
    paperStyle: 'duz-renk',
    paperColor: '#161310',
    inkColor: '#d4af53',
    intro:
      "Mat siyah zemin üzerine altın mürekkeple yazılmış Rik'a hat duvar kâğıtları. Koyu temalı telefonlarda saat ve bildirimler rahat okunur.",
  },
  {
    id: 'lacivert',
    name: 'Gece Lâciverdi',
    paperStyle: 'duz-renk',
    paperColor: '#131d2e',
    inkColor: '#d4af53',
    intro:
      "Gece lâciverdi zemin üzerine altın mürekkepli Rik'a hat duvar kâğıtları. Siyaha göre daha yumuşak, gece kullanımına uygun koyu bir zemin.",
  },
  {
    id: 'zumrut',
    name: 'Zümrüt & Zer',
    paperStyle: 'zumrut-zer',
    inkColor: '#e7c675',
    intro:
      "Dergâh zümrüdü zemine altın serpme dokusuyla hazırlanmış Rik'a hat duvar kâğıtları. Dua, âyet ve zikir levhalarına yakışan derin yeşil.",
  },
  {
    id: 'ebru-gece',
    name: 'Lâcivert Ebru',
    paperStyle: 'ebru-gece',
    inkColor: '#e5c16c',
    intro:
      "Lâcivert battal ebru ve altın varak serpmeli zemin üzerine yazılmış Rik'a hat duvar kâğıtları. Geleneksel ebru dokusunu ekrana taşır.",
  },
]

const IDS_BY_CATEGORY: [PresetCategory, string, string[]][] = [
  [
    'Dualar & Salavatlar',
    'dualar-salavatlar',
    [
      'besmele',
      'rabbi-yessir',
      'kelime-i-tevhid',
      'hasbunallah',
      'estagfirullah',
      'rabbi-zidni',
      'ya-hayyu-ya-kayyum',
      'rabbi-ishrah',
      'allahumme-barik',
    ],
  ],
  [
    'Klasik Levhalar',
    'klasik-levhalar',
    [
      'bu-da-gecer',
      'edeb-ya-hu',
      'hos-gor-ya-hu',
      'hic',
      'tevekkeltu',
      'masallah',
      'subhanallah-levha',
      'elhamdulillah-levha',
      'allahu-ekber',
      'huvel-baki',
      'allah-celle-celaluhu',
      'muhammed-resulullah',
      'haza-min-fadli-rabbi',
      'es-sabru-miftah',
    ],
  ],
  [
    'Ayet & Hadisler',
    'ayet-hadisler',
    [
      'insirah',
      'rad-28',
      'bakara-153',
      'ali-imran-139',
      'ibrahim-7',
      'zumer-53',
      'talak-3',
      'hadis-tebessum',
    ],
  ],
  [
    'Tasavvuf & Divan',
    'tasavvuf-divan',
    ['mevlana-gel', 'mevlana-hamdim', 'haci-bektas-incitme', 'yunus-yaratilan'],
  ],
  ['Osmanlıca Edebi', 'osmanlica-edebi', ['gonul-ferman', 'vakit-nakittir', 'sadik-dost-kitap']],
  ['Risale-i Nur', 'risale-i-nur', ['risale-kalp-ayna', 'risale-kul-olan']],
]

export const WALLPAPER_IDS: string[] = IDS_BY_CATEGORY.flatMap(([, , ids]) => ids)

const PRESET_BY_ID = new Map(SAMPLE_PRESETS.map((p) => [p.id, p]))

export const WALLPAPER_PRESETS: SamplePreset[] = WALLPAPER_IDS.flatMap((id) => {
  const preset = PRESET_BY_ID.get(id)
  return preset ? [preset] : []
})

export interface WallpaperTopic {
  slug: string
  name: PresetCategory
  items: SamplePreset[]
}

/** Yalnızca en az 4 levhalı konular koleksiyon sayfası alır. */
export const WALLPAPER_TOPICS: WallpaperTopic[] = IDS_BY_CATEGORY.map(([name, slug, ids]) => ({
  slug,
  name,
  items: ids.flatMap((id) => {
    const preset = PRESET_BY_ID.get(id)
    return preset ? [preset] : []
  }),
})).filter((t) => t.items.length >= 4)

const WALLPAPER_ID_SET = new Set(WALLPAPER_IDS)

export function isWallpaperPreset(id: string): boolean {
  return WALLPAPER_ID_SET.has(id)
}

export function wallpaperFileName(id: string, theme: WallpaperThemeId, small = false): string {
  return `${id}-duvar-kagidi-${theme}${small ? '-kucuk' : ''}.webp`
}

export function wallpaperDetailPath(id: string): string {
  return `/duvar-kagidi/${id}`
}

export function wallpaperThemePath(theme: WallpaperThemeId): string {
  return `${WALLPAPER_GALLERY_PATH}/renk/${theme}`
}

export function wallpaperTopicPath(slug: string): string {
  return `${WALLPAPER_GALLERY_PATH}/tema/${slug}`
}

/** Galeri, 5 renk, 4 konu ve 40 levha sayfası: 50 yol, galeri ilk. */
export function getWallpaperPaths(): string[] {
  return [
    WALLPAPER_GALLERY_PATH,
    ...WALLPAPER_THEMES.map((t) => wallpaperThemePath(t.id)),
    ...WALLPAPER_TOPICS.map((t) => wallpaperTopicPath(t.slug)),
    ...WALLPAPER_IDS.map(wallpaperDetailPath),
  ]
}

/** Konu kartlarında ve levha önizlemesinde kullanılan renk (siyah). */
export const WALLPAPER_PREVIEW_THEME = WALLPAPER_THEMES[1]

/** Galeri kartları temaları sırayla gösterir; böylece siyah renk sayfasından ayrılır. */
export const wallpaperGalleryCardTheme = (index: number): WallpaperTheme =>
  WALLPAPER_THEMES[index % WALLPAPER_THEMES.length]

export interface WallpaperListing {
  items: SamplePreset[]
  themeAt: (index: number) => WallpaperTheme
}

/** Galeri, renk ve konu sayfalarındaki kartlar ve renkleri; levha sayfası veya bilinmeyen yol için null. */
export function getWallpaperListing(routePath: string): WallpaperListing | null {
  if (routePath === WALLPAPER_GALLERY_PATH) return { items: WALLPAPER_PRESETS, themeAt: wallpaperGalleryCardTheme }
  const theme = WALLPAPER_THEMES.find((t) => wallpaperThemePath(t.id) === routePath)
  if (theme) return { items: WALLPAPER_PRESETS, themeAt: () => theme }
  const topic = WALLPAPER_TOPICS.find((t) => wallpaperTopicPath(t.slug) === routePath)
  if (topic) return { items: topic.items, themeAt: () => WALLPAPER_PREVIEW_THEME }
  return null
}

/**
 * Satır sonu yoksa metni 1-4 satıra en dengeli biçimde böler (en uzun satır en kısa olacak
 * şekilde); satır sayısını, motorun sığdıracağı tahmini punto en yüksek olacak biçimde seçer.
 * Satır sonu varsa yalnızca satırları kırpar ve boş olanları atar.
 */
export function balanceWallpaperLines(text: string): string {
  if (/\n/.test(text)) {
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n')
  }
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length <= 1) return words.join('')
  const len = (from: number, to: number) => words.slice(from, to).join(' ').length
  let best: { score: number; lines: string[] } | null = null
  for (let lineCount = 1; lineCount <= Math.min(4, words.length); lineCount++) {
    let part: { longest: number; cuts: number[] } | null = null
    const walk = (start: number, remaining: number, cuts: number[], longest: number) => {
      if (remaining === 1) {
        const l = Math.max(longest, len(start, words.length))
        if (!part || l < part.longest) part = { longest: l, cuts: [...cuts] }
        return
      }
      for (let end = start + 1; end <= words.length - (remaining - 1); end++) {
        walk(end, remaining - 1, [...cuts, end], Math.max(longest, len(start, end)))
      }
    }
    walk(0, lineCount, [], 0)
    const found = part as { longest: number; cuts: number[] } | null
    if (!found) continue
    const score = Math.min(840 / (found.longest * 0.3), 1060 / (lineCount * 1.72), 320)
    if (!best || score > best.score) {
      const bounds = [0, ...found.cuts, words.length]
      const lines = bounds.slice(0, -1).map((b, i) => words.slice(b, bounds[i + 1]).join(' '))
      best = { score, lines }
    }
  }
  return (best as { lines: string[] } | null)?.lines.join('\n') ?? words.join(' ')
}

/**
 * Satır başına kelime sayısı (dönüşmüş metnin kelimeleri). Satırlar ibarenin anlamına göre
 * bölünür: örneğin tevhid'de "الله محمد" aynı satıra düşmemelidir.
 */
export const WALLPAPER_LINE_WORD_COUNTS: Readonly<Record<string, readonly number[]>> = {
  'rabbi-yessir': [2, 2, 3],
  'kelime-i-tevhid': [4, 3],
  estagfirullah: [3, 2],
  'rabbi-ishrah': [4, 3],
  'allahumme-barik': [3, 2],
  'bu-da-gecer': [3, 2],
  'allah-celle-celaluhu': [1, 2],
  'bakara-153': [2, 2],
  'talak-3': [4, 2],
  'hadis-tebessum': [1, 3, 1],
  'mevlana-gel': [3, 2],
  'mevlana-hamdim': [1, 1, 1],
  'haci-bektas-incitme': [2, 1],
  'risale-kalp-ayna': [1, 3],
}

/**
 * Duvar kâğıdına yazılan Osmanlıca metin. Dönüşüm satırlamadan önce yapılır; aksi hâlde
 * OTTOMAN_PHRASES kalıpları satır sonunda bölünüp tanınmaz.
 */
export function wallpaperRikaText(preset: SamplePreset): string {
  const text = convertToRikaScript(preset.input, { mode: preset.mode, removeHarakat: false })
  const counts = WALLPAPER_LINE_WORD_COUNTS[preset.id]
  if (!counts) return balanceWallpaperLines(text)
  const words = text.split(/\s+/).filter(Boolean)
  let start = 0
  return counts.map((n) => words.slice(start, (start += n)).join(' ')).join('\n')
}

export function buildWallpaperSnapshot(preset: SamplePreset, theme: WallpaperTheme): LevhaSnapshot {
  return sanitizeLevhaSnapshot(
    {
      ...DEFAULT_ATELIER_STATE,
      sourceText: preset.input,
      autoWrap: false,
      manualOverrideText: wallpaperRikaText(preset),
      langMode: preset.mode,
      canvasPreset: 'phone-wallpaper',
      paperStyle: theme.paperStyle,
      ...(theme.paperColor ? { paperColor: theme.paperColor } : {}),
      inkColor: theme.inkColor,
      showFrame: false,
      showTurkishSubtitle: false,
      penNibMm: WALLPAPER_PEN_NIB_MM,
    },
    DEFAULT_ATELIER_STATE
  )
}

export function buildWallpaperEditUrl(preset: SamplePreset, theme: WallpaperTheme): string {
  return buildShareableDesignUrl(buildWallpaperSnapshot(preset, theme), DEFAULT_ATELIER_STATE, '/')
}
