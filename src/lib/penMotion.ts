/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { ShapedDocument, ShapedGlyphItem } from './rikaShaper'

/**
 * Kamış kalem hareket modeli.
 * Canlı önizleme (SVG) ve MP4 video (Canvas) aynı modeli kullanır, böylece ikisi birebir aynı görünür.
 *
 * Zaman çizelgesi: her harf için bir "yazma" bölümü, harfler arasında kalemin havalandığı bir "geçiş" bölümü.
 */

export const PEN_BASE_TILT_DEG = -38
const SLANT_RATIO = 0.22
const WET_DURATION = 3.2
const EDGE_MARGIN = 4

export interface PenSegment {
  kind: 'write' | 'travel'
  /** write: yazılan harf, travel: kalemin gittiği sıradaki harf */
  glyphIndex: number
  start: number
  end: number
}

export interface PenTimeline {
  total: number
  segments: PenSegment[]
  writeEnd: number[]
  unitPx: number
}

export interface PenFrame {
  /** Kalem ucu konumu (levha koordinatları) */
  x: number
  y: number
  /** 0 = kağıda temas, 1 = tamamen havada */
  z: number
  tiltDeg: number
  /** Baştan itibaren tamamen yazılmış harf sayısı (index < doneCount) */
  doneCount: number
  /** Kısmen yazılan harf; polygon null ise harf tam görünür (nokta/hareke) */
  partial: { index: number; polygon: string | null } | null
  /** Henüz ıslak (parlak) görünen tamamlanmış harfler */
  wet: Array<{ index: number; amount: number }>
  finished: boolean
}

const timelineCache = new WeakMap<ShapedDocument, PenTimeline>()

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)
/** Yavaş başla, ortada hızlan, sonda yavaşla (lineer ile karışık, doğal el hızı) */
const easeStroke = (t: number) => t * 0.35 + easeSine(t) * 0.65

function glyphHeight(g: ShapedGlyphItem) {
  return g.maxY - g.minY
}

function entryPoint(g: ShapedGlyphItem) {
  if (g.isMark) return { x: (g.minX + g.maxX) / 2, y: (g.minY + g.maxY) / 2 }
  return { x: g.maxX + EDGE_MARGIN, y: g.minY + glyphHeight(g) * 0.38 }
}

function exitPoint(g: ShapedGlyphItem) {
  if (g.isMark) return { x: (g.minX + g.maxX) / 2, y: (g.minY + g.maxY) / 2 }
  return { x: g.minX - EDGE_MARGIN, y: g.minY + glyphHeight(g) * 0.62 }
}

export function getPenTimeline(doc: ShapedDocument): PenTimeline {
  const cached = timelineCache.get(doc)
  if (cached) return cached

  const glyphs = doc.glyphs

  // Tipik yazma hızı (px / ağırlık birimi): geçiş sürelerini buna göre ölçekle
  const speeds: number[] = []
  for (const g of glyphs) {
    if (g.isMark || g.durationWeight <= 0) continue
    speeds.push(Math.hypot(g.maxX - g.minX, g.maxY - g.minY) / g.durationWeight)
  }
  speeds.sort((a, b) => a - b)
  const unitPx = speeds.length > 0 ? Math.max(12, speeds[Math.floor(speeds.length / 2)]) : 40

  const segments: PenSegment[] = []
  const writeEnd: number[] = []
  let t = 0

  glyphs.forEach((g, i) => {
    if (i > 0) {
      const from = exitPoint(glyphs[i - 1])
      const to = entryPoint(g)
      const dist = Math.hypot(to.x - from.x, to.y - from.y)
      const travel = clamp(0.16 + (0.55 * dist) / unitPx, 0.2, 1.5)
      segments.push({ kind: 'travel', glyphIndex: i, start: t, end: t + travel })
      t += travel
    }
    const dur = g.isMark ? Math.max(0.5, g.durationWeight) : Math.max(0.2, g.durationWeight)
    segments.push({ kind: 'write', glyphIndex: i, start: t, end: t + dur })
    t += dur
    writeEnd.push(t)
  })

  const timeline: PenTimeline = { total: t, segments, writeEnd, unitPx }
  timelineCache.set(doc, timeline)
  return timeline
}

function collectWet(timeline: PenTimeline, time: number, lastDone: number) {
  const wet: Array<{ index: number; amount: number }> = []
  for (let i = lastDone; i >= 0; i--) {
    const amount = 1 - (time - timeline.writeEnd[i]) / WET_DURATION
    if (amount <= 0) break
    wet.push({ index: i, amount: Math.min(1, amount) })
  }
  return wet
}

export function getPenFrame(doc: ShapedDocument, progress: number): PenFrame {
  const glyphs = doc.glyphs
  const timeline = getPenTimeline(doc)

  if (glyphs.length === 0 || progress >= 1) {
    const last = glyphs[glyphs.length - 1]
    const end = last ? exitPoint(last) : { x: 0, y: 0 }
    return {
      x: end.x,
      y: end.y,
      z: 1,
      tiltDeg: PEN_BASE_TILT_DEG,
      doneCount: glyphs.length,
      partial: null,
      wet: [],
      finished: true,
    }
  }

  const time = clamp(progress, 0, 1) * timeline.total
  let seg = timeline.segments[timeline.segments.length - 1]
  for (const s of timeline.segments) {
    if (time <= s.end) {
      seg = s
      break
    }
  }

  const span = Math.max(1e-6, seg.end - seg.start)
  const localT = clamp((time - seg.start) / span, 0, 1)
  const g = glyphs[seg.glyphIndex]

  if (seg.kind === 'travel') {
    const from = exitPoint(glyphs[seg.glyphIndex - 1])
    const to = entryPoint(g)
    const e = easeSine(localT)
    const z = Math.sin(Math.PI * localT)
    const arc = Math.min(timeline.unitPx * 0.3, 34) * z
    return {
      x: lerp(from.x, to.x, e),
      y: lerp(from.y, to.y, e) - arc,
      z,
      tiltDeg: PEN_BASE_TILT_DEG + z * 5,
      doneCount: seg.glyphIndex,
      partial: null,
      wet: collectWet(timeline, time, seg.glyphIndex - 1),
      finished: false,
    }
  }

  // Yazma bölümü
  if (g.isMark) {
    // Nokta / hareke: kalem iner, dokunur, kalkar
    const c = entryPoint(g)
    const z = Math.abs(Math.cos(Math.PI * localT))
    return {
      x: c.x,
      y: c.y,
      z,
      tiltDeg: PEN_BASE_TILT_DEG + z * 4,
      doneCount: seg.glyphIndex,
      partial: localT >= 0.5 ? { index: seg.glyphIndex, polygon: null } : null,
      wet: collectWet(timeline, time, seg.glyphIndex - 1),
      finished: false,
    }
  }

  const e = easeStroke(localT)
  const h = glyphHeight(g)
  const slant = h * SLANT_RATIO
  const xe = lerp(g.maxX + slant + EDGE_MARGIN, g.minX - slant - EDGE_MARGIN, e)
  const penX = clamp(xe, g.minX - EDGE_MARGIN, g.maxX + EDGE_MARGIN)
  const penY = lerp(g.minY + h * 0.38, g.minY + h * 0.62, e) + Math.sin(e * Math.PI * 3) * h * 0.09

  const top = g.minY - 16
  const bottom = g.maxY + 16
  const right = g.maxX + slant + 40
  const polygon = `${xe + slant},${top} ${right},${top} ${right},${bottom} ${xe - slant},${bottom}`

  // Başta kalem iner, sonda kalkar
  const z = Math.max(0, 1 - localT / 0.08, (localT - 0.9) / 0.1)
  const speed = 0.35 + 0.65 * (Math.PI / 2) * Math.sin(Math.PI * localT)

  return {
    x: penX,
    y: penY,
    z,
    tiltDeg: PEN_BASE_TILT_DEG + (speed - 1) * 4 + z * 5,
    doneCount: seg.glyphIndex,
    partial: { index: seg.glyphIndex, polygon },
    wet: collectWet(timeline, time, seg.glyphIndex - 1),
    finished: false,
  }
}

/** Kalem gölgesi: havadayken daha uzak, silik ve geniş */
export function getPenShadow(z: number) {
  return {
    dx: 6 + z * 16,
    dy: 4 + z * 6,
    rx: 16 + z * 5,
    ry: 3.6 + z * 1.2,
    opacity: 0.24 - z * 0.14,
  }
}

/** Kalemin havadayken görsel olarak kalkma miktarı */
export function getPenLiftOffset(z: number) {
  return { dx: z * 7, dy: -z * 13 }
}

/** Animasyonun toplam süresi (saniye, 1x hızda) */
export function getAnimationDurationSec(doc: ShapedDocument): number {
  return Math.max(1.6, getPenTimeline(doc).total * 0.16)
}
