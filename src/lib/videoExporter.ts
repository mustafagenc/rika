import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import type { ShapedGlyphItem } from './rikaShaper'
import { drawWatermarkToCanvas, ensurePaperTextureLoaded, renderPaperToCanvas } from './paperTextures'
import type { ExportConfig } from './exporter'

export interface VideoExportOptions {
  /** Yazılış hızı çarpanı (0.5x, 1x, 2x) */
  speed: number
  /** Soluk meşk kılavuzu gösterilsin mi */
  showGhostGuide: boolean
  /** 0..1 ilerleme bildirimi */
  onProgress?: (ratio: number) => void
  filenameBase?: string
}

const FPS = 30
const INTRO_SEC = 0.5
const OUTRO_SEC = 2
const AVC_CODEC_CANDIDATES = ['avc1.640033', 'avc1.640028', 'avc1.4d0028', 'avc1.42003e']

export function isMp4ExportSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { VideoEncoder?: unknown }).VideoEncoder !== 'undefined' &&
    typeof (window as unknown as { VideoFrame?: unknown }).VideoFrame !== 'undefined'
  )
}

function toEven(n: number): number {
  const r = Math.round(n)
  return r % 2 === 0 ? r : r + 1
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}

const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/**
 * Kamış kalem yazılış animasyonunu, seçilen levha boyutunda Instagram uyumlu
 * (H.264 / .mp4) videoya çevirir. Tüm işlem tarayıcı içinde gerçekleşir.
 */
export async function exportAsMp4(config: ExportConfig, options: VideoExportOptions): Promise<void> {
  if (!isMp4ExportSupported()) {
    throw new Error('Bu tarayıcı MP4 video üretimini desteklemiyor. Güncel Chrome, Edge veya Safari deneyin.')
  }

  const {
    doc,
    paperStyle,
    textureIntensity = 1,
    showFrame,
    frameStyle = 'klasik',
    frameColor,
    inkColor,
  } = config
  const { speed, showGhostGuide, onProgress } = options

  await ensurePaperTextureLoaded(paperStyle)

  // Çözünürlük: küçük (esnek) levhaları ~1080p'ye yükselt, sabit sosyal medya boyutlarını koru
  const scale = Math.max(1, Math.min(2.5, 1080 / Math.min(doc.width, doc.height)))
  const width = toEven(doc.width * scale)
  const height = toEven(doc.height * scale)
  const sx = width / doc.width
  const sy = height / doc.height

  // Codec seçimi
  let chosenCodec: string | null = null
  for (const codec of AVC_CODEC_CANDIDATES) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 8_000_000,
        framerate: FPS,
      })
      if (support.supported) {
        chosenCodec = codec
        break
      }
    } catch {
      // sıradaki adayı dene
    }
  }
  if (!chosenCodec) {
    throw new Error('Bu cihaz seçilen boyutta H.264 video kodlamayı desteklemiyor.')
  }

  // Arka plan (kağıt + ebru + cetvel + imza) tek sefer hazırlanır
  const bgCanvas = document.createElement('canvas')
  bgCanvas.width = width
  bgCanvas.height = height
  const bgCtx = bgCanvas.getContext('2d')!
  if (paperStyle === 'seffaf') {
    // H.264 saydamlığı desteklemez: mürekkebe göre okunaklı düz zemin kullan
    bgCtx.fillStyle = isLightColor(inkColor) ? '#161310' : '#f3ece1'
    bgCtx.fillRect(0, 0, width, height)
  } else {
    renderPaperToCanvas(
      bgCtx,
      width,
      height,
      paperStyle,
      showFrame,
      frameColor,
      textureIntensity,
      frameStyle
    )
  }
  drawWatermarkToCanvas(
    bgCtx,
    width,
    height,
    paperStyle,
    showFrame && paperStyle !== 'seffaf',
    frameColor,
    inkColor
  )

  const glyphPaths = doc.glyphs.map((g) => new Path2D(g.d))

  // Kamış kalem şekilleri
  const penTip = new Path2D('M 0 0 L 14 -6 L 22 4 L 3 5 Z')
  const penBody = new Path2D('M 14 -6 L 86 -34 L 93 -20 L 22 4 Z')

  const frameCanvas = document.createElement('canvas')
  frameCanvas.width = width
  frameCanvas.height = height
  const ctx = frameCanvas.getContext('2d')!

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: FPS },
    fastStart: 'in-memory',
  })

  let encoderError: Error | null = null
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e))
    },
  })
  encoder.configure({
    codec: chosenCodec,
    width,
    height,
    bitrate: 8_000_000,
    framerate: FPS,
  })

  const drawSec = Math.max(1.6, doc.totalWeight * 0.16) / Math.max(0.1, speed)
  const totalFrames = Math.ceil((INTRO_SEC + drawSec + OUTRO_SEC) * FPS)
  const frameDurationUs = Math.round(1_000_000 / FPS)

  const findActiveGlyph = (weight: number): ShapedGlyphItem | null => {
    for (const g of doc.glyphs) {
      if (weight >= g.startWeight && weight <= g.endWeight) return g
    }
    return doc.glyphs[0] ?? null
  }

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (encoderError) throw encoderError

      const tSec = i / FPS
      const progress = Math.min(1, Math.max(0, (tSec - INTRO_SEC) / drawSec))
      const currentWeight = progress * doc.totalWeight
      const writing = progress < 1 && tSec >= INTRO_SEC

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
      ctx.drawImage(bgCanvas, 0, 0)

      ctx.save()
      ctx.scale(sx, sy)

      if (showGhostGuide && writing) {
        ctx.globalAlpha = 0.11
        ctx.fillStyle = inkColor
        for (const p of glyphPaths) ctx.fill(p)
        ctx.globalAlpha = 1
      }

      ctx.fillStyle = inkColor
      let activeGlyph: ShapedGlyphItem | null = null
      let activeIdx = -1
      if (writing) {
        activeGlyph = findActiveGlyph(currentWeight)
        activeIdx = activeGlyph ? doc.glyphs.indexOf(activeGlyph) : -1
      }

      for (let gi = 0; gi < doc.glyphs.length; gi++) {
        const g = doc.glyphs[gi]
        if (!writing && progress >= 1) {
          ctx.fill(glyphPaths[gi])
        } else if (progress < 1 && tSec < INTRO_SEC) {
          // giriş: boş kağıt
        } else if (currentWeight >= g.endWeight) {
          ctx.fill(glyphPaths[gi])
        }
      }

      if (writing && activeGlyph && activeIdx >= 0) {
        const localT =
          activeGlyph.durationWeight > 0
            ? Math.min(
                1,
                Math.max(0, (currentWeight - activeGlyph.startWeight) / activeGlyph.durationWeight)
              )
            : 1

        // Aktif harfi sağdan sola açılan maske ile çiz
        const clipX =
          activeGlyph.maxX - (activeGlyph.maxX - activeGlyph.minX + 24) * localT
        const clipW = (activeGlyph.maxX - activeGlyph.minX + 36) * localT + 4
        ctx.save()
        ctx.beginPath()
        ctx.rect(
          clipX,
          activeGlyph.minY - 16,
          clipW,
          activeGlyph.maxY - activeGlyph.minY + 32
        )
        ctx.clip()
        ctx.fill(glyphPaths[activeIdx])
        ctx.restore()

        // Kamış kalem imleci
        const penX = activeGlyph.maxX - (activeGlyph.maxX - activeGlyph.minX) * localT
        const penY =
          activeGlyph.minY +
          (activeGlyph.maxY - activeGlyph.minY) *
            (activeGlyph.isMark ? 0.5 : 0.35 + 0.3 * localT)

        ctx.save()
        ctx.translate(penX, penY)
        ctx.rotate((-38 * Math.PI) / 180)

        ctx.fillStyle = 'rgba(0,0,0,0.18)'
        ctx.beginPath()
        ctx.ellipse(14, -12, 18, 4, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#3a2312'
        ctx.strokeStyle = '#1c0f07'
        ctx.lineWidth = 0.9
        ctx.fill(penTip)
        ctx.stroke(penTip)

        ctx.fillStyle = inkColor
        ctx.beginPath()
        ctx.arc(1.5, 1.5, 2.6, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#8f5d30'
        ctx.strokeStyle = '#4a2c13'
        ctx.lineWidth = 1
        ctx.fill(penBody)
        ctx.stroke(penBody)

        ctx.strokeStyle = '#4a2c13'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(48, -19)
        ctx.lineTo(55, -6)
        ctx.stroke()
        ctx.restore()
      }

      ctx.restore()

      const frame = new VideoFrame(frameCanvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      })
      encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 })
      frame.close()

      // Kodlayıcı kuyruğu şişmesin, arayüz donmasın
      if (encoder.encodeQueueSize > 6) {
        while (encoder.encodeQueueSize > 2) {
          await new Promise<void>((resolve) => setTimeout(resolve, 4))
        }
      }
      if (i % 4 === 0) {
        onProgress?.(i / totalFrames)
        await nextFrame()
      }
    }

    await encoder.flush()
    if (encoderError) throw encoderError
    muxer.finalize()
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }

  onProgress?.(1)

  const { buffer } = muxer.target
  const blob = new Blob([buffer], { type: 'video/mp4' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${options.filenameBase || 'rika-hat-levhasi'}.mp4`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
