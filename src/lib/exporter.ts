/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { jsPDF } from 'jspdf'
import type { ShapedDocument } from './rikaShaper'
import {
  type FrameStyleId,
  type PaperStyleId,
  drawWatermarkToCanvas,
  ensurePaperTextureLoaded,
  getWatermarkSpec,
  renderPaperToCanvas,
} from './paperTextures'

export interface ExportConfig {
  doc: ShapedDocument
  paperStyle: PaperStyleId
  textureIntensity?: number
  showFrame: boolean
  frameStyle?: FrameStyleId
  frameColor: string
  inkColor: string
  filenameBase?: string
}

function triggerDownload(blobOrUrl: Blob | string, filename: string) {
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

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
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
  const wm = getWatermarkSpec(
    doc.width,
    doc.height,
    paperStyle,
    showFrame && paperStyle !== 'seffaf',
    frameColor,
    inkColor
  )
  const escapedWm = wm.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}" shape-rendering="geometricPrecision">
  <title>Rik'a Hat Levhası</title>
${bgElement}  <g fill="${inkColor}">
${pathsXml}
  </g>
  <text x="${wm.x}" y="${wm.y}" text-anchor="middle" dominant-baseline="central" fill="${wm.color}" fill-opacity="${wm.opacity}" font-size="${wm.fontSize}" font-weight="600" font-family="'Cormorant Garamond', Georgia, serif" letter-spacing="0.02em">${escapedWm}</text>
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

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [pdfW, pdfH],
  })

  if (paperStyle === 'seffaf') {
    pdf.setFillColor(255, 255, 255)
    pdf.rect(0, 0, pdfW, pdfH, 'F')
  }

  pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST')
  pdf.save(filename)
}
