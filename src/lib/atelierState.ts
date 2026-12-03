/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { InputLanguageMode } from './ottomanEngine'
import type { FrameStyleId, PaperStyleId, TurkishSubtitleSize } from './paperTextures'
import type { CanvasPresetId, RikaFontId, TextAlignOption } from './rikaShaper'
import { parseDesignFromLocation, sanitizeLevhaSnapshot } from './shareLink'

export const STORAGE_KEY = 'rika_atelier_state_v1'
export const DEFAULT_SOURCE_TEXT = 'Gönülden gönüle yol vardır,\nsana selam olsun dost.'
export const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export interface PersistedAtelierState {
  sourceText: string
  manualOverrideText: string | null
  langMode: InputLanguageMode
  removeHarakat: boolean
  showTurkishSubtitle: boolean
  turkishSubtitleColor: string
  turkishSubtitleSize: TurkishSubtitleSize
  turkishSubtitleSingleLine: boolean
  canvasPreset: CanvasPresetId
  penNibMm: number
  lineHeight: number
  wordSpacing: number
  fontId: RikaFontId
  textAlign: TextAlignOption
  autoWrap: boolean
  paperStyle: PaperStyleId
  paperColor: string
  textureIntensity: number
  showFrame: boolean
  frameStyle: FrameStyleId
  frameColor: string
  inkColor: string
  animSpeed: number
  showGhostGuide: boolean
  /** Videoya kamış kalem cızırtısı eklensin mi */
  penSound: boolean
  isInputOpen: boolean
  isRikaEditorOpen: boolean
  isIstifOpen: boolean
  isPaperOpen: boolean
  isInkOpen: boolean
  isFrameOpen: boolean
  showKeyboard: boolean
}

export const DEFAULT_ATELIER_STATE: PersistedAtelierState = {
  sourceText: DEFAULT_SOURCE_TEXT,
  manualOverrideText: null,
  langMode: 'auto',
  removeHarakat: false,
  showTurkishSubtitle: false,
  turkishSubtitleColor: '#4a3a28',
  turkishSubtitleSize: 'medium',
  turkishSubtitleSingleLine: false,
  canvasPreset: 'auto',
  penNibMm: 2.5,
  lineHeight: 1.72,
  wordSpacing: 0.15,
  fontId: 'aref-regular',
  textAlign: 'center',
  autoWrap: true,
  paperStyle: 'aharli',
  paperColor: '#f7f1e3',
  textureIntensity: 1,
  showFrame: true,
  frameStyle: 'klasik',
  frameColor: '#9a7432',
  inkColor: '#181310',
  animSpeed: 1,
  showGhostGuide: false,
  penSound: true,
  isInputOpen: true,
  isRikaEditorOpen: false,
  isIstifOpen: false,
  isPaperOpen: true,
  isInkOpen: true,
  isFrameOpen: true,
  showKeyboard: true,
}

export function loadPersistedState(): { state: PersistedAtelierState; hasUrlDesign: boolean } {
  if (typeof window === 'undefined') return { state: DEFAULT_ATELIER_STATE, hasUrlDesign: false }
  let persisted: PersistedAtelierState = DEFAULT_ATELIER_STATE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAtelierState>
      if (parsed && typeof parsed === 'object') {
        const sanitizedSnapshot = sanitizeLevhaSnapshot(parsed, DEFAULT_ATELIER_STATE)
        const validSpeeds = [0.5, 1, 2]
        persisted = {
          ...DEFAULT_ATELIER_STATE,
          ...sanitizedSnapshot,
          animSpeed: validSpeeds.includes(parsed.animSpeed as number)
            ? (parsed.animSpeed as number)
            : DEFAULT_ATELIER_STATE.animSpeed,
          showGhostGuide:
            typeof parsed.showGhostGuide === 'boolean'
              ? parsed.showGhostGuide
              : DEFAULT_ATELIER_STATE.showGhostGuide,
          penSound:
            typeof parsed.penSound === 'boolean' ? parsed.penSound : DEFAULT_ATELIER_STATE.penSound,
          isInputOpen:
            typeof parsed.isInputOpen === 'boolean'
              ? parsed.isInputOpen
              : DEFAULT_ATELIER_STATE.isInputOpen,
          isRikaEditorOpen:
            typeof parsed.isRikaEditorOpen === 'boolean'
              ? parsed.isRikaEditorOpen
              : DEFAULT_ATELIER_STATE.isRikaEditorOpen,
          isIstifOpen:
            typeof parsed.isIstifOpen === 'boolean'
              ? parsed.isIstifOpen
              : DEFAULT_ATELIER_STATE.isIstifOpen,
          isPaperOpen:
            typeof parsed.isPaperOpen === 'boolean'
              ? parsed.isPaperOpen
              : DEFAULT_ATELIER_STATE.isPaperOpen,
          isInkOpen:
            typeof parsed.isInkOpen === 'boolean'
              ? parsed.isInkOpen
              : DEFAULT_ATELIER_STATE.isInkOpen,
          isFrameOpen:
            typeof parsed.isFrameOpen === 'boolean'
              ? parsed.isFrameOpen
              : DEFAULT_ATELIER_STATE.isFrameOpen,
          showKeyboard:
            typeof parsed.showKeyboard === 'boolean'
              ? parsed.showKeyboard
              : DEFAULT_ATELIER_STATE.showKeyboard,
        }
      }
    }
  } catch {
    persisted = DEFAULT_ATELIER_STATE
  }

  const urlDesign = parseDesignFromLocation(window.location, DEFAULT_ATELIER_STATE)
  if (urlDesign) {
    return { state: { ...persisted, ...urlDesign }, hasUrlDesign: true }
  }

  return { state: persisted, hasUrlDesign: false }
}
