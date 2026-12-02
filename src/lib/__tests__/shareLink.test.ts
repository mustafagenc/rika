import { describe, expect, it } from 'vitest'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import { FRAME_STYLES, PAPER_STYLES } from '../paperTextures'
import {
  buildShareableDesignUrl,
  DESIGN_PARAM_KEY,
  parseDesignFromLocation,
  sanitizeLevhaSnapshot,
} from '../shareLink'
import type { LevhaSnapshot } from '../history'

describe('shareLink tasarım URL kodlama ve çözme', () => {
  it('varsayılan dışı tüm alanları #tasarim= içinde kayıpsız taşır', () => {
    const baseSnapshot = sanitizeLevhaSnapshot(DEFAULT_ATELIER_STATE, DEFAULT_ATELIER_STATE)
    const custom: LevhaSnapshot = {
      ...baseSnapshot,
      sourceText: 'İlim Çin’de dahi olsa\nalınız dostlar.',
      manualOverrideText: 'علم چينده دخی اولسه',
      langMode: 'tr-to-ota',
      removeHarakat: true,
      showTurkishSubtitle: true,
      turkishSubtitleColor: '#181310',
      turkishSubtitleSize: 'large',
      turkishSubtitleSingleLine: true,
      canvasPreset: 'pinterest-2x3',
      penNibMm: 3.4,
      lineHeight: 1.95,
      wordSpacing: 0.4,
      fontId: 'aref-bold',
      textAlign: 'right',
      autoWrap: false,
      paperStyle: PAPER_STYLES.find((p) => p.id !== baseSnapshot.paperStyle && p.id !== 'ozel-gorsel')!.id,
      paperColor: '#f0e2c8',
      textureIntensity: 0.7,
      showFrame: false,
      frameStyle: FRAME_STYLES.find((f) => f.id !== baseSnapshot.frameStyle)!.id,
      frameColor: '#dab65c',
      inkColor: '#e7c675',
    }

    const shareUrl = buildShareableDesignUrl(custom, DEFAULT_ATELIER_STATE, 'https://rikapp.tr/')
    expect(shareUrl.startsWith(`https://rikapp.tr/#${DESIGN_PARAM_KEY}=`)).toBe(true)

    const parsed = new URL(shareUrl)
    const decoded = parseDesignFromLocation(
      { hash: parsed.hash, search: parsed.search },
      DEFAULT_ATELIER_STATE
    )

    expect(decoded).toEqual(custom)
  })

  it('özel yüklenen kağıt görselini URL’de klasik aharlı kağıda normalize eder', () => {
    const withCustomPaper: LevhaSnapshot = {
      ...DEFAULT_ATELIER_STATE,
      paperStyle: 'ozel-gorsel',
    }
    const shareUrl = buildShareableDesignUrl(
      withCustomPaper,
      DEFAULT_ATELIER_STATE,
      'https://rikapp.tr/'
    )
    const parsed = new URL(shareUrl)
    const decoded = parseDesignFromLocation(
      { hash: parsed.hash, search: parsed.search },
      DEFAULT_ATELIER_STATE
    )
    expect(decoded?.paperStyle).toBe('aharli')
  })

  it('?tasarim= query parametresini de geriye dönük destekler', () => {
    const custom: LevhaSnapshot = { ...DEFAULT_ATELIER_STATE, sourceText: 'Sabır acıdır' }
    const shareUrl = buildShareableDesignUrl(custom, DEFAULT_ATELIER_STATE, 'https://rikapp.tr/')
    const hashToken = shareUrl.split('#')[1]
    const decoded = parseDesignFromLocation(
      { hash: '', search: `?${hashToken}` },
      DEFAULT_ATELIER_STATE
    )
    expect(decoded?.sourceText).toBe('Sabır acıdır')
  })

  it('bozuk veya geçersiz URL parametrelerinde hata fırlatmadan null döner', () => {
    expect(parseDesignFromLocation({ hash: '', search: '' }, DEFAULT_ATELIER_STATE)).toBeNull()
    expect(
      parseDesignFromLocation({ hash: `#${DESIGN_PARAM_KEY}=%%%invalid%%%`, search: '' }, DEFAULT_ATELIER_STATE)
    ).toBeNull()
    expect(
      parseDesignFromLocation({ hash: `#${DESIGN_PARAM_KEY}=W10`, search: '' }, DEFAULT_ATELIER_STATE)
    ).toBeNull()
  })

  it('sanitizeLevhaSnapshot geçersiz renk, sayı ve enum değerlerini güvenli aralığa çeker', () => {
    const sanitized = sanitizeLevhaSnapshot(
      {
        penNibMm: 999,
        lineHeight: 0.1,
        wordSpacing: -50,
        textureIntensity: 5,
        inkColor: 'red',
        paperColor: '#12345Z',
        frameColor: '#abcdef',
        paperStyle: 'olmayan-kagit' as LevhaSnapshot['paperStyle'],
        fontId: 'olmayan-font' as LevhaSnapshot['fontId'],
      },
      DEFAULT_ATELIER_STATE
    )

    expect(sanitized.penNibMm).toBe(5.0)
    expect(sanitized.lineHeight).toBe(1.25)
    expect(sanitized.wordSpacing).toBe(-0.6)
    expect(sanitized.textureIntensity).toBe(1)
    expect(sanitized.inkColor).toBe(DEFAULT_ATELIER_STATE.inkColor)
    expect(sanitized.paperColor).toBe(DEFAULT_ATELIER_STATE.paperColor)
    expect(sanitized.frameColor).toBe('#abcdef')
    expect(sanitized.paperStyle).toBe(DEFAULT_ATELIER_STATE.paperStyle)
    expect(sanitized.fontId).toBe(DEFAULT_ATELIER_STATE.fontId)
  })

  it('whatsapp-post ve whatsapp-status boyut seçeneklerini #tasarim= içinde kayıpsız taşır', () => {
    for (const presetId of ['whatsapp-post', 'whatsapp-status'] as const) {
      const snap = sanitizeLevhaSnapshot({ canvasPreset: presetId }, DEFAULT_ATELIER_STATE)
      expect(snap.canvasPreset).toBe(presetId)
      const url = new URL(buildShareableDesignUrl(snap, DEFAULT_ATELIER_STATE, 'https://rikapp.tr/'))
      const decoded = parseDesignFromLocation(
        { hash: url.hash, search: url.search },
        DEFAULT_ATELIER_STATE
      )
      expect(decoded?.canvasPreset).toBe(presetId)
    }
  })

  it('phone-wallpaper boyutunu #tasarim= içinde kayıpsız taşır', () => {
    const snap = sanitizeLevhaSnapshot({ canvasPreset: 'phone-wallpaper' }, DEFAULT_ATELIER_STATE)
    const url = new URL(buildShareableDesignUrl(snap, DEFAULT_ATELIER_STATE, 'https://rikapp.tr/'))
    expect(
      parseDesignFromLocation({ hash: url.hash, search: url.search }, DEFAULT_ATELIER_STATE)?.canvasPreset
    ).toBe('phone-wallpaper')
  })
})
