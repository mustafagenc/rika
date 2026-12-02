import { describe, expect, it } from 'vitest'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import { convertToRikaScript } from '../ottomanEngine'
import { PAPER_STYLES } from '../paperTextures'
import { parseDesignFromLocation } from '../shareLink'
import {
  balanceWallpaperLines,
  buildWallpaperEditUrl,
  buildWallpaperSnapshot,
  getWallpaperPaths,
  WALLPAPER_IDS,
  WALLPAPER_LINE_WORD_COUNTS,
  WALLPAPER_PEN_NIB_MM,
  WALLPAPER_PRESETS,
  WALLPAPER_THEMES,
  WALLPAPER_TOPICS,
  wallpaperFileName,
  wallpaperRikaText,
} from '../wallpapers'

describe('telefon duvar kâğıdı seçkisi ve temaları', () => {
  it('40 benzersiz levha SAMPLE_PRESETS içindedir', () => {
    expect(new Set(WALLPAPER_IDS).size).toBe(40)
    expect(WALLPAPER_PRESETS.map((p) => p.id)).toEqual(WALLPAPER_IDS)
  })
  it('temalar geçerli kâğıt ve renk kullanır', () => {
    expect(WALLPAPER_THEMES.map((t) => t.id)).toEqual(['aharli', 'siyah', 'lacivert', 'zumrut', 'ebru-gece'])
    for (const t of WALLPAPER_THEMES) {
      expect(PAPER_STYLES.some((p) => p.id === t.paperStyle)).toBe(true)
      expect(t.inkColor).toMatch(/^#[0-9a-f]{6}$/)
      expect(Boolean(t.paperColor)).toBe(t.paperStyle === 'duz-renk')
      expect(t.intro.length).toBeGreaterThan(80)
    }
    expect(new Set(WALLPAPER_THEMES.map((t) => t.intro)).size).toBe(5)
  })
  it('konular en az 4 levhalıdır ve 50 yol üretilir', () => {
    expect(WALLPAPER_TOPICS.map((t) => t.slug)).toEqual([
      'dualar-salavatlar',
      'klasik-levhalar',
      'ayet-hadisler',
      'tasavvuf-divan',
    ])
    expect(new Set(getWallpaperPaths()).size).toBe(50)
    expect(WALLPAPER_TOPICS.map((t) => t.items.length)).toEqual([9, 14, 8, 4])
  })
  it('dosya adları sunucu kuralına uyar', () => {
    expect(wallpaperFileName('besmele', 'siyah')).toBe('besmele-duvar-kagidi-siyah.webp')
    expect(wallpaperFileName('besmele', 'siyah', true)).toBe('besmele-duvar-kagidi-siyah-kucuk.webp')
    expect(wallpaperFileName('hic', 'ebru-gece')).toMatch(/^[a-z0-9-]+\.webp$/)
    for (const id of WALLPAPER_IDS) {
      for (const t of WALLPAPER_THEMES) {
        for (const small of [false, true]) {
          expect(wallpaperFileName(id, t.id, small)).toMatch(/^[a-z0-9-]+\.webp$/)
        }
      }
    }
  })
  it('düzenleme bağlantısı tema ve boyutu geri getirir', () => {
    for (const theme of WALLPAPER_THEMES) {
      const url = new URL(buildWallpaperEditUrl(WALLPAPER_PRESETS[0], theme), 'https://rikapp.tr')
      const snap = parseDesignFromLocation({ hash: url.hash, search: '' }, DEFAULT_ATELIER_STATE)
      expect(snap).toMatchObject({
        sourceText: WALLPAPER_PRESETS[0].input,
        manualOverrideText: wallpaperRikaText(WALLPAPER_PRESETS[0]),
        autoWrap: false,
        langMode: WALLPAPER_PRESETS[0].mode,
        canvasPreset: 'phone-wallpaper',
        paperStyle: theme.paperStyle,
        inkColor: theme.inkColor,
        showFrame: false,
        showTurkishSubtitle: false,
        penNibMm: WALLPAPER_PEN_NIB_MM,
      })
      if (theme.paperColor) expect(snap?.paperColor).toBe(theme.paperColor)
    }
  })
})

describe('balanceWallpaperLines', () => {
  it('tek kelime değişmez', () => {
    expect(balanceWallpaperLines('hic')).toBe('hic')
  })
  it('besmele iki dengeli satıra bölünür', () => {
    const besmele = WALLPAPER_PRESETS.find((p) => p.id === 'besmele')!
    expect(balanceWallpaperLines(besmele.input).split('\n')).toEqual(['بسم الله', 'الرحمن الرحيم'])
  })
  it('satır sonu olan metin satırlarını korur', () => {
    expect(balanceWallpaperLines('  bir iki \n\n üç  ')).toBe('bir iki\nüç')
  })
  it('40 levhada kelimeler ve sıraları korunur', () => {
    for (const p of WALLPAPER_PRESETS) {
      const words = (t: string) => t.split(/\s+/).filter(Boolean)
      expect(words(balanceWallpaperLines(p.input))).toEqual(words(p.input))
    }
  })
})

describe('wallpaperRikaText', () => {
  const byId = (id: string) => WALLPAPER_PRESETS.find((p) => p.id === id)!
  const collapse = (t: string) => t.replace(/\s+/g, ' ').trim()
  const convert = (id: string) => {
    const p = byId(id)
    return convertToRikaScript(p.input, { mode: p.mode, removeHarakat: false })
  }

  it('40 levhada satırlama yazıyı değiştirmez, kaynak metin olduğu gibi kalır', () => {
    for (const p of WALLPAPER_PRESETS) {
      const snap = buildWallpaperSnapshot(p, WALLPAPER_THEMES[0])
      expect(snap.sourceText, p.id).toBe(p.input)
      expect(snap.autoWrap, p.id).toBe(false)
      expect(collapse(snap.manualOverrideText ?? ''), p.id).toBe(collapse(convert(p.id)))
    }
  })
  it('elle belirlenen satırlar dönüşen metnin kelime sayısını karşılar', () => {
    expect(Object.keys(WALLPAPER_LINE_WORD_COUNTS)).toHaveLength(14)
    for (const [id, counts] of Object.entries(WALLPAPER_LINE_WORD_COUNTS)) {
      expect(WALLPAPER_IDS, id).toContain(id)
      const total = counts.reduce((a, b) => a + b, 0)
      expect(total, id).toBe(collapse(convert(id)).split(' ').length)
      expect(wallpaperRikaText(byId(id)).split('\n').map((l) => l.split(' ').length), id).toEqual(counts)
    }
  })
  it('kelime-i tevhid iki cümle hâlinde yazılır', () => {
    expect(wallpaperRikaText(byId('kelime-i-tevhid')).split('\n')).toEqual(['لا إله إلا الله', 'محمد رسول الله'])
  })
  it('kalıp ifadeler satırlamadan önce dönüştürülür', () => {
    expect(wallpaperRikaText(byId('bu-da-gecer')).split('\n')).toEqual(['بو ده گچر', 'يا هو'])
    expect(wallpaperRikaText(byId('risale-kalp-ayna'))).toContain('آیینهٔ صمددر')
  })
})
