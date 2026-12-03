/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { getPenFrame } from './penMotion'
import type { ShapedDocument } from './rikaShaper'

/**
 * MP4 videonun ses kanalı: kamış kalemin kâğıttaki sürtünme sesi ve kullanıcının yüklediği müzik.
 * Kalem sesi CC0 lisanslı gerçek bir kalem kaydından gelir (Nickh69 — Freesound #507864).
 * Ses yalnızca kalemin kâğıda değdiği anlarda, kalemin hızına göre yükselip alçalarak çalar.
 */

export const AUDIO_SAMPLE_RATE = 48_000
export const AUDIO_CHANNELS = 2
/** Yüklenebilecek en büyük müzik dosyası */
export const MAX_MUSIC_BYTES = 25 * 1024 * 1024

const ENVELOPE_RATE = 200
/** Kalem sesinin yazılış sırasındaki hedef ortalama yüksekliği (RMS, ≈ -23 dBFS) */
const PEN_TARGET_RMS = 0.07
const MUSIC_GAIN_WITH_PEN = 0.45
const MUSIC_GAIN_ALONE = 0.8
const MUSIC_FADE_IN_SEC = 0.5
const MUSIC_FADE_OUT_SEC = 1.5

export interface PenEnvelopeOptions {
  /** Yazılış hızı çarpanı */
  speed: number
  /** Videonun başındaki bekleme süresi */
  introSec: number
  /** Kalemin yazdığı süre (hız çarpanı uygulanmış) */
  drawSec: number
  /** Videonun toplam süresi */
  totalSec: number
  /** Saniyedeki zarf örneği sayısı */
  rate?: number
}

export interface PenSoundCurves {
  /** Saniyedeki örnek sayısı */
  rate: number
  /** 0..1 ses yüksekliği: kalem havadayken ve yazılış dışında sıfır */
  level: Float32Array
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Tık sesi olmasın: yükseliş ve sönüş yumuşatılır */
function smoothCurve(raw: Float32Array, rate: number, attackSec: number, releaseSec: number): Float32Array {
  const attack = 1 - Math.exp(-1 / (attackSec * rate))
  const release = 1 - Math.exp(-1 / (releaseSec * rate))
  const out = new Float32Array(raw.length)
  let level = 0
  for (let i = 0; i < raw.length; i++) {
    const target = raw[i]
    level += (target - level) * (target > level ? attack : release)
    out[i] = level < 1e-4 ? 0 : level
  }
  return out
}

/**
 * Kalem hareket modelinden ses yüksekliği eğrisini çıkarır (saniyede `rate` örnek).
 */
export function computePenSoundCurves(doc: ShapedDocument, options: PenEnvelopeOptions): PenSoundCurves {
  const rate = options.rate ?? ENVELOPE_RATE
  const count = Math.max(2, Math.ceil(options.totalSec * rate) + 1)
  const level = new Float32Array(count)
  if (doc.glyphs.length === 0 || options.drawSec <= 0) return { rate, level }

  // Kalem ucunun hızını levha boyutuna göre ölçekle
  const docSize = Math.max(1, Math.hypot(doc.width, doc.height))
  let prev: { x: number; y: number } | null = null
  let maxSpeed = 0
  const speeds = new Float32Array(count)
  const contacts = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const t = i / rate
    const progress = (t - options.introSec) / options.drawSec
    if (progress < 0 || progress >= 1) {
      prev = null
      continue
    }
    const frame = getPenFrame(doc, progress)
    if (frame.finished) {
      prev = null
      continue
    }
    // z: 0 = kâğıda temas, 1 = havada. Biraz kalkınca ses kesilsin.
    contacts[i] = clamp(1 - frame.z * 2.5, 0, 1)
    if (prev) {
      const v = (Math.hypot(frame.x - prev.x, frame.y - prev.y) * rate) / docSize
      speeds[i] = v
      if (contacts[i] > 0 && v > maxSpeed) maxSpeed = v
    }
    prev = { x: frame.x, y: frame.y }
  }

  const rawLevel = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    if (contacts[i] === 0) continue
    const speedNorm = maxSpeed > 0 ? clamp(speeds[i] / maxSpeed, 0, 1) : 0
    // Kalem kâğıda değdiği sürece hep duyulur; hızlanınca biraz artar
    rawLevel[i] = contacts[i] * (0.55 + 0.45 * Math.sqrt(speedNorm))
  }

  return { rate, level: smoothCurve(rawLevel, rate, 0.035, 0.09) }
}

/** Her çalıştırmada aynı sesi veren basit sözde rastgele üreteç (mulberry32) */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Kalem yazı sesi kaydı (public/sounds). Kaynak: Nickh69 — Freesound #507864, CC0 1.0 */
export const PEN_RECORDING_URL = '/sounds/kalem-yazi.m4a'
/** Bu yüksekliğin altı "kalem kalkıyor" sayılır */
const PEN_LIFT_LEVEL = 0.15

/**
 * Gerçek kalem kaydından kalemin hareketine uyan sesi üretir (tek kanal).
 * `recording` kesintisiz yazı sesidir. Kalem kâğıda her değdiğinde kaydın farklı bir
 * yerinden başlanır; böylece harfler birbirinin aynısı gibi duyulmaz.
 */
export function renderPenFromRecording(
  curves: PenSoundCurves,
  recording: Float32Array,
  sampleRate: number,
  length: number
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(length)
  if (recording.length === 0) return out
  const rand = seededRandom(0x52494b41)
  const lastIdx = curves.level.length - 1
  let readPos = 0
  let lifted = true
  let sumSq = 0
  let activeCount = 0

  for (let i = 0; i < length; i++) {
    const pos = (i / sampleRate) * curves.rate
    const k = Math.min(lastIdx - 1, Math.floor(pos))
    const f = clamp(pos - k, 0, 1)
    const level = curves.level[k] + (curves.level[k + 1] - curves.level[k]) * f

    // Kalem kalkmaya yaklaşınca (harf arası) bir sonraki temas yeni sayılır
    if (level < PEN_LIFT_LEVEL) lifted = true
    if (level <= 0) continue
    if (lifted && level >= PEN_LIFT_LEVEL) {
      // Yeni kalem teması: kaydın rastgele bir yerinden başla
      readPos = Math.floor(rand() * recording.length)
      lifted = false
    }
    const sample = recording[readPos] * level
    readPos = (readPos + 1) % recording.length
    out[i] = sample
    if (level > 0.3) {
      sumSq += sample * sample
      activeCount++
    }
  }

  // Yazılış sırasındaki ortalama yükseklik her levhada aynı kalsın
  if (activeCount > 0) {
    const rms = Math.sqrt(sumSq / activeCount)
    if (rms > 0) {
      const gain = PEN_TARGET_RMS / rms
      for (let i = 0; i < length; i++) out[i] *= gain
    }
  }
  return out
}

async function loadPenRecording(ctx: BaseAudioContext): Promise<Float32Array> {
  try {
    const response = await fetch(PEN_RECORDING_URL)
    if (!response.ok) throw new Error(String(response.status))
    const decoded = await ctx.decodeAudioData(await response.arrayBuffer())
    return decoded.getChannelData(0)
  } catch {
    throw new Error('Kalem sesi yüklenemedi. Bağlantınızı kontrol edin ya da kalem sesini kapatıp tekrar deneyin.')
  }
}

export interface SoundtrackOptions {
  speed: number
  introSec: number
  drawSec: number
  totalSec: number
  penSound: boolean
  music?: Blob | null
}

/**
 * Videonun ses kanalını tek bir AudioBuffer olarak hazırlar.
 * Ne kalem sesi ne müzik istenmişse null döner.
 */
export async function renderSoundtrack(doc: ShapedDocument, options: SoundtrackOptions): Promise<AudioBuffer | null> {
  const { penSound, music, totalSec } = options
  if (!penSound && !music) return null

  if (typeof OfflineAudioContext === 'undefined') {
    throw new Error('Bu tarayıcı videoya ses eklemeyi desteklemiyor. Sesi kapatıp tekrar deneyin.')
  }

  const length = Math.ceil(totalSec * AUDIO_SAMPLE_RATE)
  const ctx = new OfflineAudioContext(AUDIO_CHANNELS, length, AUDIO_SAMPLE_RATE)
  const master = ctx.createGain()
  master.connect(ctx.destination)

  if (penSound) {
    const curves = computePenSoundCurves(doc, options)
    if (curves.level.some((v) => v > 0)) {
      const recording = await loadPenRecording(ctx)
      const buffer = ctx.createBuffer(1, length, AUDIO_SAMPLE_RATE)
      buffer.copyToChannel(renderPenFromRecording(curves, recording, AUDIO_SAMPLE_RATE, length), 0)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(master)
      source.start(0)
    }
  }

  if (music) {
    if (music.size > MAX_MUSIC_BYTES) {
      throw new Error('Müzik dosyası çok büyük (en fazla 25 MB).')
    }
    let decoded: AudioBuffer
    try {
      decoded = await ctx.decodeAudioData(await music.arrayBuffer())
    } catch {
      throw new Error('Müzik dosyası okunamadı. MP3, M4A veya WAV dosyası deneyin.')
    }
    const source = ctx.createBufferSource()
    source.buffer = decoded
    source.loop = decoded.duration < totalSec

    const volume = penSound ? MUSIC_GAIN_WITH_PEN : MUSIC_GAIN_ALONE
    const fadeOut = Math.min(MUSIC_FADE_OUT_SEC, totalSec / 3)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, 0)
    gain.gain.linearRampToValueAtTime(volume, Math.min(MUSIC_FADE_IN_SEC, totalSec / 3))
    gain.gain.setValueAtTime(volume, totalSec - fadeOut)
    gain.gain.linearRampToValueAtTime(0, totalSec)

    source.connect(gain).connect(master)
    source.start(0)
  }

  const rendered = await ctx.startRendering()
  limitPeak(rendered, 0.89)
  return rendered
}

/** Çıtırtı ve müzik üst üste binince ses patlamasın: tepe değeri sınırın üstündeyse tümünü kıs */
function limitPeak(buffer: AudioBuffer, ceiling: number): void {
  let peak = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i])
      if (v > peak) peak = v
    }
  }
  if (peak <= ceiling) return
  const factor = ceiling / peak
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < data.length; i++) data[i] *= factor
  }
}

export interface ChosenAudioCodec {
  encoderConfig: AudioEncoderConfig
  muxerCodec: 'aac' | 'opus'
}

/**
 * Tarayıcının kodlayabildiği ses biçimini seçer: önce AAC (her yerde oynar), yoksa Opus.
 */
export async function pickAudioCodec(): Promise<ChosenAudioCodec | null> {
  if (typeof (globalThis as { AudioEncoder?: unknown }).AudioEncoder === 'undefined') return null
  const candidates: ChosenAudioCodec[] = [
    {
      encoderConfig: {
        codec: 'mp4a.40.2',
        sampleRate: AUDIO_SAMPLE_RATE,
        numberOfChannels: AUDIO_CHANNELS,
        bitrate: 160_000,
      },
      muxerCodec: 'aac',
    },
    {
      encoderConfig: {
        codec: 'opus',
        sampleRate: AUDIO_SAMPLE_RATE,
        numberOfChannels: AUDIO_CHANNELS,
        bitrate: 128_000,
      },
      muxerCodec: 'opus',
    },
  ]
  for (const candidate of candidates) {
    try {
      const support = await AudioEncoder.isConfigSupported(candidate.encoderConfig)
      if (support.supported) return candidate
    } catch {
      // sıradaki adayı dene
    }
  }
  return null
}

/**
 * AudioBuffer'ı seçilen biçimde kodlar ve her parçayı `onChunk` ile teslim eder.
 */
export async function encodeAudioBuffer(
  buffer: AudioBuffer,
  codec: ChosenAudioCodec,
  onChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void
): Promise<void> {
  let encoderError: Error | null = null
  const encoder = new AudioEncoder({
    output: onChunk,
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e))
    },
  })
  encoder.configure(codec.encoderConfig)

  const channels = buffer.numberOfChannels
  const channelData = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c))
  const blockFrames = 4096

  try {
    for (let offset = 0; offset < buffer.length; offset += blockFrames) {
      if (encoderError) throw encoderError
      const frames = Math.min(blockFrames, buffer.length - offset)
      const planar = new Float32Array(frames * channels)
      for (let c = 0; c < channels; c++) {
        planar.set(channelData[c].subarray(offset, offset + frames), c * frames)
      }
      const data = new AudioData({
        format: 'f32-planar',
        sampleRate: buffer.sampleRate,
        numberOfFrames: frames,
        numberOfChannels: channels,
        timestamp: Math.round((offset / buffer.sampleRate) * 1_000_000),
        data: planar,
      })
      encoder.encode(data)
      data.close()
    }
    await encoder.flush()
    if (encoderError) throw encoderError
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}
