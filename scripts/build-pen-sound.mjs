/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Video kalem sesi için kaynak kayıttan yalnızca yazı bölümlerini ayıklar.
 *
 * Kaynak: "Quill and Parchment.WAV", Nickh69 — Freesound #507864, CC0 1.0
 * https://freesound.org/people/Nickh69/sounds/507864/
 *
 * Kullanım (macOS, afconvert ile):
 *   afconvert -f WAVE -d LEI16@48000 -c 1 kaynak.mp3 /tmp/quill-mono.wav
 *   node scripts/build-pen-sound.mjs /tmp/quill-mono.wav /tmp/kalem-yazi.wav
 *   afconvert -f m4af -d aac -b 96000 /tmp/kalem-yazi.wav public/sounds/kalem-yazi.m4a
 *
 * Yapılanlar: 120 Hz altı uğultu kesilir, sessiz araları ve ani vuruşları (hokkaya
 * batırma, masaya değme) atar, kalan yazı parçalarını kısa geçişlerle birleştirir ve
 * ses yüksekliğini eşitler. Çıktı, kesintisiz "kalem yazıyor" sesidir; uygulama onu
 * kalemin kâğıda değdiği anlara göre açıp kapatır.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('Kullanım: node scripts/build-pen-sound.mjs girdi.wav çıktı.wav')
  process.exit(1)
}

function readMonoWav(path) {
  const buf = readFileSync(path)
  let pos = 12
  let sampleRate = 48000
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4)
    const len = buf.readUInt32LE(pos + 4)
    if (id === 'fmt ') {
      if (buf.readUInt16LE(pos + 10) !== 1 || buf.readUInt16LE(pos + 22) !== 16) {
        throw new Error('Girdi 16 bit tek kanallı WAV olmalı')
      }
      sampleRate = buf.readUInt32LE(pos + 12)
    }
    if (id === 'data') {
      const count = Math.floor(len / 2)
      const data = new Float32Array(count)
      for (let i = 0; i < count; i++) data[i] = buf.readInt16LE(pos + 8 + i * 2) / 32768
      return { sampleRate, data }
    }
    pos += 8 + len
  }
  throw new Error('WAV veri bölümü bulunamadı')
}

function writeMonoWav(path, sampleRate, data) {
  const buf = Buffer.alloc(44 + data.length * 2)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + data.length * 2, 4)
  buf.write('WAVE', 8)
  buf.write('fmt ', 12)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(data.length * 2, 40)
  for (let i = 0; i < data.length; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, data[i])) * 32767), 44 + i * 2)
  }
  writeFileSync(path, buf)
}

function highpass(data, sampleRate, freq) {
  const w0 = (2 * Math.PI * freq) / sampleRate
  const cos = Math.cos(w0)
  const alpha = Math.sin(w0) / (2 * 0.707)
  const a0 = 1 + alpha
  const b0 = (1 + cos) / 2 / a0
  const b1 = -(1 + cos) / a0
  const b2 = (1 + cos) / 2 / a0
  const a1 = (-2 * cos) / a0
  const a2 = (1 - alpha) / a0
  const out = new Float32Array(data.length)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < data.length; i++) {
    const x = data[i]
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1; x1 = x; y2 = y1; y1 = y
    out[i] = y
  }
  return out
}

const { sampleRate, data: raw } = readMonoWav(input)
const data = highpass(raw, sampleRate, 120)

// 20 ms pencerelerle ses düzeyi
const win = Math.round(sampleRate * 0.02)
const levels = []
for (let i = 0; i + win <= data.length; i += win) {
  let s = 0
  for (let j = i; j < i + win; j++) s += data[j] * data[j]
  levels.push(Math.sqrt(s / win))
}
const sorted = [...levels].sort((a, b) => a - b)
const floor = sorted[Math.floor(sorted.length * 0.2)]
const median = sorted[Math.floor(sorted.length * 0.5)]
const activeMin = Math.max(floor * 3, median * 1.2)
const spikeMax = sorted[Math.floor(sorted.length * 0.995)]

// Yazı pencereleri: gürültü tabanının belirgin üstünde, ani vuruşların altında
const active = levels.map((v) => v >= activeMin && v <= spikeMax)
// Vuruşun çevresini de at (yankısı kalmasın)
levels.forEach((v, i) => {
  if (v > spikeMax) for (let k = Math.max(0, i - 10); k < Math.min(levels.length, i + 25); k++) active[k] = false
})

// En az 120 ms süren parçaları al
const regions = []
let start = -1
for (let i = 0; i <= active.length; i++) {
  if (i < active.length && active[i]) {
    if (start < 0) start = i
  } else if (start >= 0) {
    if (i - start >= 6) regions.push([start * win, i * win])
    start = -1
  }
}

// Parçaları 12 ms'lik eşit güçlü geçişlerle birleştir
const fade = Math.round(sampleRate * 0.012)
const pieces = regions.map(([a, b]) => data.subarray(a, b))
const total = pieces.reduce((n, p) => n + p.length - fade, fade)
const out = new Float32Array(total)
let pos = 0
for (const piece of pieces) {
  for (let i = 0; i < piece.length; i++) {
    let g = 1
    if (i < fade) g = Math.sin((Math.PI / 2) * (i / fade))
    else if (i >= piece.length - fade) g = Math.cos((Math.PI / 2) * ((i - (piece.length - fade)) / fade))
    out[pos + i] += piece[i] * g
  }
  pos += piece.length - fade
}

// Ortalama yüksekliği eşitle (-20 dBFS RMS), tepeyi sınırla
let sumSq = 0
for (const v of out) sumSq += v * v
const rms = Math.sqrt(sumSq / out.length)
let gain = 0.1 / rms
let peak = 0
for (const v of out) peak = Math.max(peak, Math.abs(v * gain))
if (peak > 0.95) gain *= 0.95 / peak
for (let i = 0; i < out.length; i++) out[i] *= gain

writeMonoWav(output, sampleRate, out)
console.log(
  `${regions.length} parça, ${(out.length / sampleRate).toFixed(1)} sn yazı sesi ` +
    `(kaynak ${(data.length / sampleRate).toFixed(1)} sn), kazanç ${(20 * Math.log10(gain)).toFixed(1)} dB`
)
