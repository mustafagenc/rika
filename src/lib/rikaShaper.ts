/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
// @ts-expect-error harfbuzzjs CJS/ESM module without TS declarations
import createHarfBuzz from 'harfbuzzjs/hb.js'
// @ts-expect-error harfbuzzjs wrapper without TS declarations
import hbjs from 'harfbuzzjs/hbjs.js'

export type RikaFontId = 'aref-regular' | 'aref-bold'
export type TextAlignOption = 'center' | 'right' | 'left' | 'justify'
export type CanvasPresetId =
  | 'auto'
  | 'whatsapp-post'
  | 'whatsapp-status'
  | 'square-1x1'
  | 'post-4x5'
  | 'phone-wallpaper'
  | 'reels-9x16'
  | 'youtube-shorts'
  | 'pinterest-2x3'
  | 'facebook-post'
  | 'facebook-cover'
  | 'wide-16x9'

export interface CanvasPresetMeta {
  id: CanvasPresetId
  name: string
  shortRatio: string
  subtitle: string
  fixedWidth?: number
  fixedHeight?: number
  minWidth: number
  minHeight: number
  maxLineWidth: number
  paddingX: number
  paddingY: number
  fontMultiplier: number
  pngScale: number
  fileSlug: string
}

export const CANVAS_PRESETS: CanvasPresetMeta[] = [
  {
    id: 'auto',
    name: 'Klasik Levha',
    shortRatio: 'Esnek',
    subtitle: 'Metin uzunluğuna göre doğal genişleyen geleneksel yatay levha',
    minWidth: 1000,
    minHeight: 540,
    maxLineWidth: 832,
    paddingX: 84,
    paddingY: 76,
    fontMultiplier: 1,
    pngScale: 3,
    fileSlug: 'klasik',
  },
  {
    id: 'whatsapp-post',
    name: 'WhatsApp Mesaj',
    shortRatio: '4:3',
    subtitle: 'WhatsApp sohbet ve grup balonunda kırpılmadan tam görünen levha kartı (1200×900)',
    fixedWidth: 1200,
    fixedHeight: 900,
    minWidth: 1200,
    minHeight: 900,
    maxLineWidth: 920,
    paddingX: 140,
    paddingY: 125,
    fontMultiplier: 1.2,
    pngScale: 2,
    fileSlug: 'whatsapp-mesaj',
  },
  {
    id: 'whatsapp-status',
    name: 'WhatsApp Durum',
    shortRatio: '9:16',
    subtitle: 'WhatsApp Durum üst profil ve alt yanıt alanına taşmayan güvenli levha (1080×1920)',
    fixedWidth: 1080,
    fixedHeight: 1920,
    minWidth: 1080,
    minHeight: 1920,
    maxLineWidth: 760,
    paddingX: 160,
    paddingY: 265,
    fontMultiplier: 1.22,
    pngScale: 2,
    fileSlug: 'whatsapp-durum',
  },
  {
    id: 'square-1x1',
    name: 'Kare Post',
    shortRatio: '1:1',
    subtitle: 'Instagram kare gönderi ve profil levhası (1080×1080)',
    fixedWidth: 1080,
    fixedHeight: 1080,
    minWidth: 1080,
    minHeight: 1080,
    maxLineWidth: 810,
    paddingX: 135,
    paddingY: 140,
    fontMultiplier: 1.18,
    pngScale: 2,
    fileSlug: '1x1-kare',
  },
  {
    id: 'post-4x5',
    name: 'Dikey Post',
    shortRatio: '4:5',
    subtitle: 'Instagram akış için önerilen dikey gönderi (1080×1350)',
    fixedWidth: 1080,
    fixedHeight: 1350,
    minWidth: 1080,
    minHeight: 1350,
    maxLineWidth: 800,
    paddingX: 140,
    paddingY: 165,
    fontMultiplier: 1.22,
    pngScale: 2,
    fileSlug: '4x5-post',
  },
  {
    id: 'phone-wallpaper',
    name: 'Telefon Duvar Kâğıdı',
    shortRatio: '9:19.5',
    subtitle: 'Saat ve alt düğmelere yer bırakan telefon kilit ekranı levhası (1080×2340)',
    fixedWidth: 1080,
    fixedHeight: 2340,
    minWidth: 1080,
    minHeight: 2340,
    maxLineWidth: 840,
    paddingX: 120,
    paddingY: 640,
    fontMultiplier: 1.25,
    pngScale: 2,
    fileSlug: 'telefon-duvar-kagidi',
  },
  {
    id: 'reels-9x16',
    name: 'Reels / TikTok / Story',
    shortRatio: '9:16',
    subtitle: 'TikTok, Instagram Reels ve Hikâye (1080×1920)',
    fixedWidth: 1080,
    fixedHeight: 1920,
    minWidth: 1080,
    minHeight: 1920,
    maxLineWidth: 790,
    paddingX: 145,
    paddingY: 235,
    fontMultiplier: 1.25,
    pngScale: 2,
    fileSlug: '9x16-reels',
  },
  {
    id: 'youtube-shorts',
    name: 'YouTube Shorts',
    shortRatio: '9:16',
    subtitle: 'YouTube Shorts dikey video için güvenli kenar boşluklu levha (1080×1920)',
    fixedWidth: 1080,
    fixedHeight: 1920,
    minWidth: 1080,
    minHeight: 1920,
    maxLineWidth: 740,
    paddingX: 170,
    paddingY: 280,
    fontMultiplier: 1.2,
    pngScale: 2,
    fileSlug: 'youtube-shorts',
  },
  {
    id: 'pinterest-2x3',
    name: 'Pinterest Pin',
    shortRatio: '2:3',
    subtitle: 'Pinterest dikey pin ve dikey afiş levhası (1000×1500)',
    fixedWidth: 1000,
    fixedHeight: 1500,
    minWidth: 1000,
    minHeight: 1500,
    maxLineWidth: 740,
    paddingX: 130,
    paddingY: 170,
    fontMultiplier: 1.15,
    pngScale: 2,
    fileSlug: '2x3-pinterest',
  },
  {
    id: 'facebook-post',
    name: 'Facebook Gönderi',
    shortRatio: '1.91:1',
    subtitle: 'Facebook, LinkedIn ve X yatay paylaşım kartı (1200×630)',
    fixedWidth: 1200,
    fixedHeight: 630,
    minWidth: 1200,
    minHeight: 630,
    maxLineWidth: 960,
    paddingX: 120,
    paddingY: 90,
    fontMultiplier: 1.05,
    pngScale: 2,
    fileSlug: 'facebook-gonderi',
  },
  {
    id: 'facebook-cover',
    name: 'Facebook Kapak',
    shortRatio: '2.63:1',
    subtitle: 'Facebook sayfa ve profil kapak görseli (1640×624)',
    fixedWidth: 1640,
    fixedHeight: 624,
    minWidth: 1640,
    minHeight: 624,
    maxLineWidth: 1320,
    paddingX: 160,
    paddingY: 96,
    fontMultiplier: 1.12,
    pngScale: 2,
    fileSlug: 'facebook-kapak',
  },
  {
    id: 'wide-16x9',
    name: 'Yatay Kapak',
    shortRatio: '16:9',
    subtitle: 'Masaüstü duvar kağıdı, YouTube ve X paylaşımı (1920×1080)',
    fixedWidth: 1920,
    fixedHeight: 1080,
    minWidth: 1920,
    minHeight: 1080,
    maxLineWidth: 1500,
    paddingX: 210,
    paddingY: 150,
    fontMultiplier: 1.55,
    pngScale: 2,
    fileSlug: '16x9-yatay',
  },
]

export interface RikaFontMeta {
  id: RikaFontId
  name: string
  subtitle: string
  url: string
  cssFamily: string
  cssWeight?: number
}

export const RIKA_FONTS: RikaFontMeta[] = [
  {
    id: 'aref-regular',
    name: 'İnce',
    subtitle: 'Klasik el yazısı ve meşk üslubunda Rik\'a hattı',
    url: '/fonts/ArefRuqaaOttoman-Regular.ttf',
    cssFamily: "'RikaOttoman', serif",
    cssWeight: 400,
  },
  {
    id: 'aref-bold',
    name: 'Kalın',
    subtitle: 'Dolgun kamış kalem ağzıyla Rik\'a hattı',
    url: '/fonts/ArefRuqaaOttoman-Bold.ttf',
    cssFamily: "'RikaOttoman', serif",
    cssWeight: 700,
  },
]

export interface ShapedGlyphItem {
  id: string
  d: string
  minX: number
  minY: number
  maxX: number
  maxY: number
  isMark: boolean
  lineIndex: number
  writeOrder: number
  durationWeight: number
  startWeight: number
  endWeight: number
}

export interface ShapedDocument {
  width: number
  height: number
  glyphs: ShapedGlyphItem[]
  totalWeight: number
  lineCount: number
}

interface HbFontEntry {
  blob: any
  face: any
  font: any
  upem: number
}

let hbInstance: any = null
let initPromise: Promise<void> | null = null
const loadedFonts: Partial<Record<RikaFontId, HbFontEntry>> = {}

export async function initRikaShaper(): Promise<void> {
  if (hbInstance && RIKA_FONTS.every((f) => loadedFonts[f.id])) return
  if (initPromise) return initPromise

  initPromise = (async () => {
    const rawModule = await createHarfBuzz({
      locateFile: (file: string) => `/wasm/${file}`,
    })
    hbInstance = hbjs(rawModule)

    const buffers = await Promise.all(
      RIKA_FONTS.map((meta) =>
        fetch(meta.url).then((r) => {
          if (!r.ok) throw new Error(`${meta.name} font dosyası yüklenemedi`)
          return r.arrayBuffer()
        })
      )
    )

    RIKA_FONTS.forEach((meta, idx) => {
      const buf = buffers[idx]
      const blob = hbInstance.createBlob(buf)
      const face = hbInstance.createFace(blob, 0)
      const font = hbInstance.createFont(face)
      loadedFonts[meta.id] = {
        blob,
        face,
        font,
        upem: face.upem || 1000,
      }
    })
  })()

  return initPromise
}

export function isShaperReady(): boolean {
  return !!(hbInstance && RIKA_FONTS.every((f) => loadedFonts[f.id]))
}

type PathCmd =
  | { op: 'Z' }
  | { op: 'M' | 'L'; x: number; y: number }
  | { op: 'Q'; x1: number; y1: number; x: number; y: number }
  | { op: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }

interface ParsedGlyphGeometry {
  cmds: PathCmd[]
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/**
 * HarfBuzz glyphToPath çıktısını kayıpsız kayan nokta (float) komut dizisine dönüştürür;
 * böylece yuvarlama kaynaklı hiçbir eğri kırılması oluşmaz.
 */
function parseAndProjectHbPath(
  rawPath: string,
  tx: number,
  ty: number,
  scale: number
): ParsedGlyphGeometry | null {
  if (!rawPath || !rawPath.trim()) return null

  const tokens = rawPath.match(/[MLQCZ]|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)
  if (!tokens || tokens.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const cmds: PathCmd[] = []
  let i = 0

  const mapPt = (fx: number, fy: number): [number, number] => {
    const sx = tx + fx * scale
    const sy = ty - fy * scale
    if (sx < minX) minX = sx
    if (sx > maxX) maxX = sx
    if (sy < minY) minY = sy
    if (sy > maxY) maxY = sy
    return [sx, sy]
  }

  while (i < tokens.length) {
    const op = tokens[i++].toUpperCase()
    if (op === 'Z') {
      cmds.push({ op: 'Z' })
    } else if (op === 'M' || op === 'L') {
      const [x, y] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      cmds.push({ op, x, y })
    } else if (op === 'Q') {
      const [x1, y1] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      const [x, y] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      cmds.push({ op: 'Q', x1, y1, x, y })
    } else if (op === 'C') {
      const [x1, y1] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      const [x2, y2] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      const [x, y] = mapPt(parseFloat(tokens[i++]), parseFloat(tokens[i++]))
      cmds.push({ op: 'C', x1, y1, x2, y2, x, y })
    }
  }

  if (!isFinite(minX)) return null
  return { cmds, minX, minY, maxX, maxY }
}

function serializeShiftedPath(cmds: PathCmd[], dx: number, dy: number, fitScale = 1): string {
  const fmt = (n: number) => Math.round(n * 1000) / 1000
  const out: string[] = []
  for (const c of cmds) {
    if (c.op === 'Z') {
      out.push('Z')
    } else if (c.op === 'M' || c.op === 'L') {
      out.push(`${c.op}${fmt(c.x * fitScale + dx)} ${fmt(c.y * fitScale + dy)}`)
    } else if (c.op === 'Q') {
      out.push(
        `Q${fmt(c.x1 * fitScale + dx)} ${fmt(c.y1 * fitScale + dy)} ${fmt(c.x * fitScale + dx)} ${fmt(c.y * fitScale + dy)}`
      )
    } else if (c.op === 'C') {
      out.push(
        `C${fmt(c.x1 * fitScale + dx)} ${fmt(c.y1 * fitScale + dy)} ${fmt(c.x2 * fitScale + dx)} ${fmt(c.y2 * fitScale + dy)} ${fmt(c.x * fitScale + dx)} ${fmt(c.y * fitScale + dy)}`
      )
    }
  }
  return out.join(' ')
}

interface RawLineShape {
  items: Array<{
    g: number
    cl: number
    ax: number
    ay: number
    dx: number
    dy: number
    xPos: number
    yPos: number
    rawPath: string
  }>
  advanceWidth: number
}

// Doğu/Batı rakam dizilerini RTL satır içinde ters çevirmemek için BiDi koşularına ayırır
const LTR_NUMBER_RUN_RE = /[0-9\u0660-\u0669\u06F0-\u06F9]+/g

function splitBidiRuns(lineText: string): Array<{ text: string; dir: 'rtl' | 'ltr'; baseCluster: number }> {
  const runs: Array<{ text: string; dir: 'rtl' | 'ltr'; baseCluster: number }> = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  LTR_NUMBER_RUN_RE.lastIndex = 0

  while ((match = LTR_NUMBER_RUN_RE.exec(lineText)) !== null) {
    if (match.index > lastIndex) {
      runs.push({
        text: lineText.slice(lastIndex, match.index),
        dir: 'rtl',
        baseCluster: lastIndex,
      })
    }
    runs.push({
      text: match[0],
      dir: 'ltr',
      baseCluster: match.index,
    })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < lineText.length) {
    runs.push({
      text: lineText.slice(lastIndex),
      dir: 'rtl',
      baseCluster: lastIndex,
    })
  }
  return runs
}

function shapeSingleLineRaw(
  lineText: string,
  fontEntry: HbFontEntry,
  wordSpacingUnits: number
): RawLineShape {
  if (!lineText.trim()) {
    return { items: [], advanceWidth: 0 }
  }

  // Ana paragraf yönü RTL olduğu için görsel soldan sağa sıralamada son koşu en soldadır
  const logicalRuns = splitBidiRuns(lineText)
  const visualRuns = [...logicalRuns].reverse()

  let xCursor = 0
  let yCursor = 0
  const items: RawLineShape['items'] = []

  for (const run of visualRuns) {
    const buffer = hbInstance.createBuffer()
    buffer.addText(run.text)
    if (run.dir === 'rtl') {
      buffer.setDirection('rtl')
      buffer.setScript('Arab')
    } else {
      buffer.setDirection('ltr')
      buffer.guessSegmentProperties()
    }
    hbInstance.shape(fontEntry.font, buffer)
    const shaped: Array<{ g: number; cl: number; ax: number; ay: number; dx: number; dy: number }> =
      buffer.json(fontEntry.font)
    buffer.destroy()

    for (const glyph of shaped) {
      const rawPath = fontEntry.font.glyphToPath(glyph.g) as string
      const isSpace = !rawPath || rawPath.trim().length === 0
      const extraAdvance = isSpace && glyph.ax > 0 ? wordSpacingUnits : 0

      items.push({
        ...glyph,
        cl: run.baseCluster + glyph.cl,
        xPos: xCursor + glyph.dx,
        yPos: yCursor + glyph.dy,
        rawPath,
      })

      xCursor += glyph.ax + extraAdvance
      yCursor += glyph.ay
    }
  }

  return { items, advanceWidth: xCursor }
}

function wrapParagraphLines(
  text: string,
  fontEntry: HbFontEntry,
  scale: number,
  wordSpacingUnits: number,
  maxLineWidthPx: number,
  autoWrap: boolean
): string[] {
  const rawParagraphs = text.split('\n')
  if (!autoWrap) return rawParagraphs

  const wrapped: string[] = []
  for (const para of rawParagraphs) {
    const trimmed = para.trim()
    if (!trimmed) {
      wrapped.push('')
      continue
    }
    const words = trimmed.split(/\s+/)
    if (words.length <= 1) {
      wrapped.push(trimmed)
      continue
    }

    let current = words[0]
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`
      const measured = shapeSingleLineRaw(candidate, fontEntry, wordSpacingUnits)
      if (measured.advanceWidth * scale > maxLineWidthPx && current.length > 0) {
        wrapped.push(current)
        current = words[i]
      } else {
        current = candidate
      }
    }
    if (current) wrapped.push(current)
  }
  return wrapped
}

export interface ShapeRikaOptions {
  text: string
  fontSize: number
  lineHeight: number
  wordSpacing: number
  fontId: RikaFontId
  align: TextAlignOption
  autoWrap: boolean
  maxLineWidth?: number
  paddingX?: number
  paddingY?: number
  minWidth?: number
  minHeight?: number
  fixedWidth?: number
  fixedHeight?: number
  bottomReserve?: number
}

export function shapeRikaText(options: ShapeRikaOptions): ShapedDocument {
  const {
    text,
    fontSize,
    lineHeight,
    wordSpacing,
    fontId,
    align,
    autoWrap,
    maxLineWidth = 832,
    paddingX = 84,
    paddingY = 76,
    minWidth = 1000,
    minHeight = 540,
    fixedWidth,
    fixedHeight,
    bottomReserve = 0,
  } = options

  const fontEntry = loadedFonts[fontId] ?? loadedFonts['aref-regular']
  if (!hbInstance || !fontEntry || !text.trim()) {
    return {
      width: fixedWidth ?? minWidth,
      height: fixedHeight ?? minHeight,
      glyphs: [],
      totalWeight: 0,
      lineCount: 0,
    }
  }

  const scale = fontSize / fontEntry.upem
  const wordSpacingUnits = wordSpacing * (fontEntry.upem * 0.08)

  const lines = wrapParagraphLines(
    text,
    fontEntry,
    scale,
    wordSpacingUnits,
    maxLineWidth,
    autoWrap
  )

  const shapedLines = lines.map((line) => shapeSingleLineRaw(line, fontEntry, wordSpacingUnits))
  const lineStepPx = fontSize * lineHeight

  interface TempGlyph {
    geom: ParsedGlyphGeometry
    isMark: boolean
    lineIndex: number
    cl: number
    visualIndex: number
  }

  const lineGlyphGroups: TempGlyph[][] = []
  const maxAdvancePx = Math.max(...shapedLines.map((l) => l.advanceWidth * scale), 1)
  const justifyTargetPx =
    shapedLines.length === 1
      ? Math.max(maxAdvancePx, Math.min(maxLineWidth, maxAdvancePx * 1.35))
      : maxAdvancePx

  shapedLines.forEach((lineShape, lineIdx) => {
    const lineWidthPx = lineShape.advanceWidth * scale
    let lineOffsetX = 0
    let extraPerSpacePx = 0
    const interiorSpaceSet = new Set<number>()

    if (align === 'justify') {
      const firstVis = lineShape.items.findIndex((it) => it.rawPath && it.rawPath.trim().length > 0)
      let lastVis = -1
      for (let k = lineShape.items.length - 1; k >= 0; k--) {
        if (lineShape.items[k].rawPath && lineShape.items[k].rawPath.trim().length > 0) {
          lastVis = k
          break
        }
      }
      if (firstVis !== -1 && lastVis > firstVis) {
        for (let k = firstVis + 1; k < lastVis; k++) {
          const it = lineShape.items[k]
          if ((!it.rawPath || !it.rawPath.trim()) && it.ax > 0) {
            interiorSpaceSet.add(k)
          }
        }
      }

      const deficitPx = justifyTargetPx - lineWidthPx
      const isVeryShortLastLine =
        shapedLines.length > 1 &&
        lineIdx === shapedLines.length - 1 &&
        lineWidthPx < justifyTargetPx * 0.45

      if (interiorSpaceSet.size > 0 && deficitPx > 0 && !isVeryShortLastLine) {
        extraPerSpacePx = deficitPx / interiorSpaceSet.size
        lineOffsetX = 0
      } else {
        // Tek kelimelik veya çok kısa son satırı klasik Arap/Osmanlı dizgisindeki gibi sağa yasla
        lineOffsetX = Math.max(0, justifyTargetPx - lineWidthPx)
      }
    } else if (align === 'center') {
      lineOffsetX = (maxAdvancePx - lineWidthPx) / 2
    } else if (align === 'right') {
      lineOffsetX = maxAdvancePx - lineWidthPx
    } else if (align === 'left') {
      lineOffsetX = 0
    }

    const baselineY = lineIdx * lineStepPx
    const group: TempGlyph[] = []
    let addedJustifyPx = 0

    lineShape.items.forEach((item, vIdx) => {
      if (interiorSpaceSet.has(vIdx)) {
        addedJustifyPx += extraPerSpacePx
        return
      }
      const tx = lineOffsetX + item.xPos * scale + addedJustifyPx
      const ty = baselineY - item.yPos * scale
      const geom = parseAndProjectHbPath(item.rawPath, tx, ty, scale)
      if (!geom) return

      const isMark = item.ax === 0 && (Math.abs(item.dx) > 0 || Math.abs(item.dy) > 0)
      group.push({
        geom,
        isMark,
        lineIndex: lineIdx,
        cl: item.cl,
        visualIndex: vIdx,
      })
    })

    group.sort((a, b) => {
      if (a.cl !== b.cl) return a.cl - b.cl
      if (a.isMark !== b.isMark) return a.isMark ? 1 : -1
      return b.visualIndex - a.visualIndex
    })

    lineGlyphGroups.push(group)
  })

  const allTemp = lineGlyphGroups.flat()
  if (allTemp.length === 0) {
    return {
      width: fixedWidth ?? minWidth,
      height: fixedHeight ?? minHeight,
      glyphs: [],
      totalWeight: 0,
      lineCount: lines.length,
    }
  }

  let rawMinX = Infinity
  let rawMinY = Infinity
  let rawMaxX = -Infinity
  let rawMaxY = -Infinity

  for (const g of allTemp) {
    if (g.geom.minX < rawMinX) rawMinX = g.geom.minX
    if (g.geom.minY < rawMinY) rawMinY = g.geom.minY
    if (g.geom.maxX > rawMaxX) rawMaxX = g.geom.maxX
    if (g.geom.maxY > rawMaxY) rawMaxY = g.geom.maxY
  }

  const contentW = rawMaxX - rawMinX
  const contentH = rawMaxY - rawMinY

  const reserve = Math.max(0, bottomReserve)
  const isFixedCanvas = Boolean(fixedWidth && fixedHeight)
  const finalWidth = isFixedCanvas
    ? fixedWidth!
    : Math.max(minWidth, Math.ceil(contentW + paddingX * 2))
  const finalHeight = isFixedCanvas
    ? fixedHeight!
    : Math.max(minHeight, Math.ceil(contentH + paddingY * 2 + reserve))

  let fitScale = 1
  if (isFixedCanvas) {
    const safeW = Math.max(120, finalWidth - paddingX * 2)
    const safeH = Math.max(120, finalHeight - paddingY * 2 - reserve)
    fitScale = Math.min(1, safeW / Math.max(1, contentW), safeH / Math.max(1, contentH))
  }

  const scaledContentW = contentW * fitScale
  const scaledContentH = contentH * fitScale
  const scaledRawMinX = rawMinX * fitScale
  const scaledRawMaxX = rawMaxX * fitScale
  const scaledRawMinY = rawMinY * fitScale

  let shiftX: number
  if (align === 'right') {
    shiftX = finalWidth - paddingX - scaledRawMaxX
  } else if (align === 'left') {
    shiftX = paddingX - scaledRawMinX
  } else {
    shiftX = (finalWidth - scaledContentW) / 2 - scaledRawMinX
  }
  const availableH = Math.max(scaledContentH + paddingY, finalHeight - reserve)
  const shiftY = (availableH - scaledContentH) / 2 - scaledRawMinY

  const effectiveFontSize = fontSize * fitScale
  let runningWeight = 0
  const finalGlyphs: ShapedGlyphItem[] = allTemp.map((g, idx) => {
    const minX = g.geom.minX * fitScale + shiftX
    const maxX = g.geom.maxX * fitScale + shiftX
    const minY = g.geom.minY * fitScale + shiftY
    const maxY = g.geom.maxY * fitScale + shiftY
    const span = Math.hypot(maxX - minX, maxY - minY)
    const durationWeight = g.isMark
      ? Math.max(0.35, span / (effectiveFontSize * 1.4))
      : Math.max(0.75, span / (effectiveFontSize * 0.7))
    const startWeight = runningWeight
    runningWeight += durationWeight

    return {
      id: `g-${g.lineIndex}-${idx}`,
      d: serializeShiftedPath(g.geom.cmds, shiftX, shiftY, fitScale),
      minX,
      minY,
      maxX,
      maxY,
      isMark: g.isMark,
      lineIndex: g.lineIndex,
      writeOrder: idx,
      durationWeight,
      startWeight,
      endWeight: runningWeight,
    }
  })

  return {
    width: finalWidth,
    height: finalHeight,
    glyphs: finalGlyphs,
    totalWeight: runningWeight,
    lineCount: lines.length,
  }
}
