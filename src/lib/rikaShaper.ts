// @ts-expect-error harfbuzzjs CJS/ESM module without TS declarations
import createHarfBuzz from 'harfbuzzjs/hb.js'
// @ts-expect-error harfbuzzjs wrapper without TS declarations
import hbjs from 'harfbuzzjs/hbjs.js'

export type RikaFontId = 'aref-regular' | 'aref-bold'
export type TextAlignOption = 'center' | 'right' | 'left' | 'justify'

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
    name: 'İnce Rik\'a',
    subtitle: 'Klasik el yazısı ve meşk üslubunda Rik\'a hattı',
    url: '/fonts/ArefRuqaaOttoman-Regular.ttf',
    cssFamily: "'RikaOttoman', serif",
    cssWeight: 400,
  },
  {
    id: 'aref-bold',
    name: 'Kalın Rik\'a',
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

function serializeShiftedPath(cmds: PathCmd[], dx: number, dy: number): string {
  const fmt = (n: number) => Math.round(n * 1000) / 1000
  const out: string[] = []
  for (const c of cmds) {
    if (c.op === 'Z') {
      out.push('Z')
    } else if (c.op === 'M' || c.op === 'L') {
      out.push(`${c.op}${fmt(c.x + dx)} ${fmt(c.y + dy)}`)
    } else if (c.op === 'Q') {
      out.push(`Q${fmt(c.x1 + dx)} ${fmt(c.y1 + dy)} ${fmt(c.x + dx)} ${fmt(c.y + dy)}`)
    } else if (c.op === 'C') {
      out.push(
        `C${fmt(c.x1 + dx)} ${fmt(c.y1 + dy)} ${fmt(c.x2 + dx)} ${fmt(c.y2 + dy)} ${fmt(c.x + dx)} ${fmt(c.y + dy)}`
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
  } = options

  const fontEntry = loadedFonts[fontId] ?? loadedFonts['aref-regular']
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
    if (g.geom.minX < rawMinX) rawMinX = g.geom.minX
    if (g.geom.minY < rawMinY) rawMinY = g.geom.minY
    if (g.geom.maxX > rawMaxX) rawMaxX = g.geom.maxX
    if (g.geom.maxY > rawMaxY) rawMaxY = g.geom.maxY
  }

  const contentW = rawMaxX - rawMinX
  const contentH = rawMaxY - rawMinY

  const finalWidth = Math.max(minWidth, Math.ceil(contentW + paddingX * 2))
  const finalHeight = Math.max(minHeight, Math.ceil(contentH + paddingY * 2))

  let shiftX: number
  if (align === 'right') {
    shiftX = finalWidth - paddingX - rawMaxX
  } else if (align === 'left') {
    shiftX = paddingX - rawMinX
  } else {
    shiftX = (finalWidth - contentW) / 2 - rawMinX
  }
  const shiftY = (finalHeight - contentH) / 2 - rawMinY

  let runningWeight = 0
  const finalGlyphs: ShapedGlyphItem[] = allTemp.map((g, idx) => {
    const minX = g.geom.minX + shiftX
    const maxX = g.geom.maxX + shiftX
    const minY = g.geom.minY + shiftY
    const maxY = g.geom.maxY + shiftY
    const span = Math.hypot(maxX - minX, maxY - minY)
    const durationWeight = g.isMark
      ? Math.max(0.35, span / (fontSize * 1.4))
      : Math.max(0.75, span / (fontSize * 0.7))
    const startWeight = runningWeight
    runningWeight += durationWeight

    return {
      id: `g-${g.lineIndex}-${idx}`,
      d: serializeShiftedPath(g.geom.cmds, shiftX, shiftY),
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
