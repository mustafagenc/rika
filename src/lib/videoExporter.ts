/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { getAnimationDurationSec, getPenFrame, getPenLiftOffset, getPenShadow } from './penMotion'
import { drawTurkishSubtitleToCanvas, drawWatermarkToCanvas, ensurePaperTextureLoaded, renderPaperToCanvas } from './paperTextures'
import { triggerDownload, type ExportConfig } from './exporter'
import { buildLevhaMetadata, injectMp4Metadata } from './levhaMetadata'
import { encodeAudioBuffer, pickAudioCodec, renderSoundtrack } from './videoAudio'

export interface VideoExportOptions {
  /** Yazılış hızı çarpanı (0.5x, 1x, 2x) */
  speed: number
  /** Soluk meşk kılavuzu gösterilsin mi */
  showGhostGuide: boolean
  /** 0..1 ilerleme bildirimi */
  onProgress?: (ratio: number) => void
  filenameBase?: string
  /** Kamış kalem cızırtısı eklensin mi */
  penSound?: boolean
  /** Kullanıcının yüklediği arka plan müziği */
  music?: Blob | null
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
 * (H.264 / .mp4) Blob olarak üretir. Tüm işlem tarayıcı içinde gerçekleşir.
 */
export async function renderMp4Blob(config: ExportConfig, options: VideoExportOptions): Promise<Blob> {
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
  const { speed, showGhostGuide, onProgress, penSound = false, music = null } = options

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
  if (config.subtitleText && config.subtitleText.trim().length > 0) {
    drawTurkishSubtitleToCanvas(
      bgCtx,
      width,
      height,
      config.subtitleText,
      config.subtitleColor || '#4a3a28',
      showFrame && paperStyle !== 'seffaf',
      sx,
      config.subtitleSize ?? 'medium',
      Boolean(config.subtitleSingleLine)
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

  const drawSec = getAnimationDurationSec(doc) / Math.max(0.1, speed)
  const totalFrames = Math.ceil((INTRO_SEC + drawSec + OUTRO_SEC) * FPS)
  const frameDurationUs = Math.round(1_000_000 / FPS)

  // Ses kanalı (kalem cızırtısı + müzik): görüntüden önce hazırlanır, muxer ayarı buna göre kurulur
  const soundtrack = await renderSoundtrack(doc, {
    speed,
    introSec: INTRO_SEC,
    drawSec,
    totalSec: totalFrames / FPS,
    penSound,
    music,
  })
  const audioCodec = soundtrack ? await pickAudioCodec() : null
  if (soundtrack && !audioCodec) {
    throw new Error('Bu tarayıcı videoya ses eklemeyi desteklemiyor. Sesi kapatıp tekrar deneyin.')
  }

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height, frameRate: FPS },
    ...(soundtrack && audioCodec
      ? {
          audio: {
            codec: audioCodec.muxerCodec,
            numberOfChannels: soundtrack.numberOfChannels,
            sampleRate: soundtrack.sampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
    // AAC kodlayıcı ilk parçayı 0'dan biraz farklı zamanla verebilir
    firstTimestampBehavior: 'offset',
  })

  if (soundtrack && audioCodec) {
    await encodeAudioBuffer(soundtrack, audioCodec, (chunk, meta) => muxer.addAudioChunk(chunk, meta))
  }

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

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (encoderError) throw encoderError

      const tSec = i / FPS
      const progress = Math.min(1, Math.max(0, (tSec - INTRO_SEC) / drawSec))
      const penFrame = getPenFrame(doc, progress)
      const writing = !penFrame.finished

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

      // Tamamlanmış harfler
      ctx.fillStyle = inkColor
      for (let gi = 0; gi < penFrame.doneCount; gi++) {
        ctx.fill(glyphPaths[gi])
      }

      // Kısmen yazılan harf (eğik açılış kenarı)
      const partial = penFrame.partial
      const drawPartial = (fillStyle: string, alpha: number) => {
        if (!partial) return
        ctx.save()
        if (partial.polygon) {
          const pts = partial.polygon.split(' ').map((pair) => pair.split(',').map(Number))
          ctx.beginPath()
          pts.forEach(([px, py], pi) => (pi === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
          ctx.closePath()
          ctx.clip()
        }
        ctx.globalAlpha = alpha
        ctx.fillStyle = fillStyle
        ctx.fill(glyphPaths[partial.index])
        ctx.restore()
      }
      drawPartial(inkColor, 1)

      // Islak mürekkep parlaması
      for (const w of penFrame.wet) {
        ctx.save()
        ctx.globalAlpha = 0.2 * w.amount
        ctx.fillStyle = '#fff6de'
        ctx.fill(glyphPaths[w.index])
        ctx.restore()
      }
      drawPartial('#fff6de', 0.2)

      // Kamış kalem imleci
      if (writing) {
        const shadow = getPenShadow(penFrame.z)
        const lift = getPenLiftOffset(penFrame.z)

        ctx.save()
        ctx.fillStyle = `rgba(0,0,0,${shadow.opacity})`
        ctx.translate(penFrame.x + shadow.dx, penFrame.y + shadow.dy)
        ctx.rotate((-14 * Math.PI) / 180)
        ctx.beginPath()
        ctx.ellipse(0, 0, shadow.rx, shadow.ry, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        ctx.save()
        ctx.translate(penFrame.x + lift.dx, penFrame.y + lift.dy)
        ctx.rotate((penFrame.tiltDeg * Math.PI) / 180)

        ctx.fillStyle = '#3a2312'
        ctx.strokeStyle = '#1c0f07'
        ctx.lineWidth = 0.9
        ctx.fill(penTip)
        ctx.stroke(penTip)

        ctx.save()
        ctx.globalAlpha = 1 - penFrame.z * 0.6
        ctx.fillStyle = inkColor
        ctx.beginPath()
        ctx.arc(1.5, 1.5, 2.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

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
    widthPx: width,
    heightPx: height,
    snapshot: config.snapshot,
    preset: config.preset,
  })
  const enrichedMp4 = injectMp4Metadata(new Uint8Array(buffer), meta)
  return new Blob([enrichedMp4.buffer as ArrayBuffer], { type: 'video/mp4' })
}

/**
 * Üretilen H.264 MP4 videoyu dosya olarak indirir.
 */
export async function exportAsMp4(config: ExportConfig, options: VideoExportOptions): Promise<void> {
  const blob = await renderMp4Blob(config, options)
  triggerDownload(blob, `${options.filenameBase || 'rika-hat-levhasi'}.mp4`)
}
