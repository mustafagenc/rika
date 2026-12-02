/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { ShapedDocument } from './rikaShaper'
import { SAMPLE_PRESETS, type SamplePreset } from './presets'
import type { LevhaSnapshot } from './history'

/** Künye/metaveri modülü yalnızca dışa aktarma anında yüklenir (ana paketi küçültür) */
const loadLevhaMetadata = () => import('./levhaMetadata')
import {
  type FrameStyleId,
  type PaperStyleId,
  type TurkishSubtitleSize,
  drawTurkishSubtitleToCanvas,
  drawWatermarkToCanvas,
  ensurePaperTextureLoaded,
  getTurkishSubtitleSpec,
  getWatermarkSpec,
  renderPaperToCanvas,
} from './paperTextures'

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const SLUG_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
  â: 'a',
  Â: 'a',
  î: 'i',
  Î: 'i',
  û: 'u',
  Û: 'u',
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'a',
  ب: 'b',
  پ: 'p',
  ت: 't',
  ة: 't',
  ث: 's',
  ج: 'c',
  چ: 'c',
  ح: 'h',
  خ: 'h',
  د: 'd',
  ذ: 'z',
  ر: 'r',
  ز: 'z',
  ژ: 'j',
  س: 's',
  ش: 's',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'g',
  ف: 'f',
  ق: 'k',
  ك: 'k',
  ک: 'k',
  گ: 'g',
  ڭ: 'n',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ۀ: 'e',
  و: 'v',
  ي: 'y',
  ى: 'y',
  ء: '',
}

function slugifyText(input: string, maxWords = 5, maxLen = 42): string {
  const firstLine =
    input
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? ''
  if (!firstLine) return ''

  const normalized = firstLine
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .split('')
    .map((ch) => SLUG_CHAR_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

  if (!normalized) return ''
  const words = normalized.split(/\s+/).slice(0, maxWords)
  let slug = words.join('-')
  if (slug.length > maxLen) {
    slug = slug.slice(0, maxLen).replace(/-+[^-]*$/, '') || slug.slice(0, maxLen)
  }
  return slug.replace(/^-+|-+$/g, '')
}

export function buildLevhaFilenameBase(options: {
  sourceText: string
  fallbackText?: string
  paperStyle: PaperStyleId
  paperColor?: string
  presetSlug?: string
  isVideo?: boolean
}): string {
  const trimmed = options.sourceText.trim()
  const matchedPreset = trimmed
    ? SAMPLE_PRESETS.find((p) => p.input.trim() === trimmed)
    : undefined

  const textSlug =
    (matchedPreset ? slugifyText(matchedPreset.title, 5, 42) : '') ||
    slugifyText(options.sourceText) ||
    slugifyText(options.fallbackText ?? '') ||
    'rika-levha'

  const paperPart =
    options.paperStyle === 'duz-renk' && options.paperColor
      ? `duz-${options.paperColor.replace('#', '').toLowerCase()}`
      : options.paperStyle

  const parts = [textSlug, paperPart]
  if (options.presetSlug && options.presetSlug !== 'klasik') {
    parts.push(options.presetSlug)
  }
  if (options.isVideo) {
    parts.push('animasyon')
  }
  return parts.join('-')
}

export interface ExportConfig {
  doc: ShapedDocument
  paperStyle: PaperStyleId
  paperColor?: string
  textureIntensity?: number
  showFrame: boolean
  frameStyle?: FrameStyleId
  frameColor: string
  inkColor: string
  subtitleText?: string
  subtitleColor?: string
  subtitleSize?: TurkishSubtitleSize
  subtitleSingleLine?: boolean
  filenameBase?: string
  sourceText?: string
  rikaText?: string
  snapshot?: LevhaSnapshot
  preset?: SamplePreset | null
}

async function resolveExportMetadata(config: ExportConfig, widthPx: number, heightPx: number) {
  const metadataLib = await loadLevhaMetadata()
  const { buildLevhaMetadata, DEFAULT_EXPORT_DPI } = metadataLib
  const meta = buildLevhaMetadata({
    sourceText: config.sourceText,
    rikaText: config.rikaText,
    subtitleText: config.subtitleText,
    paperStyle: config.paperStyle,
    paperColor: config.paperColor,
    textureIntensity: config.textureIntensity,
    showFrame: config.showFrame,
    frameStyle: config.frameStyle,
    frameColor: config.frameColor,
    inkColor: config.inkColor,
    widthPx,
    heightPx,
    dpi: DEFAULT_EXPORT_DPI,
    snapshot: config.snapshot,
    preset: config.preset,
  })
  return { meta, metadataLib }
}

export function triggerDownload(blobOrUrl: Blob | string, filename: string): void {
  const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  if (typeof blobOrUrl !== 'string') {
    setTimeout(() => URL.revokeObjectURL(url), 2500)
  }
}

/**
 * Yüksek çözünürlüklü (3x baskı kalitesi) Canvas üretir.
 * Mürekkep katmanı tek parça olarak birleştirildiği için bitişik harfler arasında gölge/çizgi izi oluşmaz.
 */
export function renderCompleteCanvas(config: ExportConfig, scaleMultiplier = 3): HTMLCanvasElement {
  const {
    doc,
    paperStyle,
    textureIntensity = 1,
    showFrame,
    frameStyle = 'klasik',
    frameColor,
    inkColor,
  } = config
  const w = Math.round(doc.width * scaleMultiplier)
  const h = Math.round(doc.height * scaleMultiplier)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  renderPaperToCanvas(
    ctx,
    w,
    h,
    paperStyle,
    showFrame && paperStyle !== 'seffaf',
    frameColor,
    textureIntensity,
    frameStyle
  )

  // Mürekkep katmanını ayrı bir tampon üzerinde birleştirerek harf birleşimlerini pürüzsüzleştir
  const inkLayer = document.createElement('canvas')
  inkLayer.width = w
  inkLayer.height = h
  const inkCtx = inkLayer.getContext('2d')!
  inkCtx.scale(scaleMultiplier, scaleMultiplier)
  inkCtx.fillStyle = inkColor

  for (const glyph of doc.glyphs) {
    const path2d = new Path2D(glyph.d)
    inkCtx.fill(path2d)
  }

  ctx.save()
  if (paperStyle !== 'seffaf') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
    ctx.shadowBlur = 1.2 * scaleMultiplier
    ctx.shadowOffsetY = 0.4 * scaleMultiplier
  }
  ctx.drawImage(inkLayer, 0, 0)
  ctx.restore()

  if (config.subtitleText && config.subtitleText.trim().length > 0) {
    drawTurkishSubtitleToCanvas(
      ctx,
      w,
      h,
      config.subtitleText,
      config.subtitleColor || '#4a3a28',
      showFrame && paperStyle !== 'seffaf',
      scaleMultiplier,
      config.subtitleSize ?? 'medium',
      Boolean(config.subtitleSingleLine)
    )
  }

  drawWatermarkToCanvas(
    ctx,
    w,
    h,
    paperStyle,
    showFrame && paperStyle !== 'seffaf',
    frameColor,
    inkColor
  )

  return canvas
}

export async function renderPngBlob(config: ExportConfig, scaleMultiplier = 3): Promise<Blob | null> {
  await ensurePaperTextureLoaded(config.paperStyle)
  const canvas = renderCompleteCanvas(config, scaleMultiplier)

  const rawBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
  if (!rawBlob) return null

  const { meta, metadataLib } = await resolveExportMetadata(config, canvas.width, canvas.height)
  return metadataLib.injectPngBlobMetadata(rawBlob, meta)
}

export async function exportAsPng(config: ExportConfig, scaleMultiplier = 3): Promise<void> {
  const blob = await renderPngBlob(config, scaleMultiplier)
  const filename = `${config.filenameBase || 'rika-levha'}.png`
  if (blob) triggerDownload(blob, filename)
}

export async function exportAsSvg(config: ExportConfig): Promise<void> {
  const {
    doc,
    paperStyle,
    textureIntensity = 1,
    showFrame,
    frameStyle = 'klasik',
    frameColor,
    inkColor,
  } = config
  const filename = `${config.filenameBase || 'rika-levha'}.svg`

  await ensurePaperTextureLoaded(paperStyle)

  let bgElement = ''
  if (paperStyle !== 'seffaf') {
    const bgCanvas = document.createElement('canvas')
    bgCanvas.width = doc.width * 2
    bgCanvas.height = doc.height * 2
    const bgCtx = bgCanvas.getContext('2d')!
    renderPaperToCanvas(
      bgCtx,
      bgCanvas.width,
      bgCanvas.height,
      paperStyle,
      showFrame,
      frameColor,
      textureIntensity,
      frameStyle
    )
    const dataUrl = bgCanvas.toDataURL('image/png')
    bgElement = `  <image href="${dataUrl}" x="0" y="0" width="${doc.width}" height="${doc.height}" />\n`
  }

  const pathsXml = doc.glyphs.map((g) => `    <path d="${g.d}" />`).join('\n')

  let subtitleXml = ''
  if (config.subtitleText && config.subtitleText.trim().length > 0) {
    const sub = getTurkishSubtitleSpec(
      doc.width,
      doc.height,
      config.subtitleText,
      showFrame && paperStyle !== 'seffaf',
      config.subtitleSize ?? 'medium',
      Boolean(config.subtitleSingleLine)
    )
    if (sub.lines.length > 0) {
      const subLines = sub.lines
        .map(
          (line, idx) =>
            `    <text x="${sub.x}" y="${sub.firstBaselineY + idx * sub.lineHeight}">${escapeXml(line)}</text>`
        )
        .join('\n')
      subtitleXml = `  <g fill="${config.subtitleColor || '#4a3a28'}" fill-opacity="0.92" font-size="${sub.fontSize}" font-style="italic" font-weight="500" font-family="'Cormorant Garamond', Georgia, serif" text-anchor="middle">\n${subLines}\n  </g>\n`
    }
  }

  const wm = getWatermarkSpec(
    doc.width,
    doc.height,
    paperStyle,
    showFrame && paperStyle !== 'seffaf',
    frameColor,
    inkColor
  )
  const escapedWm = escapeXml(wm.text)

  const { meta, metadataLib } = await resolveExportMetadata(config, doc.width, doc.height)
  const { buildSvgMetadataXml, RIKA_APP_URL } = metadataLib
  const metadataXml = buildSvgMetadataXml(meta)
  const designAttr = meta.designUrl ? ` data-rika-design-url="${escapeXml(meta.designUrl)}"` : ''

  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}" shape-rendering="geometricPrecision" role="img" data-rika-generator="${RIKA_APP_URL}"${designAttr}>
${metadataXml}
${bgElement}  <g fill="${inkColor}">
${pathsXml}
  </g>
${subtitleXml}  <text x="${wm.x}" y="${wm.y}" text-anchor="middle" dominant-baseline="central" fill="${wm.color}" fill-opacity="${wm.opacity}" font-size="${wm.fontSize}" font-weight="600" font-family="'Cormorant Garamond', Georgia, serif" letter-spacing="0.02em">${escapedWm}</text>
</svg>
`
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
  triggerDownload(blob, filename)
}

export async function exportAsPdf(config: ExportConfig): Promise<void> {
  const { doc, paperStyle } = config
  const filename = `${config.filenameBase || 'rika-levha'}.pdf`

  await ensurePaperTextureLoaded(paperStyle)

  const canvas = renderCompleteCanvas(config, 3)
  const imgData = canvas.toDataURL('image/png')

  const orientation = doc.width >= doc.height ? 'landscape' : 'portrait'
  const pxToMm = 0.264583
  const pdfW = Math.round(doc.width * pxToMm)
  const pdfH = Math.round(doc.height * pxToMm)

  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [pdfW, pdfH],
  })

  const { meta, metadataLib } = await resolveExportMetadata(config, canvas.width, canvas.height)
  metadataLib.applyPdfMetadata(pdf, meta)

  if (paperStyle === 'seffaf') {
    pdf.setFillColor(255, 255, 255)
    pdf.rect(0, 0, pdfW, pdfH, 'F')
  }

  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST')
  pdf.save(filename)
}
