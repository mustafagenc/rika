/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { InputLanguageMode } from './ottomanEngine'
import {
  FRAME_STYLES,
  PAPER_STYLES,
  TURKISH_SUBTITLE_SIZE_OPTIONS,
  type FrameStyleId,
  type PaperStyleId,
  type TurkishSubtitleSize,
} from './paperTextures'
import {
  CANVAS_PRESETS,
  RIKA_FONTS,
  type CanvasPresetId,
  type RikaFontId,
  type TextAlignOption,
} from './rikaShaper'
import type { LevhaSnapshot } from './history'

export const DESIGN_PARAM_KEY = 'tasarim'

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
const VALID_LANG_MODES: InputLanguageMode[] = ['auto', 'tr-to-ota', 'direct-arabic']
const VALID_ALIGNS: TextAlignOption[] = ['center', 'right', 'left', 'justify']

/** Kısa URL anahtarı -> LevhaSnapshot alanı eşlemesi (URL uzunluğunu küçültmek için) */
const SHORT_KEY_MAP = {
  s: 'sourceText',
  m: 'manualOverrideText',
  l: 'langMode',
  r: 'removeHarakat',
  st: 'showTurkishSubtitle',
  sc: 'turkishSubtitleColor',
  ss: 'turkishSubtitleSize',
  sl: 'turkishSubtitleSingleLine',
  c: 'canvasPreset',
  n: 'penNibMm',
  lh: 'lineHeight',
  ws: 'wordSpacing',
  f: 'fontId',
  a: 'textAlign',
  w: 'autoWrap',
  p: 'paperStyle',
  pc: 'paperColor',
  ti: 'textureIntensity',
  sf: 'showFrame',
  fs: 'frameStyle',
  fc: 'frameColor',
  i: 'inkColor',
} as const satisfies Record<string, keyof LevhaSnapshot>

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.min(max, Math.max(min, val))
    : fallback
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeBase64Url(token: string): Uint8Array {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

/**
 * Bilinmeyen kaynaktan (localStorage veya URL) gelen kısmi tasarım verisini
 * varsayılanlarla birleştirip güvenli sınırlara çeker.
 */
export function sanitizeLevhaSnapshot(
  raw: Partial<LevhaSnapshot> | null | undefined,
  defaults: LevhaSnapshot
): LevhaSnapshot {
  if (!raw || typeof raw !== 'object') return { ...defaults }

  return {
    sourceText: typeof raw.sourceText === 'string' ? raw.sourceText : defaults.sourceText,
    manualOverrideText: typeof raw.manualOverrideText === 'string' ? raw.manualOverrideText : null,
    langMode: VALID_LANG_MODES.includes(raw.langMode as InputLanguageMode)
      ? (raw.langMode as InputLanguageMode)
      : defaults.langMode,
    removeHarakat: typeof raw.removeHarakat === 'boolean' ? raw.removeHarakat : defaults.removeHarakat,
    showTurkishSubtitle:
      typeof raw.showTurkishSubtitle === 'boolean'
        ? raw.showTurkishSubtitle
        : Boolean(defaults.showTurkishSubtitle),
    turkishSubtitleColor:
      typeof raw.turkishSubtitleColor === 'string' && HEX_COLOR_RE.test(raw.turkishSubtitleColor)
        ? raw.turkishSubtitleColor
        : defaults.turkishSubtitleColor,
    turkishSubtitleSize: TURKISH_SUBTITLE_SIZE_OPTIONS.some((s) => s.id === raw.turkishSubtitleSize)
      ? (raw.turkishSubtitleSize as TurkishSubtitleSize)
      : defaults.turkishSubtitleSize,
    turkishSubtitleSingleLine:
      typeof raw.turkishSubtitleSingleLine === 'boolean'
        ? raw.turkishSubtitleSingleLine
        : Boolean(defaults.turkishSubtitleSingleLine),
    canvasPreset: CANVAS_PRESETS.some((c) => c.id === raw.canvasPreset)
      ? (raw.canvasPreset as CanvasPresetId)
      : defaults.canvasPreset,
    penNibMm: clampNum(raw.penNibMm, 1.0, 5.0, defaults.penNibMm),
    lineHeight: clampNum(raw.lineHeight, 1.25, 2.4, defaults.lineHeight),
    wordSpacing: clampNum(raw.wordSpacing, -0.6, 2.0, defaults.wordSpacing),
    fontId: RIKA_FONTS.some((f) => f.id === raw.fontId) ? (raw.fontId as RikaFontId) : defaults.fontId,
    textAlign: VALID_ALIGNS.includes(raw.textAlign as TextAlignOption)
      ? (raw.textAlign as TextAlignOption)
      : defaults.textAlign,
    autoWrap: typeof raw.autoWrap === 'boolean' ? raw.autoWrap : defaults.autoWrap,
    paperStyle:
      raw.paperStyle !== 'ozel-gorsel' && PAPER_STYLES.some((p) => p.id === raw.paperStyle)
        ? (raw.paperStyle as PaperStyleId)
        : defaults.paperStyle,
    paperColor:
      typeof raw.paperColor === 'string' && HEX_COLOR_RE.test(raw.paperColor)
        ? raw.paperColor
        : defaults.paperColor,
    textureIntensity: clampNum(raw.textureIntensity, 0.25, 1, defaults.textureIntensity),
    showFrame: typeof raw.showFrame === 'boolean' ? raw.showFrame : defaults.showFrame,
    frameStyle: FRAME_STYLES.some((f) => f.id === raw.frameStyle)
      ? (raw.frameStyle as FrameStyleId)
      : defaults.frameStyle,
    frameColor:
      typeof raw.frameColor === 'string' && HEX_COLOR_RE.test(raw.frameColor)
        ? raw.frameColor
        : defaults.frameColor,
    inkColor:
      typeof raw.inkColor === 'string' && HEX_COLOR_RE.test(raw.inkColor)
        ? raw.inkColor
        : defaults.inkColor,
  }
}

/**
 * Geçerli atölye tasarımını yalnızca varsayılanlardan ayrılan alanları saklayarak
 * kompakt `#tasarim=...` URL'sine dönüştürür.
 */
export function buildShareableDesignUrl(
  snapshot: LevhaSnapshot,
  defaults: LevhaSnapshot,
  originUrl?: string
): string {
  const normalizedPaper: PaperStyleId = snapshot.paperStyle === 'ozel-gorsel' ? 'aharli' : snapshot.paperStyle
  const normalized: LevhaSnapshot = { ...snapshot, paperStyle: normalizedPaper }

  const compact: Record<string, unknown> = {}
  for (const [shortKey, field] of Object.entries(SHORT_KEY_MAP) as [string, keyof LevhaSnapshot][]) {
    if (normalized[field] !== defaults[field]) {
      compact[shortKey] = normalized[field]
    }
  }

  const encoded = encodeBase64Url(new TextEncoder().encode(JSON.stringify(compact)))
  const base =
    originUrl ??
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://rikapp.tr/')
  return `${base}#${DESIGN_PARAM_KEY}=${encoded}`
}

function extractDesignToken(loc: Pick<Location, 'hash' | 'search'>): string | null {
  if (loc.hash) {
    const hashBody = loc.hash.startsWith('#') ? loc.hash.slice(1) : loc.hash
    const hashParams = new URLSearchParams(hashBody)
    const fromHash = hashParams.get(DESIGN_PARAM_KEY)
    if (fromHash) return fromHash
  }
  if (loc.search) {
    const searchParams = new URLSearchParams(loc.search)
    const fromSearch = searchParams.get(DESIGN_PARAM_KEY)
    if (fromSearch) return fromSearch
  }
  return null
}

/**
 * Adres çubuğundaki `#tasarim=...` veya `?tasarim=...` parametresini çözüp
 * doğrulanmış bir `LevhaSnapshot` döndürür; yoksa `null` döner.
 */
export function parseDesignFromLocation(
  loc: Pick<Location, 'hash' | 'search'>,
  defaults: LevhaSnapshot
): LevhaSnapshot | null {
  try {
    const token = extractDesignToken(loc)
    if (!token) return null
    const jsonText = new TextDecoder().decode(decodeBase64Url(token))
    const compact = JSON.parse(jsonText) as Record<string, unknown>
    if (!compact || typeof compact !== 'object' || Array.isArray(compact)) return null

    const expanded: Partial<LevhaSnapshot> = {}
    for (const [shortKey, field] of Object.entries(SHORT_KEY_MAP) as [string, keyof LevhaSnapshot][]) {
      if (shortKey in compact) {
        ;(expanded as Record<string, unknown>)[field] = compact[shortKey]
      }
    }
    return sanitizeLevhaSnapshot(expanded, defaults)
  } catch {
    return null
  }
}
