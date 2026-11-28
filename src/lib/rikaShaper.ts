// @ts-expect-error harfbuzzjs CJS/ESM module without TS declarations
import createHarfBuzz from 'harfbuzzjs/hb.js'
// @ts-expect-error harfbuzzjs wrapper without TS declarations
import hbjs from 'harfbuzzjs/hbjs.js'

export type FontWeightVariant = 'regular' | 'bold'
export type TextAlignOption = 'center' | 'right'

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
const loadedFonts: Partial<Record<FontWeightVariant, HbFontEntry>> = {}

export async function initRikaShaper(): Promise<void> {
  if (hbInstance && loadedFonts.regular && loadedFonts.bold) return
  if (initPromise) return initPromise

  initPromise = (async () => {
    const rawModule = await createHarfBuzz({
      locateFile: (file: string) => `/wasm/${file}`,
    })
    hbInstance = hbjs(rawModule)

    const [regBuf, boldBuf] = await Promise.all([
      fetch('/fonts/ArefRuqaaOttoman-Regular.ttf').then((r) => {
        if (!r.ok) throw new Error('Regular Rik\'a font yüklenemedi')
        return r.arrayBuffer()
      }),
      fetch('/fonts/ArefRuqaaOttoman-Bold.ttf').then((r) => {
        if (!r.ok) throw new Error('Bold Rik\'a font yüklenemedi')
        return r.arrayBuffer()
      }),
    ])

    const loadFont = (buf: ArrayBuffer): HbFontEntry => {
      const blob = hbInstance.createBlob(buf)
      const face = hbInstance.createFace(blob, 0)
      const font = hbInstance.createFont(face)
      return { blob, face, font, upem: face.upem || 1000 }
    }

    loadedFonts.regular = loadFont(regBuf)
    loadedFonts.bold = loadFont(boldBuf)
  })()

  return initPromise
}

export function isShaperReady(): boolean {
  return !!(hbInstance && loadedFonts.regular && loadedFonts.bold)
}

interface TransformedPath {
  d: string
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/**
 * HarfBuzz glyphToPath çıktısını (M, L, Q, C, Z) font koordinatlarından (+Y yukarı)
 * doğrudan piksel tabanlı SVG koordinatlarına (+Y aşağı) dönüştürür ve tam sınır kutusunu hesaplar.
 */
function transformHbPath(rawPath: string, tx: number, ty: number, scale: number): TransformedPath | null {
  if (!rawPath || !rawPath.trim()) return null

  const tokens = rawPath.match(/[MLQCZ]|-?\d+(?:\.\d+)?/gi)
  if (!tokens || tokens.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const parts: string[] = []
  let i = 0

  const mapPoint = (fx: number, fy: number): [number, number] => {
    const sx = tx + fx * scale
    const sy = ty - fy * scale
    if (sx < minX) minX = sx
    if (sx > maxX) maxX = sx
    if (sy < minY) minY = sy
    if (sy > maxY) maxY = sy
    return [Math.round(sx * 100) / 100, Math.round(sy * 100) / 100]
  }

  while (i < tokens.length) {
    const cmd = tokens[i].toUpperCase()
    i++
    if (cmd === 'Z') {
      parts.push('Z')
    } else if (cmd === 'M' || cmd === 'L') {
      const x = parseFloat(tokens[i++])
      const y = parseFloat(tokens[i++])
      const [sx, sy] = mapPoint(x, y)
      parts.push(`${cmd}${sx} ${sy}`)
    } else if (cmd === 'Q') {
      const cx = parseFloat(tokens[i++])
      const cy = parseFloat(tokens[i++])
      const x = parseFloat(tokens[i++])
      const y = parseFloat(tokens[i++])
      const [scx, scy] = mapPoint(cx, cy)
      const [sx, sy] = mapPoint(x, y)
      parts.push(`Q${scx} ${scy} ${sx} ${sy}`)
    } else if (cmd === 'C') {
      const c1x = parseFloat(tokens[i++])
      const c1y = parseFloat(tokens[i++])
      const c2x = parseFloat(tokens[i++])
      const c2y = parseFloat(tokens[i++])
      const x = parseFloat(tokens[i++])
      const y = parseFloat(tokens[i++])
      const [sc1x, sc1y] = mapPoint(c1x, c1y)
      const [sc2x, sc2y] = mapPoint(c2x, c2y)
      const [sx, sy] = mapPoint(x, y)
      parts.push(`C${sc1x} ${sc1y} ${sc2x} ${sc2y} ${sx} ${sy}`)
    }
  }

  if (!isFinite(minX)) return null
  return {
    d: parts.join(' '),
    minX,
    minY,
    maxX,
    maxY,
  }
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

function shapeSingleLineRaw(
  lineText: string,
  fontEntry: HbFontEntry,
  wordSpacingUnits: number
): RawLineShape {
  if (!lineText.trim()) {
    return { items: [], advanceWidth: 0 }
  }

  const buffer = hbInstance.createBuffer()
  buffer.addText(lineText)
  buffer.setDirection('rtl')
  buffer.setScript('Arab')
  buffer.setLanguage('ota')
  hbInstance.shape(fontEntry.font, buffer)
  const shaped: Array<{ g: number; cl: number; ax: number; ay: number; dx: number; dy: number }> =
    buffer.json(fontEntry.font)
  buffer.destroy()

  let xCursor = 0
  let yCursor = 0
  const items: RawLineShape['items'] = []

  for (const glyph of shaped) {
    const rawPath = fontEntry.font.glyphToPath(glyph.g) as string
    const isSpace = !rawPath || rawPath.trim().length === 0
    const extraAdvance = isSpace && glyph.ax > 0 ? wordSpacingUnits : 0

    items.push({
      ...glyph,
      xPos: xCursor + glyph.dx,
      yPos: yCursor + glyph.dy,
      rawPath,
    })

    xCursor += glyph.ax + extraAdvance
    yCursor += glyph.ay
  }

  return { items, advanceWidth: xCursor }
}

/**
 * Uzun satırları kelime sınırlarından bölerek estetik levha oranını korur
 */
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
  weight: FontWeightVariant
  align: TextAlignOption
  autoWrap: boolean
  maxLineWidth?: number
  paddingX?: number
  paddingY?: number
  minWidth?: number
  minHeight?: number
}

export function shapeRikaText(options: ShapeRikaOptions): ShapedDocument {
  const {
    text,
    fontSize,
    lineHeight,
    wordSpacing,
    weight,
    align,
    autoWrap,
    maxLineWidth = 860,
    paddingX = 88,
    paddingY = 84,
    minWidth = 760,
    minHeight = 420,
  } = options

  const fontEntry = loadedFonts[weight] ?? loadedFonts.regular
  if (!hbInstance || !fontEntry || !text.trim()) {
    return {
      width: minWidth,
      height: minHeight,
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

  // Önce geçici koordinatlarda (x=0, baseline=lineIdx*lineStepPx) dönüştürüp gerçek sınırları bulalım
  interface TempGlyph {
    transformed: TransformedPath
    isMark: boolean
    lineIndex: number
    cl: number
    visualIndex: number
  }

  const lineGlyphGroups: TempGlyph[][] = []
  const maxAdvancePx = Math.max(...shapedLines.map((l) => l.advanceWidth * scale), 1)

  shapedLines.forEach((lineShape, lineIdx) => {
    const lineWidthPx = lineShape.advanceWidth * scale
    let lineOffsetX = 0
    if (align === 'center') {
      lineOffsetX = (maxAdvancePx - lineWidthPx) / 2
    } else if (align === 'right') {
      lineOffsetX = maxAdvancePx - lineWidthPx
    }

    const baselineY = lineIdx * lineStepPx
    const group: TempGlyph[] = []

    lineShape.items.forEach((item, vIdx) => {
      const tx = lineOffsetX + item.xPos * scale
      const ty = baselineY - item.yPos * scale
      const transformed = transformHbPath(item.rawPath, tx, ty, scale)
      if (!transformed) return

      const isMark = item.ax === 0 && (Math.abs(item.dx) > 0 || Math.abs(item.dy) > 0)
      group.push({
        transformed,
        isMark,
        lineIndex: lineIdx,
        cl: item.cl,
        visualIndex: vIdx,
      })
    })

    // Sağdan sola (RTL) hattat yazılış sırasına diz:
    // HarfBuzz RTL çıktısında visualIndex 0 en soldaki glif, sonuncu ise en sağdaki (ilk yazılan) gliftir.
    // Aynı küme (cluster) içinde önce harf gövdesi (!isMark), hemen ardından noktası/harekesi (isMark) çizilsin.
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
      width: minWidth,
      height: minHeight,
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
    if (g.transformed.minX < rawMinX) rawMinX = g.transformed.minX
    if (g.transformed.minY < rawMinY) rawMinY = g.transformed.minY
    if (g.transformed.maxX > rawMaxX) rawMaxX = g.transformed.maxX
    if (g.transformed.maxY > rawMaxY) rawMaxY = g.transformed.maxY
  }

  const contentW = rawMaxX - rawMinX
  const contentH = rawMaxY - rawMinY

  const finalWidth = Math.max(minWidth, Math.ceil(contentW + paddingX * 2))
  const finalHeight = Math.max(minHeight, Math.ceil(contentH + paddingY * 2))

  // İçeriği levhanın tam ortasına (veya sağ hizalıysa dengeli biçimde) yerleştir
  const shiftX = (finalWidth - contentW) / 2 - rawMinX
  const shiftY = (finalHeight - contentH) / 2 - rawMinY

  const shiftPath = (d: string, dx: number, dy: number): string => {
    const tokens = d.match(/[MLQCZ]|-?\d+(?:\.\d+)?/gi)
    if (!tokens) return d
    const out: string[] = []
    let idx = 0
    while (idx < tokens.length) {
      const t = tokens[idx++]
      const upper = t.toUpperCase()
      if (upper === 'Z') {
        out.push('Z')
      } else if (upper === 'M' || upper === 'L') {
        const x = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        out.push(`${upper}${x} ${y}`)
      } else if (upper === 'Q') {
        const x1 = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y1 = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        const x = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        out.push(`Q${x1} ${y1} ${x} ${y}`)
      } else if (upper === 'C') {
        const x1 = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y1 = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        const x2 = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y2 = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        const x = Math.round((parseFloat(tokens[idx++]) + dx) * 100) / 100
        const y = Math.round((parseFloat(tokens[idx++]) + dy) * 100) / 100
        out.push(`C${x1} ${y1} ${x2} ${y2} ${x} ${y}`)
      }
    }
    return out.join(' ')
  }

  let runningWeight = 0
  const finalGlyphs: ShapedGlyphItem[] = allTemp.map((g, idx) => {
    const minX = g.transformed.minX + shiftX
    const maxX = g.transformed.maxX + shiftX
    const minY = g.transformed.minY + shiftY
    const maxY = g.transformed.maxY + shiftY
    const span = Math.hypot(maxX - minX, maxY - minY)
    // Gövde harfler uzunluğuna göre, noktalar ise kısa bir dokunuş süresiyle çizilir
    const durationWeight = g.isMark ? Math.max(0.35, span / (fontSize * 1.4)) : Math.max(0.75, span / (fontSize * 0.7))
    const startWeight = runningWeight
    runningWeight += durationWeight

    return {
      id: `g-${g.lineIndex}-${idx}`,
      d: shiftPath(g.transformed.d, shiftX, shiftY),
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
