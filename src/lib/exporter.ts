import { jsPDF } from 'jspdf'
import type { ShapedDocument } from './rikaShaper'
import { type PaperStyleId, renderPaperToCanvas } from './paperTextures'

export interface ExportConfig {
  doc: ShapedDocument
  paperStyle: PaperStyleId
  showFrame: boolean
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
 * Yüksek çözünürlüklü (3x baskı kalitesi) Canvas üretir: Kağıt dokusu + HarfBuzz vektör hat yolları
 */
export function renderCompleteCanvas(config: ExportConfig, scaleMultiplier = 3): HTMLCanvasElement {
  const { doc, paperStyle, showFrame, inkColor } = config
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(doc.width * scaleMultiplier)
  canvas.height = Math.round(doc.height * scaleMultiplier)

  const ctx = canvas.getContext('2d')!
  renderPaperToCanvas(ctx, canvas.width, canvas.height, paperStyle, showFrame && paperStyle !== 'seffaf')

  ctx.save()
  ctx.scale(scaleMultiplier, scaleMultiplier)
  ctx.fillStyle = inkColor

  // Hafif doğal mürekkep derinliği
  if (paperStyle !== 'seffaf') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)'
    ctx.shadowBlur = 0.8
    ctx.shadowOffsetY = 0.4
  }

  for (const glyph of doc.glyphs) {
    const path2d = new Path2D(glyph.d)
    ctx.fill(path2d)
  }

  ctx.restore()
  return canvas
}

export async function exportAsPng(config: ExportConfig, scaleMultiplier = 3): Promise<void> {
  const canvas = renderCompleteCanvas(config, scaleMultiplier)
  const filename = `${config.filenameBase || 'rika-levha'}.png`

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, filename)
      resolve()
    }, 'image/png')
  })
}

export function exportAsSvg(config: ExportConfig): void {
  const { doc, paperStyle, showFrame, inkColor } = config
  const filename = `${config.filenameBase || 'rika-levha'}.svg`

  let bgElement = ''
  if (paperStyle !== 'seffaf') {
    const bgCanvas = document.createElement('canvas')
    bgCanvas.width = doc.width * 2
    bgCanvas.height = doc.height * 2
    const bgCtx = bgCanvas.getContext('2d')!
    renderPaperToCanvas(bgCtx, bgCanvas.width, bgCanvas.height, paperStyle, showFrame)
    const dataUrl = bgCanvas.toDataURL('image/png')
    bgElement = `  <image href="${dataUrl}" x="0" y="0" width="${doc.width}" height="${doc.height}" />\n`
  }

  const pathsXml = doc.glyphs
    .map((g) => `    <path d="${g.d}" />`)
    .join('\n')

  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}">
  <title>Rik'a Hat Levhası</title>
${bgElement}  <g fill="${inkColor}" fill-rule="nonzero">
${pathsXml}
  </g>
</svg>
`
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
  triggerDownload(blob, filename)
}

export function exportAsPdf(config: ExportConfig): void {
  const { doc, paperStyle } = config
  const filename = `${config.filenameBase || 'rika-levha'}.pdf`

  // Şeffaf seçiliyse PDF'te temiz beyaz kağıt üzerinde vektör/yüksek çözünürlük görünmesi için
  const canvas = renderCompleteCanvas(config, 3)
  const imgData = canvas.toDataURL('image/png')

  const orientation = doc.width >= doc.height ? 'landscape' : 'portrait'
  // Piksel boyutunu mm'ye çevir (baskı uyumlu oran)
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
