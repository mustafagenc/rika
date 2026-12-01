/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { renderCompleteCanvas, type ExportConfig } from './exporter'
import type { InputLanguageMode } from './ottomanEngine'
import type { FrameStyleId, PaperStyleId, TurkishSubtitleSize } from './paperTextures'
import type { CanvasPresetId, RikaFontId, TextAlignOption } from './rikaShaper'

export const HISTORY_STORAGE_KEY = 'rika_atelier_history_v1'
export const MAX_HISTORY_ITEMS = 10

export interface LevhaSnapshot {
  sourceText: string
  manualOverrideText: string | null
  langMode: InputLanguageMode
  removeHarakat: boolean
  showTurkishSubtitle?: boolean
  turkishSubtitleColor?: string
  turkishSubtitleSize?: TurkishSubtitleSize
  turkishSubtitleSingleLine?: boolean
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
}

export interface LevhaHistoryItem {
  id: string
  signature: string
  title: string
  updatedAt: number
  thumbnail: string
  snapshot: LevhaSnapshot
}

export function computeSnapshotSignature(snapshot: LevhaSnapshot): string {
  return JSON.stringify(snapshot)
}

export function buildHistoryTitle(sourceText: string, fallbackText: string): string {
  const raw = sourceText.trim() || fallbackText.trim()
  const firstLine =
    raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? 'İsimsiz Levha'
  return firstLine.length > 42 ? `${firstLine.slice(0, 41)}…` : firstLine
}

export function createLevhaThumbnail(config: ExportConfig): string {
  const { doc } = config
  if (!doc.width || !doc.height) return ''

  // Yüksek kaliteli küçük görsel üret (hem çerçeve hem hat net kalsın)
  const renderScale = Math.max(0.25, Math.min(0.6, 360 / Math.max(doc.width, doc.height)))
  const fullCanvas = renderCompleteCanvas(config, renderScale)

  const maxThumbW = 180
  const maxThumbH = 112
  const fitRatio = Math.min(maxThumbW / fullCanvas.width, maxThumbH / fullCanvas.height, 1)
  const thumbW = Math.max(24, Math.round(fullCanvas.width * fitRatio))
  const thumbH = Math.max(24, Math.round(fullCanvas.height * fitRatio))

  const thumbCanvas = document.createElement('canvas')
  thumbCanvas.width = thumbW
  thumbCanvas.height = thumbH
  const ctx = thumbCanvas.getContext('2d')
  if (!ctx) return ''

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fullCanvas, 0, 0, thumbW, thumbH)

  try {
    const webp = thumbCanvas.toDataURL('image/webp', 0.72)
    if (webp.startsWith('data:image/webp')) return webp
  } catch {
    // Safari eski sürümleri için JPEG/PNG fallback
  }
  return thumbCanvas.toDataURL('image/png')
}

export function loadLevhaHistory(): LevhaHistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        (item): item is LevhaHistoryItem =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.signature === 'string' &&
              typeof item.title === 'string' &&
              typeof item.updatedAt === 'number' &&
              typeof item.thumbnail === 'string' &&
              item.snapshot &&
              typeof item.snapshot.sourceText === 'string'
          )
      )
      .slice(0, MAX_HISTORY_ITEMS)
  } catch {
    return []
  }
}

export function saveLevhaHistory(items: LevhaHistoryItem[]): void {
  if (typeof window === 'undefined') return
  let list = items.slice(0, MAX_HISTORY_ITEMS)
  while (list.length >= 0) {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list))
      return
    } catch {
      if (list.length === 0) return
      list = list.slice(0, -1)
    }
  }
}

export function upsertLevhaHistory(
  items: LevhaHistoryItem[],
  snapshot: LevhaSnapshot,
  title: string,
  thumbnail: string,
  options: { now?: number; coalesceSameText?: boolean } = {}
): LevhaHistoryItem[] {
  const { now = Date.now(), coalesceSameText = true } = options
  const signature = computeSnapshotSignature(snapshot)
  const existingIdx = items.findIndex((it) => it.signature === signature)

  if (existingIdx !== -1) {
    const existing = items[existingIdx]
    const updated: LevhaHistoryItem = {
      ...existing,
      title,
      updatedAt: now,
      thumbnail: thumbnail || existing.thumbnail,
    }
    return [updated, ...items.filter((_, idx) => idx !== existingIdx)].slice(0, MAX_HISTORY_ITEMS)
  }

  // Otomatik kayıtta aynı metin üzerinde kısa süre içinde renk/boyut ayarı yapılıyorsa son kaydı güncelle
  const latest = items[0]
  if (
    coalesceSameText &&
    latest &&
    latest.snapshot.sourceText === snapshot.sourceText &&
    latest.snapshot.manualOverrideText === snapshot.manualOverrideText &&
    now - latest.updatedAt < 15_000
  ) {
    const replaced: LevhaHistoryItem = {
      ...latest,
      signature,
      title,
      updatedAt: now,
      thumbnail: thumbnail || latest.thumbnail,
      snapshot,
    }
    return [replaced, ...items.slice(1)].slice(0, MAX_HISTORY_ITEMS)
  }

  const nextItem: LevhaHistoryItem = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    signature,
    title,
    updatedAt: now,
    thumbnail,
    snapshot,
  }
  return [nextItem, ...items].slice(0, MAX_HISTORY_ITEMS)
}
