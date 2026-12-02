import { describe, expect, it } from 'vitest'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import { PAPER_STYLES } from '../paperTextures'
import { parseDesignFromLocation } from '../shareLink'
import {
  buildWallpaperEditUrl,
  getWallpaperPaths,
  WALLPAPER_IDS,
  WALLPAPER_PEN_NIB_MM,
  WALLPAPER_PRESETS,
  WALLPAPER_THEMES,
  WALLPAPER_TOPICS,
  wallpaperFileName,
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
  })
  it('dosya adları sunucu kuralına uyar', () => {
    expect(wallpaperFileName('besmele', 'siyah')).toBe('besmele-duvar-kagidi-siyah.webp')
    expect(wallpaperFileName('besmele', 'siyah', true)).toBe('besmele-duvar-kagidi-siyah-kucuk.webp')
    expect(wallpaperFileName('hic', 'ebru-gece')).toMatch(/^[a-z0-9-]+\.webp$/)
  })
  it('düzenleme bağlantısı tema ve boyutu geri getirir', () => {
    for (const theme of WALLPAPER_THEMES) {
      const url = new URL(buildWallpaperEditUrl(WALLPAPER_PRESETS[0], theme), 'https://rikapp.tr')
      const snap = parseDesignFromLocation({ hash: url.hash, search: '' }, DEFAULT_ATELIER_STATE)
      expect(snap).toMatchObject({
        sourceText: WALLPAPER_PRESETS[0].input,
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
