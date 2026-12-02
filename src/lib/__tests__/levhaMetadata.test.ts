import { describe, expect, it } from 'vitest'
import { jsPDF } from 'jspdf'
import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import type { LevhaSnapshot } from '../history'
import { sanitizeLevhaSnapshot } from '../shareLink'
import {
  applyPdfMetadata,
  buildLevhaMetadata,
  buildSvgMetadataXml,
  buildXmpPacketXml,
  extractDesignSnapshotFromBytes,
  formatHijriDateTr,
  injectMp4Metadata,
  injectPngMetadata,
  injectWebpMetadata,
  RIKA_APP_URL,
  RIKA_COPYRIGHT_NOTICE,
  RIKA_CREATOR_NAME,
} from '../levhaMetadata'
import { SAMPLE_PRESETS } from '../presets'

// 1x1 şeffaf geçerli PNG (IHDR + IDAT + IEND)
const MINIMAL_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

function base64ToBytes(b64: string): Uint8Array {
  const bin = Buffer.from(b64, 'base64')
  return new Uint8Array(bin.buffer, bin.byteOffset, bin.byteLength)
}

function makeCustomSnapshot(): LevhaSnapshot {
  return sanitizeLevhaSnapshot(
    {
      sourceText: 'Edeb yâ Hû',
      manualOverrideText: 'ادب ياهو',
      langMode: 'tr-to-ota',
      showTurkishSubtitle: true,
      turkishSubtitleColor: '#7c1d1d',
      turkishSubtitleSize: 'large',
      canvasPreset: 'square-1x1',
      penNibMm: 3.4,
      lineHeight: 1.9,
      wordSpacing: 0.25,
      fontId: 'aref-bold',
      textAlign: 'center',
      paperStyle: 'ebru-hatip',
      showFrame: true,
      frameStyle: 'halkar',
      frameColor: '#dab65c',
      inkColor: '#1c140d',
    },
    DEFAULT_ATELIER_STATE
  )
}

describe('levhaMetadata — Dijital Künye, Telif (rikapp.tr) ve Round-Trip', () => {
  it('rikapp.tr telif künyesini, Hicrî tarihi ve tasarım bağlantısını üretir', () => {
    const snap = makeCustomSnapshot()
    const fixedDate = new Date('2026-12-02T13:00:00.000Z')
    const meta = buildLevhaMetadata({
      sourceText: snap.sourceText,
      rikaText: snap.manualOverrideText ?? '',
      subtitleText: 'Edeb yâ Hû',
      paperStyle: snap.paperStyle,
      showFrame: snap.showFrame,
      frameStyle: snap.frameStyle,
      frameColor: snap.frameColor,
      inkColor: snap.inkColor,
      widthPx: 2160,
      heightPx: 2160,
      snapshot: snap,
      createdAt: fixedDate,
    })

    expect(meta.creator).toBe(RIKA_CREATOR_NAME)
    expect(meta.copyrightNotice).toBe(RIKA_COPYRIGHT_NOTICE)
    expect(meta.copyrightNotice).toContain('rikapp.tr')
    expect(meta.copyrightNotice).toContain('hazırlanmıştır')
    expect(meta.hijriDate.length).toBeGreaterThan(4)
    expect(formatHijriDateTr(fixedDate)).toBe(meta.hijriDate)
    expect(meta.designUrl).toMatch(/^https:\/\/rikapp\.tr\/#tasarim=[A-Za-z0-9_-]+$/)
    expect(meta.craftSummary).toContain('3.4 mm kamış kalem')
    expect(meta.craftSummary).toContain('300 DPI')

    const xmp = buildXmpPacketXml(meta)
    expect(xmp).toContain('rikapp.tr')
    expect(xmp).toContain('rika:DesignURL=')
    expect(xmp).toContain('ادب ياهو')
  })

  it('PNG içine 300 DPI pHYs, tIME, iTXt ve XMP gömer; CRC32 ve round-trip geri yüklemeyi doğrular', () => {
    const snap = makeCustomSnapshot()
    const meta = buildLevhaMetadata({
      sourceText: snap.sourceText,
      rikaText: snap.manualOverrideText ?? '',
      paperStyle: snap.paperStyle,
      showFrame: snap.showFrame,
      frameStyle: snap.frameStyle,
      frameColor: snap.frameColor,
      inkColor: snap.inkColor,
      widthPx: 2160,
      heightPx: 2160,
      snapshot: snap,
    })

    const rawPng = base64ToBytes(MINIMAL_PNG_BASE64)
    const once = injectPngMetadata(rawPng, meta)
    // İkinci kez çağrıldığında eski pHYs/iTXt kayıtlarını çoğaltmadan güncellemeli
    const enriched = injectPngMetadata(once, meta)

    const view = new DataView(enriched.buffer, enriched.byteOffset, enriched.byteLength)
    const chunkTypes: string[] = []
    let physPpuX = 0
    let physUnit = -1
    let pos = 8

    while (pos + 12 <= enriched.byteLength) {
      const len = view.getUint32(pos, false)
      const type = String.fromCharCode(
        enriched[pos + 4],
        enriched[pos + 5],
        enriched[pos + 6],
        enriched[pos + 7]
      )
      chunkTypes.push(type)
      if (type === 'pHYs') {
        physPpuX = view.getUint32(pos + 8, false)
        physUnit = enriched[pos + 8 + 8]
      }
      pos += 12 + len
    }

    expect(pos).toBe(enriched.byteLength)
    expect(chunkTypes[0]).toBe('IHDR')
    expect(chunkTypes[chunkTypes.length - 1]).toBe('IEND')
    expect(chunkTypes.filter((t) => t === 'pHYs')).toHaveLength(1)
    expect(chunkTypes.filter((t) => t === 'tIME')).toHaveLength(1)
    expect(physPpuX).toBe(11811) // 300 DPI (~11811 px/metre)
    expect(physUnit).toBe(1)

    const restored = extractDesignSnapshotFromBytes(enriched)
    expect(restored).toEqual(snap)
  })

  it('SVG <metadata> bloğundan ve tam SVG dosyasından tasarımı geri yükler', () => {
    const snap = makeCustomSnapshot()
    const meta = buildLevhaMetadata({
      sourceText: snap.sourceText,
      rikaText: snap.manualOverrideText ?? '',
      paperStyle: snap.paperStyle,
      showFrame: snap.showFrame,
      frameStyle: snap.frameStyle,
      frameColor: snap.frameColor,
      inkColor: snap.inkColor,
      widthPx: 1080,
      heightPx: 1080,
      snapshot: snap,
    })

    const svgMeta = buildSvgMetadataXml(meta)
    const fullSvg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" data-rika-generator="${RIKA_APP_URL}">\n${svgMeta}\n</svg>`
    expect(fullSvg).toContain('<dc:creator>rikapp.tr</dc:creator>')
    expect(fullSvg).toContain('<rika:designUrl>')

    const restored = extractDesignSnapshotFromBytes(new TextEncoder().encode(fullSvg))
    expect(restored).toEqual(snap)
  })

  it('PDF belge özelliklerine rikapp.tr künyesini yazar ve PDF baytlarından tasarımı geri yükler', () => {
    const snap = makeCustomSnapshot()
    const meta = buildLevhaMetadata({
      sourceText: snap.sourceText,
      rikaText: snap.manualOverrideText ?? '',
      paperStyle: snap.paperStyle,
      showFrame: snap.showFrame,
      frameStyle: snap.frameStyle,
      frameColor: snap.frameColor,
      inkColor: snap.inkColor,
      widthPx: 3000,
      heightPx: 1620,
      snapshot: snap,
    })

    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [265, 143] })
    applyPdfMetadata(pdf, meta)
    const pdfBuffer = new Uint8Array(pdf.output('arraybuffer'))
    const pdfLatin1 = new TextDecoder('latin1').decode(pdfBuffer)
    const pdfUtf8 = new TextDecoder('utf-8', { fatal: false }).decode(pdfBuffer)

    expect(pdfLatin1).toContain('rikapp.tr')
    expect(pdfLatin1).toContain('/Type /Metadata /Subtype /XML')
    expect(pdfUtf8).toContain('<plus:LicensorName>rikapp.tr</plus:LicensorName>')
    expect(pdfUtf8).toContain('rika:OriginalScript="ادب ياهو"')
    const restored = extractDesignSnapshotFromBytes(pdfBuffer)
    expect(restored).toEqual(snap)
  })

  it('MP4 udta/ilst ve XMP kutularını stco offsetlerini bozmadan gömer ve tasarımı geri yükler', () => {
    const target = new ArrayBufferTarget()
    const muxer = new Muxer({
      target,
      video: { codec: 'avc', width: 320, height: 320, frameRate: 30 },
      fastStart: 'in-memory',
    })

    // Sahte fakat geçerli H.264 Annex-B / AVCC sample verisi ve decoderConfig
    const samplePayload = new Uint8Array([0x00, 0x00, 0x00, 0x05, 0x65, 0xaa, 0xbb, 0xcc, 0xdd])
    const avcC = new Uint8Array([
      0x01, 0x42, 0x00, 0x1e, 0xff, 0xe1, 0x00, 0x04, 0x67, 0x42, 0x00, 0x1e, 0x01, 0x00, 0x02,
      0x68, 0xce,
    ])
    muxer.addVideoChunkRaw(samplePayload, 'key', 0, 33333, {
      decoderConfig: {
        codec: 'avc1.42001e',
        codedWidth: 320,
        codedHeight: 320,
        description: avcC,
      },
    })
    muxer.finalize()

    const rawMp4 = new Uint8Array(target.buffer)
    const snap = makeCustomSnapshot()
    const meta = buildLevhaMetadata({
      sourceText: snap.sourceText,
      rikaText: snap.manualOverrideText ?? '',
      paperStyle: snap.paperStyle,
      showFrame: snap.showFrame,
      frameStyle: snap.frameStyle,
      frameColor: snap.frameColor,
      inkColor: snap.inkColor,
      widthPx: 320,
      heightPx: 320,
      snapshot: snap,
    })

    const enrichedMp4 = injectMp4Metadata(rawMp4, meta)
    const view = new DataView(enrichedMp4.buffer, enrichedMp4.byteOffset, enrichedMp4.byteLength)

    // Üst seviye kutuların boyut bütünlüğünü doğrula
    const topBoxes: string[] = []
    let pos = 0
    while (pos + 8 <= enrichedMp4.byteLength) {
      const sz = view.getUint32(pos, false)
      const tp = String.fromCharCode(
        enrichedMp4[pos + 4],
        enrichedMp4[pos + 5],
        enrichedMp4[pos + 6],
        enrichedMp4[pos + 7]
      )
      topBoxes.push(tp)
      pos += sz
    }
    expect(pos).toBe(enrichedMp4.byteLength)
    expect(topBoxes).toEqual(['ftyp', 'moov', 'mdat', 'uuid'])

    // Güncellenmiş stco offset'inin tam olarak samplePayload'a işaret ettiğini doğrula
    const findStcoFirstOffset = (buf: Uint8Array): number => {
      for (let i = 0; i + 16 <= buf.length; i++) {
        if (
          buf[i + 4] === 0x73 && // 's'
          buf[i + 5] === 0x74 && // 't'
          buf[i + 6] === 0x63 && // 'c'
          buf[i + 7] === 0x6f // 'o'
        ) {
          const dv = new DataView(buf.buffer, buf.byteOffset + i, 20)
          const count = dv.getUint32(12, false)
          if (count === 1) return dv.getUint32(16, false)
        }
      }
      return -1
    }

    const chunkOffset = findStcoFirstOffset(enrichedMp4)
    expect(chunkOffset).toBeGreaterThan(0)
    expect(enrichedMp4.slice(chunkOffset, chunkOffset + samplePayload.length)).toEqual(samplePayload)

    const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(enrichedMp4)
    expect(utf8Text).toContain('rikapp.tr')
    expect(utf8Text).toContain('hazırlanmıştır')

    const restored = extractDesignSnapshotFromBytes(enrichedMp4)
    expect(restored).toEqual(snap)
  })

  it('WebP RIFF container içine VP8X ve XMP metaverisi gömer ve tasarımı geri yükler', () => {
    // Minimal geçerli RIFF WEBP (VP8 chunk)
    const vp8Payload = new Uint8Array([0x30, 0x01, 0x00, 0x9d, 0x01, 0x2a, 0x84, 0x03, 0x84, 0x03])
    const rawWebp = new Uint8Array(12 + 8 + vp8Payload.length)
    const rawView = new DataView(rawWebp.buffer)
    rawWebp.set([0x52, 0x49, 0x46, 0x46], 0) // RIFF
    rawView.setUint32(4, 4 + 8 + vp8Payload.length, true)
    rawWebp.set([0x57, 0x45, 0x42, 0x50], 8) // WEBP
    rawWebp.set([0x56, 0x50, 0x38, 0x20], 12) // 'VP8 '
    rawView.setUint32(16, vp8Payload.length, true)
    rawWebp.set(vp8Payload, 20)

    const preset = SAMPLE_PRESETS[1] // Besmele
    const snap = makeCustomSnapshot()
    const meta = buildLevhaMetadata({
      sourceText: preset.input,
      rikaText: preset.input,
      paperStyle: 'aharli',
      showFrame: true,
      frameColor: '#9a7432',
      inkColor: '#181310',
      widthPx: 900,
      heightPx: 900,
      preset,
      snapshot: snap,
    })

    const enrichedWebp = injectWebpMetadata(rawWebp, meta)
    const view = new DataView(enrichedWebp.buffer, enrichedWebp.byteOffset, enrichedWebp.byteLength)

    // RIFF uzunluk kontrolü
    expect(view.getUint32(4, true) + 8).toBe(enrichedWebp.byteLength)
    // İlk chunk VP8X ve XMP bayrağı (0x04) açık olmalı
    const firstChunk = String.fromCharCode(
      enrichedWebp[12],
      enrichedWebp[13],
      enrichedWebp[14],
      enrichedWebp[15]
    )
    expect(firstChunk).toBe('VP8X')
    expect(enrichedWebp[20] & 0x04).toBe(0x04)

    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(enrichedWebp)
    expect(decoded).toContain('rikapp.tr')
    expect(decoded).toContain('Fâtiha Sûresi 1. Âyet')

    const restored = extractDesignSnapshotFromBytes(enrichedWebp)
    expect(restored).toEqual(snap)
  })
})
