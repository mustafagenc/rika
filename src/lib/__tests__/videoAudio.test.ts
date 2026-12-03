/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { describe, expect, it } from 'vitest'
import { getAnimationDurationSec } from '../penMotion'
import type { ShapedDocument, ShapedGlyphItem } from '../rikaShaper'
import { AUDIO_SAMPLE_RATE, computePenSoundCurves, renderPenFromRecording, renderSoundtrack } from '../videoAudio'

function glyph(i: number, minX: number): ShapedGlyphItem {
  return {
    id: `g${i}`,
    d: 'M0 0 L10 10',
    minX,
    maxX: minX + 80,
    minY: 200,
    maxY: 300,
    isMark: false,
    lineIndex: 0,
    writeOrder: i,
    durationWeight: 2,
    startWeight: i * 2,
    endWeight: i * 2 + 2,
  }
}

const doc: ShapedDocument = {
  width: 1000,
  height: 540,
  totalWeight: 6,
  lineCount: 1,
  glyphs: [glyph(0, 700), glyph(1, 450), glyph(2, 200)],
}

const RATE = 200
const INTRO = 0.5
const OUTRO = 2

function envelopeFor(d: ShapedDocument, speed = 1) {
  const drawSec = getAnimationDurationSec(d) / speed
  const totalSec = INTRO + drawSec + OUTRO
  const curves = computePenSoundCurves(d, { speed, introSec: INTRO, drawSec, totalSec, rate: RATE })
  return { drawSec, totalSec, curves, env: curves.level }
}

describe('kalem sesi zarfı', () => {
  it('giriş ve çıkışta sessiz, yazılış sırasında sesli', () => {
    const { drawSec, env } = envelopeFor(doc)
    const introEnd = Math.floor(INTRO * RATE)
    expect(Array.from(env.slice(0, introEnd)).every((v) => v === 0)).toBe(true)

    const outroStart = Math.ceil((INTRO + drawSec + 0.6) * RATE)
    expect(Math.max(...env.slice(outroStart))).toBeLessThan(0.01)

    const writing = Array.from(env.slice(introEnd, Math.floor((INTRO + drawSec) * RATE)))
    expect(Math.max(...writing)).toBeGreaterThan(0.3)
  })

  it('değerler 0..1 aralığında ve harf geçişlerinde ses düşer', () => {
    const { drawSec, env } = envelopeFor(doc)
    for (const v of env) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
    }
    const writing = Array.from(env.slice(Math.floor(INTRO * RATE), Math.floor((INTRO + drawSec) * RATE)))
    const peak = Math.max(...writing)
    // Kalem harfler arasında havalandığı için yazılış ortasında belirgin bir çukur olmalı
    const innerMin = Math.min(...writing.slice(10, -10))
    expect(innerMin).toBeLessThan(peak * 0.5)
  })

  it('boş levhada tamamen sessiz', () => {
    const empty: ShapedDocument = { width: 800, height: 400, glyphs: [], totalWeight: 0, lineCount: 0 }
    const { env } = envelopeFor(empty)
    expect(env.every((v) => v === 0)).toBe(true)
  })

  it('kayıt yalnızca kalem kâğıda değerken ve her temasta farklı yerden çalar', () => {
    const { drawSec, totalSec, curves } = envelopeFor(doc)
    const sr = AUDIO_SAMPLE_RATE
    // Sahte kayıt: her örnek kendi sırasını taşısın ki nereden okunduğu görülsün
    const recording = new Float32Array(sr * 2).map((_, i) => 0.1 + (i / (sr * 2)) * 0.8)
    const out = renderPenFromRecording(curves, recording, sr, Math.ceil(totalSec * sr))
    const slice = (a: number, b: number) => out.subarray(Math.floor(a * sr), Math.floor(b * sr))
    const rms = (a: Float32Array) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length)

    expect(Math.max(...slice(0, INTRO - 0.05).map(Math.abs))).toBe(0)
    expect(Math.max(...slice(INTRO + drawSec + 0.6, totalSec - 0.01).map(Math.abs))).toBeLessThan(0.01)
    const writing = rms(slice(INTRO + 0.2, INTRO + drawSec - 0.2))
    expect(writing).toBeGreaterThan(0.02)
    expect(writing).toBeLessThan(0.12)

    // Sahte kayıt sıralı olduğundan, kaydın başka yerine atlanan anlar ardışık örnekler arasında sıçrama yapar
    let jumps = 0
    for (let i = 1; i < out.length; i++) {
      if (out[i - 1] > 0 && out[i] > 0 && Math.abs(out[i] / out[i - 1] - 1) > 0.05) jumps++
    }
    expect(jumps).toBeGreaterThanOrEqual(2)
  })

  it('ses istenmemişse ses kanalı üretilmez', async () => {
    await expect(
      renderSoundtrack(doc, { speed: 1, introSec: INTRO, drawSec: 2, totalSec: 4.5, penSound: false, music: null })
    ).resolves.toBeNull()
  })
})
