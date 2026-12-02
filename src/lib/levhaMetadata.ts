/**
 * Rik'a Hat Atölyesi — Levha Dijital Künye, Telif (rikapp.tr) ve Dosya Metaveri Motoru
 * PNG (300 DPI pHYs + iTXt + XMP), SVG (RDF/Dublin Core), PDF, MP4 (udta/ilst + XMP) ve WebP (RIFF XMP)
 * gömme ve dosyadan tasarımı geri yükleme (round-trip) işlemlerini içerir.
 */
import type { InputLanguageMode } from './ottomanEngine'
import {
  FRAME_STYLES,
  INK_PRESETS,
  PAPER_COLOR_PRESETS,
  PAPER_STYLES,
  type FrameStyleId,
  type PaperStyleId,
} from './paperTextures'
import {
  CANVAS_PRESETS,
  RIKA_FONTS,
  type CanvasPresetId,
  type RikaFontId,
  type TextAlignOption,
} from './rikaShaper'
import { SAMPLE_PRESETS, type SamplePreset } from './presets'
import type { LevhaSnapshot } from './history'
import { buildShareableDesignUrl, parseDesignFromLocation } from './shareLink'
import { DEFAULT_ATELIER_STATE } from './atelierState'

export const RIKA_APP_DOMAIN = 'rikapp.tr'
export const RIKA_APP_URL = 'https://rikapp.tr'
export const RIKA_LICENSE_URL = 'https://rikapp.tr/LICENSE.txt'
export const RIKA_CREATOR_NAME = 'rikapp.tr'
export const RIKA_SOFTWARE_NAME = "Rik'a Hat Atölyesi (rikapp.tr)"
export const RIKA_CREDIT_LINE = "Rik'a Hat Atölyesi • rikapp.tr"
export const RIKA_COPYRIGHT_NOTICE =
  "rikapp.tr — Bu levha Rik'a Hat Atölyesi (https://rikapp.tr) uygulamasında hazırlanmıştır."
export const DEFAULT_EXPORT_DPI = 300

const ALIGN_LABELS: Record<TextAlignOption, string> = {
  center: 'Ortalı İstif',
  right: 'Sağa Yaslı',
  left: 'Sola Yaslı',
  justify: 'İki Yana Yaslı',
}

export interface LevhaMetadataInput {
  sourceText?: string
  rikaText?: string
  subtitleText?: string
  langMode?: InputLanguageMode
  paperStyle: PaperStyleId
  paperColor?: string
  textureIntensity?: number
  showFrame: boolean
  frameStyle?: FrameStyleId
  frameColor: string
  inkColor: string
  fontId?: RikaFontId
  penNibMm?: number
  lineHeight?: number
  wordSpacing?: number
  textAlign?: TextAlignOption
  canvasPreset?: CanvasPresetId
  widthPx: number
  heightPx: number
  dpi?: number
  snapshot?: LevhaSnapshot
  preset?: SamplePreset | null
  createdAt?: Date
}

export interface LevhaMetadataPayload {
  title: string
  rikaText: string
  transliteration: string
  subtitleText: string
  note: string
  sourceAuthor: string
  category: string
  languages: string[]
  keywords: string[]
  scriptStyle: string
  fontName: string
  penNibMm: number
  alignLabel: string
  paperName: string
  inkLabel: string
  frameLabel: string
  canvasPresetName: string
  widthPx: number
  heightPx: number
  dpi: number
  craftSummary: string
  description: string
  creator: string
  software: string
  creditLine: string
  copyrightNotice: string
  siteUrl: string
  licenseUrl: string
  designUrl?: string
  createdAtIso: string
  createdAtDate: Date
  hijriDate: string
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function sanitizeControlChars(text: string): string {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
}

export function formatHijriDateTr(date: Date = new Date()): string {
  const locales = ['tr-TR-u-ca-islamic-umalqura', 'tr-TR-u-ca-islamic']
  for (const locale of locales) {
    try {
      const formatted = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date)
      if (formatted && !formatted.includes('Invalid')) {
        return formatted
          .replace(/^hicr[iî]\s+/i, '')
          .replace(/\s*AH$/i, '')
          .trim()
      }
    } catch {
      // Sıradaki takvim yerelini dene
    }
  }
  return ''
}

function firstMeaningfulLine(text: string, maxLen = 90): string {
  const line =
    text
      .split(/\r?\n/)
      .map((l) => sanitizeControlChars(l))
      .find((l) => l.length > 0) ?? ''
  if (!line) return ''
  return line.length > maxLen ? `${line.slice(0, maxLen - 1)}…` : line
}

export function buildLevhaMetadata(input: LevhaMetadataInput): LevhaMetadataPayload {
  const createdAtDate = input.createdAt ?? new Date()
  const createdAtIso = createdAtDate.toISOString()
  const hijriDate = formatHijriDateTr(createdAtDate)
  const dpi = input.dpi ?? DEFAULT_EXPORT_DPI

  const rawSource = sanitizeControlChars(input.sourceText ?? input.snapshot?.sourceText ?? '')
  const matchedPreset =
    input.preset ??
    (rawSource ? (SAMPLE_PRESETS.find((p) => p.input.trim() === rawSource) ?? null) : null)

  const rikaText = sanitizeControlChars(
    input.rikaText ??
      input.snapshot?.manualOverrideText ??
      (matchedPreset?.mode === 'direct-arabic' ? matchedPreset.input : '')
  )

  const transliteration = sanitizeControlChars(
    matchedPreset?.reading || rawSource || input.subtitleText || ''
  )
  const subtitleText = sanitizeControlChars(input.subtitleText ?? '')
  const note = sanitizeControlChars(matchedPreset?.note ?? '')
  const sourceAuthor = sanitizeControlChars(matchedPreset?.source ?? '')
  const category = sanitizeControlChars(matchedPreset?.category ?? '')

  const title =
    sanitizeControlChars(matchedPreset?.title ?? '') ||
    firstMeaningfulLine(rawSource) ||
    firstMeaningfulLine(subtitleText) ||
    firstMeaningfulLine(rikaText) ||
    "Rik'a Hat Levhası"

  const isArabic =
    matchedPreset?.mode === 'direct-arabic' ||
    input.langMode === 'direct-arabic' ||
    input.snapshot?.langMode === 'direct-arabic'
  const languages = isArabic ? ['ar', 'tr'] : ['ota', 'tr']

  const fontId = input.fontId ?? input.snapshot?.fontId ?? 'aref-regular'
  const fontMeta = RIKA_FONTS.find((f) => f.id === fontId) ?? RIKA_FONTS[0]
  const penNibMm = input.penNibMm ?? input.snapshot?.penNibMm ?? 2.5
  const textAlign = input.textAlign ?? input.snapshot?.textAlign ?? 'center'
  const alignLabel = ALIGN_LABELS[textAlign] ?? 'Ortalı İstif'

  const paperMeta = PAPER_STYLES.find((p) => p.id === input.paperStyle)
  const paperColorHex = (input.paperColor ?? input.snapshot?.paperColor ?? '').toLowerCase()
  const paperColorMeta = paperColorHex
    ? PAPER_COLOR_PRESETS.find((c) => c.color.toLowerCase() === paperColorHex)
    : undefined
  const paperName =
    input.paperStyle === 'duz-renk'
      ? paperColorMeta
        ? `Düz Zemin (${paperColorMeta.name} ${paperColorHex})`
        : `Düz Zemin (${paperColorHex || '#f7f1e3'})`
      : (paperMeta?.name ?? input.paperStyle)

  const inkHex = input.inkColor.toLowerCase()
  const inkMeta = INK_PRESETS.find((i) => i.color.toLowerCase() === inkHex)
  const inkLabel = inkMeta ? `${inkMeta.name} (${inkHex})` : inkHex

  const effectiveFrame = input.showFrame && input.paperStyle !== 'seffaf'
  const frameStyleId = input.frameStyle ?? input.snapshot?.frameStyle ?? 'klasik'
  const frameMeta = FRAME_STYLES.find((f) => f.id === frameStyleId)
  const frameLabel = effectiveFrame
    ? `${frameMeta?.name ?? frameStyleId} (${input.frameColor.toLowerCase()})`
    : 'Çerçevesiz'

  const presetId = input.canvasPreset ?? input.snapshot?.canvasPreset ?? 'auto'
  const canvasMeta = CANVAS_PRESETS.find((c) => c.id === presetId) ?? CANVAS_PRESETS[0]

  let designUrl: string | undefined
  if (input.snapshot) {
    try {
      designUrl = buildShareableDesignUrl(input.snapshot, DEFAULT_ATELIER_STATE, `${RIKA_APP_URL}/`)
    } catch {
      designUrl = undefined
    }
  }

  const craftParts = [
    `Hat: Rik'a (${fontMeta.name}, ${penNibMm} mm kamış kalem, ${alignLabel})`,
    `Zemin: ${paperName}`,
    `Mürekkep: ${inkLabel}`,
    `Tezhip/Cetvel: ${frameLabel}`,
    `Boyut: ${input.widthPx}×${input.heightPx} px (${dpi} DPI)`,
  ]
  if (hijriDate) {
    craftParts.push(`Hicrî: ${hijriDate}`)
  }
  const craftSummary = craftParts.join(' • ')

  const descParts: string[] = []
  if (transliteration && transliteration !== title) {
    descParts.push(`${title} — "${transliteration}"`)
  } else {
    descParts.push(title)
  }
  if (note) {
    descParts.push(note)
  } else if (subtitleText && subtitleText !== transliteration) {
    descParts.push(subtitleText)
  }
  if (sourceAuthor) {
    descParts.push(`Kaynak: ${sourceAuthor}.`)
  }
  descParts.push(RIKA_COPYRIGHT_NOTICE)
  const description = descParts.join(' | ')

  const keywordSet = new Set<string>([
    "Rik'a Hat",
    'Hat Sanatı',
    isArabic ? 'Arapça Kaligrafi' : 'Osmanlıca',
    'Kaligrafi',
    RIKA_APP_DOMAIN,
    paperMeta?.name ?? '',
    category,
    sourceAuthor,
    ...(matchedPreset?.tags ?? []),
  ])
  const keywords = Array.from(keywordSet)
    .map((k) => k.trim())
    .filter((k) => k.length > 0)

  return {
    title,
    rikaText,
    transliteration,
    subtitleText,
    note,
    sourceAuthor,
    category,
    languages,
    keywords,
    scriptStyle: "Rik'a",
    fontName: fontMeta.name,
    penNibMm,
    alignLabel,
    paperName,
    inkLabel,
    frameLabel,
    canvasPresetName: canvasMeta.name,
    widthPx: input.widthPx,
    heightPx: input.heightPx,
    dpi,
    craftSummary,
    description,
    creator: RIKA_CREATOR_NAME,
    software: RIKA_SOFTWARE_NAME,
    creditLine: RIKA_CREDIT_LINE,
    copyrightNotice: RIKA_COPYRIGHT_NOTICE,
    siteUrl: RIKA_APP_URL,
    licenseUrl: RIKA_LICENSE_URL,
    designUrl,
    createdAtIso,
    createdAtDate,
    hijriDate,
  }
}

/**
 * Adobe XMP / IPTC / Dublin Core / Google Images Licensable uyumlu XML paketi üretir.
 */
export function buildXmpPacketXml(meta: LevhaMetadataPayload): string {
  const subjectsXml = meta.keywords.map((kw) => `            <rdf:li>${escapeXml(kw)}</rdf:li>`).join('\n')
  const langsXml = meta.languages.map((lg) => `            <rdf:li>${escapeXml(lg)}</rdf:li>`).join('\n')

  const extraAttrs = [
    `rika:Generator="${escapeXml(meta.software)}"`,
    `rika:SiteURL="${escapeXml(meta.siteUrl)}"`,
    `rika:ScriptStyle="${escapeXml(meta.scriptStyle)}"`,
    `rika:FontName="${escapeXml(meta.fontName)}"`,
    `rika:PenNibMm="${meta.penNibMm}"`,
    `rika:PaperStyle="${escapeXml(meta.paperName)}"`,
    `rika:Ink="${escapeXml(meta.inkLabel)}"`,
    `rika:Frame="${escapeXml(meta.frameLabel)}"`,
    `rika:CraftSummary="${escapeXml(meta.craftSummary)}"`,
    meta.hijriDate ? `rika:HijriDate="${escapeXml(meta.hijriDate)}"` : '',
    meta.rikaText ? `rika:OriginalScript="${escapeXml(meta.rikaText)}"` : '',
    meta.transliteration ? `rika:Transliteration="${escapeXml(meta.transliteration)}"` : '',
    meta.subtitleText ? `rika:Subtitle="${escapeXml(meta.subtitleText)}"` : '',
    meta.sourceAuthor ? `rika:SourceAuthor="${escapeXml(meta.sourceAuthor)}"` : '',
    meta.designUrl ? `rika:DesignURL="${escapeXml(meta.designUrl)}"` : '',
  ]
    .filter(Boolean)
    .join('\n      ')

  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:xmp="http://ns.adobe.com/xap/1.0/"
      xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
      xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
      xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/"
      xmlns:rika="https://rikapp.tr/ns/1.0/"
      xmp:CreatorTool="${escapeXml(meta.software)}"
      xmp:CreateDate="${escapeXml(meta.createdAtIso)}"
      xmp:MetadataDate="${escapeXml(meta.createdAtIso)}"
      xmpRights:Marked="True"
      xmpRights:WebStatement="${escapeXml(meta.siteUrl)}"
      photoshop:Credit="${escapeXml(meta.creditLine)}"
      photoshop:Source="${escapeXml(meta.siteUrl)}"
      ${extraAttrs}>
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapeXml(meta.title)}</rdf:li>
        </rdf:Alt>
      </dc:title>
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapeXml(meta.description)}</rdf:li>
        </rdf:Alt>
      </dc:description>
      <dc:creator>
        <rdf:Seq>
          <rdf:li>${escapeXml(meta.creator)}</rdf:li>
        </rdf:Seq>
      </dc:creator>
      <dc:rights>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapeXml(meta.copyrightNotice)}</rdf:li>
        </rdf:Alt>
      </dc:rights>
      <xmpRights:UsageTerms>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapeXml(`${meta.copyrightNotice} Lisans: ${meta.licenseUrl}`)}</rdf:li>
        </rdf:Alt>
      </xmpRights:UsageTerms>
      <dc:subject>
        <rdf:Bag>
${subjectsXml}
        </rdf:Bag>
      </dc:subject>
      <dc:language>
        <rdf:Bag>
${langsXml}
        </rdf:Bag>
      </dc:language>
      <plus:Licensor>
        <rdf:Seq>
          <rdf:li rdf:parseType="Resource">
            <plus:LicensorName>${escapeXml(meta.creator)}</plus:LicensorName>
            <plus:LicensorURL>${escapeXml(meta.siteUrl)}</plus:LicensorURL>
          </rdf:li>
        </rdf:Seq>
      </plus:Licensor>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`
}

/**
 * SVG çıktısı için erişilebilir `<title>`, `<desc>` ve RDF/Dublin Core `<metadata>` bloğu üretir.
 */
export function buildSvgMetadataXml(meta: LevhaMetadataPayload): string {
  const subjectsXml = meta.keywords.map((kw) => `          <rdf:li>${escapeXml(kw)}</rdf:li>`).join('\n')
  const descBody = [meta.description, meta.craftSummary].filter(Boolean).join(' — ')

  return `  <title>${escapeXml(`${meta.title} — Rik'a Hat Levhası (${RIKA_APP_DOMAIN})`)}</title>
  <desc>${escapeXml(descBody)}</desc>
  <metadata>
    <rdf:RDF
      xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:cc="http://creativecommons.org/ns#"
      xmlns:rika="https://rikapp.tr/ns/1.0/">
      <cc:Work rdf:about="${escapeXml(meta.designUrl || meta.siteUrl)}">
        <dc:title>${escapeXml(meta.title)}</dc:title>
        <dc:description>${escapeXml(meta.description)}</dc:description>
        <dc:creator>${escapeXml(meta.creator)}</dc:creator>
        <dc:publisher>${escapeXml(meta.software)}</dc:publisher>
        <dc:rights>${escapeXml(meta.copyrightNotice)}</dc:rights>
        <dc:date>${escapeXml(meta.createdAtIso)}</dc:date>
        <dc:format>image/svg+xml</dc:format>
        <dc:language>${escapeXml(meta.languages[0] ?? 'ota')}</dc:language>
        <cc:attributionName>${escapeXml(meta.creditLine)}</cc:attributionName>
        <cc:attributionURL rdf:resource="${escapeXml(meta.siteUrl)}" />
        <cc:license rdf:resource="${escapeXml(meta.licenseUrl)}" />
        <rika:craftSummary>${escapeXml(meta.craftSummary)}</rika:craftSummary>
        ${meta.rikaText ? `<rika:originalScript>${escapeXml(meta.rikaText)}</rika:originalScript>` : ''}
        ${meta.transliteration ? `<rika:transliteration>${escapeXml(meta.transliteration)}</rika:transliteration>` : ''}
        ${meta.hijriDate ? `<rika:hijriDate>${escapeXml(meta.hijriDate)}</rika:hijriDate>` : ''}
        ${meta.designUrl ? `<rika:designUrl>${escapeXml(meta.designUrl)}</rika:designUrl>` : ''}
        <dc:subject>
          <rdf:Bag>
${subjectsXml}
          </rdf:Bag>
        </dc:subject>
      </cc:Work>
    </rdf:RDF>
  </metadata>`
}

// ============================================================================
// PNG (300 DPI pHYs + tIME + UTF-8 iTXt + XMP) Binary Enjektörü
// ============================================================================

const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function computeCrc32(typeBytes: Uint8Array, dataBytes: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < typeBytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ typeBytes[i]) & 0xff] ^ (crc >>> 8)
  }
  for (let i = 0; i < dataBytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ dataBytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function asciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length)
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0x7f
  }
  return out
}

function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeArr = asciiBytes(type)
  const chunk = new Uint8Array(4 + 4 + data.length + 4)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length, false)
  chunk.set(typeArr, 4)
  chunk.set(data, 8)
  view.setUint32(8 + data.length, computeCrc32(typeArr, data), false)
  return chunk
}

function buildPngPhysChunk(dpi: number): Uint8Array {
  const pixelsPerMeter = Math.max(1, Math.round(dpi / 0.0254))
  const data = new Uint8Array(9)
  const view = new DataView(data.buffer)
  view.setUint32(0, pixelsPerMeter, false)
  view.setUint32(4, pixelsPerMeter, false)
  data[8] = 1 // 1 = metre birimi
  return buildPngChunk('pHYs', data)
}

function buildPngTimeChunk(date: Date): Uint8Array {
  const data = new Uint8Array(7)
  const view = new DataView(data.buffer)
  view.setUint16(0, date.getUTCFullYear(), false)
  data[2] = date.getUTCMonth() + 1
  data[3] = date.getUTCDate()
  data[4] = date.getUTCHours()
  data[5] = date.getUTCMinutes()
  data[6] = date.getUTCSeconds()
  return buildPngChunk('tIME', data)
}

function buildPngItxtChunk(keyword: string, utf8Value: string, langTag = ''): Uint8Array {
  const enc = new TextEncoder()
  const keyBytes = asciiBytes(keyword.slice(0, 79))
  const langBytes = asciiBytes(langTag)
  const valBytes = enc.encode(utf8Value)

  // keyword + \0 + compressionFlag(0) + compressionMethod(0) + langTag + \0 + translatedKeyword("") + \0 + text
  const data = new Uint8Array(keyBytes.length + 1 + 2 + langBytes.length + 1 + 1 + valBytes.length)
  let offset = 0
  data.set(keyBytes, offset)
  offset += keyBytes.length
  data[offset++] = 0 // null separator
  data[offset++] = 0 // compression flag = 0 (uncompressed)
  data[offset++] = 0 // compression method = 0
  data.set(langBytes, offset)
  offset += langBytes.length
  data[offset++] = 0 // lang tag null terminator
  data[offset++] = 0 // translated keyword null terminator
  data.set(valBytes, offset)

  return buildPngChunk('iTXt', data)
}

function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array {
  let total = 0
  for (const a of arrays) total += a.byteLength
  const out = new Uint8Array(total)
  let pos = 0
  for (const a of arrays) {
    out.set(a, pos)
    pos += a.byteLength
  }
  return out
}

/**
 * PNG bayt dizisine 300 DPI `pHYs`, `tIME`, `XML:com.adobe.xmp` ve zengin `iTXt` künye alanlarını gömer.
 */
export function injectPngMetadata(pngBytes: Uint8Array, meta: LevhaMetadataPayload): Uint8Array {
  if (pngBytes.byteLength < 33) return pngBytes
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (pngBytes[i] !== PNG_SIGNATURE[i]) return pngBytes
  }

  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength)
  const ihdrLen = view.getUint32(8, false)
  const ihdrType = String.fromCharCode(pngBytes[12], pngBytes[13], pngBytes[14], pngBytes[15])
  if (ihdrType !== 'IHDR') return pngBytes
  const ihdrEnd = 8 + 4 + 4 + ihdrLen + 4
  if (ihdrEnd > pngBytes.byteLength) return pngBytes

  const xmpXml = buildXmpPacketXml(meta)
  const textEntries: Array<[string, string, string?]> = [
    ['XML:com.adobe.xmp', xmpXml],
    ['Title', meta.title, 'tr'],
    ['Author', meta.creator],
    ['Copyright', meta.copyrightNotice, 'tr'],
    ['Description', meta.description, 'tr'],
    ['Software', meta.software],
    ['Source', meta.siteUrl],
    ['Creation Time', meta.createdAtIso],
    ['Comment', meta.craftSummary, 'tr'],
  ]
  if (meta.rikaText) {
    textEntries.push(['Rika-Script', meta.rikaText, meta.languages[0] ?? 'ota'])
  }
  if (meta.transliteration) {
    textEntries.push(['Rika-Transliteration', meta.transliteration, 'tr'])
  }
  if (meta.sourceAuthor) {
    textEntries.push(['Rika-Source-Author', meta.sourceAuthor, 'tr'])
  }
  if (meta.designUrl) {
    textEntries.push(['Rika-Design-URL', meta.designUrl])
  }

  const injectedChunks: Uint8Array[] = [
    buildPngPhysChunk(meta.dpi),
    buildPngTimeChunk(meta.createdAtDate),
    ...textEntries.map(([k, v, lang]) => buildPngItxtChunk(k, v, lang ?? '')),
  ]

  const managedKeys = new Set(textEntries.map(([k]) => k))
  const keptTailChunks: Uint8Array[] = []
  let pos = ihdrEnd

  while (pos + 12 <= pngBytes.byteLength) {
    const chunkLen = view.getUint32(pos, false)
    const chunkEnd = pos + 12 + chunkLen
    if (chunkEnd > pngBytes.byteLength) {
      keptTailChunks.push(pngBytes.subarray(pos))
      break
    }
    const cType = String.fromCharCode(
      pngBytes[pos + 4],
      pngBytes[pos + 5],
      pngBytes[pos + 6],
      pngBytes[pos + 7]
    )

    let shouldDrop = cType === 'pHYs' || cType === 'tIME'
    if (!shouldDrop && (cType === 'iTXt' || cType === 'tEXt' || cType === 'zTXt')) {
      const dataStart = pos + 8
      let nulIdx = dataStart
      const maxScan = Math.min(dataStart + chunkLen, dataStart + 80)
      while (nulIdx < maxScan && pngBytes[nulIdx] !== 0) nulIdx++
      const key = new TextDecoder('latin1').decode(pngBytes.subarray(dataStart, nulIdx))
      if (managedKeys.has(key)) shouldDrop = true
    }

    if (!shouldDrop) {
      keptTailChunks.push(pngBytes.subarray(pos, chunkEnd))
    }
    pos = chunkEnd
  }

  return concatUint8Arrays([pngBytes.subarray(0, ihdrEnd), ...injectedChunks, ...keptTailChunks])
}

export async function injectPngBlobMetadata(
  blob: Blob,
  meta: LevhaMetadataPayload
): Promise<Blob> {
  const buf = await blob.arrayBuffer()
  const enriched = injectPngMetadata(new Uint8Array(buf), meta)
  return new Blob([enriched.buffer as ArrayBuffer], { type: 'image/png' })
}

// ============================================================================
// WebP (RIFF VP8X + XMP Chunk) Binary Enjektörü
// ============================================================================

function readFourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3])
}

function buildRiffChunk(fourcc: string, payload: Uint8Array): Uint8Array {
  const pad = payload.byteLength % 2 === 1 ? 1 : 0
  const out = new Uint8Array(8 + payload.byteLength + pad)
  const view = new DataView(out.buffer)
  out.set(asciiBytes(fourcc), 0)
  view.setUint32(4, payload.byteLength, true)
  out.set(payload, 8)
  return out
}

/**
 * WebP RIFF container içerisine standart `VP8X` XMP bayrağı ve `XMP ` metaveri chunk'ı gömer.
 */
export function injectWebpMetadata(webpBytes: Uint8Array, meta: LevhaMetadataPayload): Uint8Array {
  if (webpBytes.byteLength < 20) return webpBytes
  if (readFourCC(webpBytes, 0) !== 'RIFF' || readFourCC(webpBytes, 8) !== 'WEBP') {
    return webpBytes
  }

  const view = new DataView(webpBytes.buffer, webpBytes.byteOffset, webpBytes.byteLength)
  const chunks: Array<{ fourcc: string; payload: Uint8Array }> = []
  let pos = 12

  while (pos + 8 <= webpBytes.byteLength) {
    const fourcc = readFourCC(webpBytes, pos)
    const size = view.getUint32(pos + 4, true)
    const dataStart = pos + 8
    const dataEnd = dataStart + size
    if (dataEnd > webpBytes.byteLength) return webpBytes
    chunks.push({ fourcc, payload: webpBytes.subarray(dataStart, dataEnd) })
    pos = dataEnd + (size % 2 === 1 ? 1 : 0)
  }

  if (chunks.length === 0) return webpBytes

  const xmpPayload = new TextEncoder().encode(buildXmpPacketXml(meta))
  const filteredChunks = chunks.filter((c) => c.fourcc !== 'XMP ')
  const hasAlpha = filteredChunks.some(
    (c) => c.fourcc === 'ALPH' || c.fourcc === 'VP8L'
  )

  if (filteredChunks[0]?.fourcc === 'VP8X' && filteredChunks[0].payload.byteLength >= 10) {
    const vp8xPayload = new Uint8Array(filteredChunks[0].payload)
    vp8xPayload[0] |= 0x04 // Bit 2: XMP metadata flag
    filteredChunks[0] = { fourcc: 'VP8X', payload: vp8xPayload }
  } else {
    const w = Math.max(1, Math.min(16777216, Math.round(meta.widthPx))) - 1
    const h = Math.max(1, Math.min(16777216, Math.round(meta.heightPx))) - 1
    const vp8xPayload = new Uint8Array(10)
    vp8xPayload[0] = 0x04 | (hasAlpha ? 0x10 : 0x00)
    vp8xPayload[4] = w & 0xff
    vp8xPayload[5] = (w >>> 8) & 0xff
    vp8xPayload[6] = (w >>> 16) & 0xff
    vp8xPayload[7] = h & 0xff
    vp8xPayload[8] = (h >>> 8) & 0xff
    vp8xPayload[9] = (h >>> 16) & 0xff
    filteredChunks.unshift({ fourcc: 'VP8X', payload: vp8xPayload })
  }

  filteredChunks.push({ fourcc: 'XMP ', payload: xmpPayload })

  const encodedChunks = filteredChunks.map((c) => buildRiffChunk(c.fourcc, c.payload))
  let bodyLen = 4 // 'WEBP'
  for (const c of encodedChunks) bodyLen += c.byteLength

  const header = new Uint8Array(12)
  header.set(asciiBytes('RIFF'), 0)
  new DataView(header.buffer).setUint32(4, bodyLen, true)
  header.set(asciiBytes('WEBP'), 8)

  return concatUint8Arrays([header, ...encodedChunks])
}

// ============================================================================
// MP4 (ISO-BMFF moov/udta/meta/ilst + trailing XMP uuid) Enjektörü
// ============================================================================

const XMP_UUID_BYTES = new Uint8Array([
  0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8,
  0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac,
])

function buildMp4Box(typeBytes: Uint8Array, childrenOrData: Uint8Array[]): Uint8Array {
  const body = concatUint8Arrays(childrenOrData)
  const out = new Uint8Array(8 + body.byteLength)
  new DataView(out.buffer).setUint32(0, out.byteLength, false)
  out.set(typeBytes, 4)
  out.set(body, 8)
  return out
}

function buildIlstTextItem(tagBytes: Uint8Array, text: string): Uint8Array {
  const utf8 = new TextEncoder().encode(text)
  const dataHeader = new Uint8Array(8)
  const view = new DataView(dataHeader.buffer)
  view.setUint32(0, 1, false) // type = 1 (UTF-8 text)
  view.setUint32(4, 0, false) // locale = 0
  const dataBox = buildMp4Box(asciiBytes('data'), [dataHeader, utf8])
  return buildMp4Box(tagBytes, [dataBox])
}

function buildMp4UdtaBox(meta: LevhaMetadataPayload): Uint8Array {
  // hdlr fullBox: version/flags(4) + pre_defined(4) + 'mdir'(4) + 'appl'(4) + reserved(8) + name('\0')
  const hdlrPayload = new Uint8Array(4 + 4 + 4 + 4 + 8 + 1)
  hdlrPayload.set(asciiBytes('mdir'), 8)
  hdlrPayload.set(asciiBytes('appl'), 12)
  const hdlrBox = buildMp4Box(asciiBytes('hdlr'), [hdlrPayload])

  const commentParts = [
    meta.craftSummary,
    meta.rikaText ? `Hat Metni: ${meta.rikaText}` : '',
    meta.designUrl ? `Düzenle: ${meta.designUrl}` : `Atölye: ${meta.siteUrl}`,
  ].filter(Boolean)

  const ilstItems: Uint8Array[] = [
    buildIlstTextItem(new Uint8Array([0xa9, 0x6e, 0x61, 0x6d]), meta.title), // ©nam
    buildIlstTextItem(new Uint8Array([0xa9, 0x41, 0x52, 0x54]), meta.creator), // ©ART
    buildIlstTextItem(new Uint8Array([0xa9, 0x74, 0x6f, 0x6f]), meta.software), // ©too
    buildIlstTextItem(asciiBytes('cprt'), meta.copyrightNotice), // cprt
    buildIlstTextItem(asciiBytes('desc'), meta.description), // desc
    buildIlstTextItem(new Uint8Array([0xa9, 0x63, 0x6d, 0x74]), commentParts.join(' | ')), // ©cmt
    buildIlstTextItem(new Uint8Array([0xa9, 0x64, 0x61, 0x79]), meta.createdAtIso.slice(0, 10)), // ©day
  ]

  const ilstBox = buildMp4Box(asciiBytes('ilst'), ilstItems)
  const metaFullBoxHeader = new Uint8Array(4) // version=0, flags=0
  const metaBox = buildMp4Box(asciiBytes('meta'), [metaFullBoxHeader, hdlrBox, ilstBox])
  return buildMp4Box(asciiBytes('udta'), [metaBox])
}

const MP4_CONTAINER_BOXES = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf'])

function shiftChunkOffsetsInBox(buf: Uint8Array, start: number, end: number, delta: number): boolean {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  let pos = start
  while (pos + 8 <= end) {
    const size32 = view.getUint32(pos, false)
    let boxSize = size32
    let headerSize = 8
    if (size32 === 1) {
      if (pos + 16 > end) return false
      const hi = view.getUint32(pos + 8, false)
      const lo = view.getUint32(pos + 12, false)
      boxSize = hi * 4294967296 + lo
      headerSize = 16
    } else if (size32 === 0) {
      boxSize = end - pos
    }
    if (boxSize < headerSize || pos + boxSize > end) return false

    const type = readFourCC(buf, pos + 4)
    if (type === 'stco') {
      if (boxSize < headerSize + 8) return false
      const count = view.getUint32(pos + headerSize + 4, false)
      const tableStart = pos + headerSize + 8
      if (tableStart + count * 4 > pos + boxSize) return false
      for (let i = 0; i < count; i++) {
        const cur = view.getUint32(tableStart + i * 4, false)
        const next = cur + delta
        if (next > 0xffffffff) return false
        view.setUint32(tableStart + i * 4, next >>> 0, false)
      }
    } else if (type === 'co64') {
      if (boxSize < headerSize + 8) return false
      const count = view.getUint32(pos + headerSize + 4, false)
      const tableStart = pos + headerSize + 8
      if (tableStart + count * 8 > pos + boxSize) return false
      for (let i = 0; i < count; i++) {
        const off = tableStart + i * 8
        const hi = view.getUint32(off, false)
        const lo = view.getUint32(off + 4, false)
        const next = hi * 4294967296 + lo + delta
        view.setUint32(off, Math.floor(next / 4294967296) >>> 0, false)
        view.setUint32(off + 4, (next >>> 0), false)
      }
    } else if (MP4_CONTAINER_BOXES.has(type)) {
      if (!shiftChunkOffsetsInBox(buf, pos + headerSize, pos + boxSize, delta)) {
        return false
      }
    }
    pos += boxSize
  }
  return true
}

/**
 * MP4 (ISO-BMFF) dosyasına QuickTime/iTunes uyumlu `moov/udta/meta/ilst` atomları
 * ve XMP `uuid` kutusu gömer.
 */
export function injectMp4Metadata(mp4Bytes: Uint8Array, meta: LevhaMetadataPayload): Uint8Array {
  if (mp4Bytes.byteLength < 16) return mp4Bytes
  const view = new DataView(mp4Bytes.buffer, mp4Bytes.byteOffset, mp4Bytes.byteLength)

  const boxes: Array<{ type: string; start: number; end: number; headerSize: number }> = []
  let pos = 0
  while (pos + 8 <= mp4Bytes.byteLength) {
    const size32 = view.getUint32(pos, false)
    let boxSize = size32
    let headerSize = 8
    if (size32 === 1) {
      if (pos + 16 > mp4Bytes.byteLength) return mp4Bytes
      boxSize = view.getUint32(pos + 8, false) * 4294967296 + view.getUint32(pos + 12, false)
      headerSize = 16
    } else if (size32 === 0) {
      boxSize = mp4Bytes.byteLength - pos
    }
    if (boxSize < headerSize || pos + boxSize > mp4Bytes.byteLength) return mp4Bytes
    boxes.push({
      type: readFourCC(mp4Bytes, pos + 4),
      start: pos,
      end: pos + boxSize,
      headerSize,
    })
    pos += boxSize
  }

  const moovIdx = boxes.findIndex((b) => b.type === 'moov')
  const mdatIdx = boxes.findIndex((b) => b.type === 'mdat')
  const xmpBytes = new TextEncoder().encode(buildXmpPacketXml(meta))
  const xmpUuidBox = buildMp4Box(asciiBytes('uuid'), [XMP_UUID_BYTES, xmpBytes])

  if (moovIdx === -1 || boxes[moovIdx].headerSize !== 8) {
    return concatUint8Arrays([mp4Bytes, xmpUuidBox])
  }

  const moov = boxes[moovIdx]
  // Zaten udta varsa yalnızca XMP ekle
  let cPos = moov.start + moov.headerSize
  while (cPos + 8 <= moov.end) {
    const cSize = view.getUint32(cPos, false)
    if (cSize < 8 || cPos + cSize > moov.end) break
    if (readFourCC(mp4Bytes, cPos + 4) === 'udta') {
      return concatUint8Arrays([mp4Bytes, xmpUuidBox])
    }
    cPos += cSize
  }

  const udtaBox = buildMp4UdtaBox(meta)
  const moovBodyCopy = new Uint8Array(mp4Bytes.subarray(moov.start + 8, moov.end))

  // moov kutusu mdat kutusundan önce geliyorsa (fastStart) stco/co64 offset'lerini udta boyutu kadar kaydır
  if (mdatIdx !== -1 && moovIdx < mdatIdx) {
    const ok = shiftChunkOffsetsInBox(moovBodyCopy, 0, moovBodyCopy.byteLength, udtaBox.byteLength)
    if (!ok) {
      return concatUint8Arrays([mp4Bytes, xmpUuidBox])
    }
  }

  const newMoovBox = buildMp4Box(asciiBytes('moov'), [moovBodyCopy, udtaBox])
  return concatUint8Arrays([
    mp4Bytes.subarray(0, moov.start),
    newMoovBox,
    mp4Bytes.subarray(moov.end),
    xmpUuidBox,
  ])
}

// ============================================================================
// PDF Belge Metaverisi Uygulayıcı
// ============================================================================

export interface PdfMetadataTarget {
  setProperties(props: {
    title?: string
    subject?: string
    author?: string
    keywords?: string
    creator?: string
  }): unknown
  addMetadata?(metadata: string, rawXml?: boolean): unknown
}

export function applyPdfMetadata(pdf: PdfMetadataTarget, meta: LevhaMetadataPayload): void {
  const keywordItems = [
    ...meta.keywords,
    meta.hijriDate ? `Hicrî: ${meta.hijriDate}` : '',
    meta.designUrl ? `DesignURL: ${meta.designUrl}` : '',
  ].filter(Boolean)

  pdf.setProperties({
    title: `${meta.title} — Rik'a Hat Levhası (${RIKA_APP_DOMAIN})`,
    subject: `${meta.description} | ${meta.craftSummary}`,
    author: `${RIKA_CREATOR_NAME} — ${RIKA_SOFTWARE_NAME}`,
    keywords: keywordItems.join(', '),
    creator: meta.software,
  })

  if (typeof pdf.addMetadata === 'function') {
    pdf.addMetadata(buildXmpPacketXml(meta), true)
  }
}

// ============================================================================
// Dosyadan Tasarımı Geri Yükleme ("Görselden Tasarımı Aç" — Round-Trip)
// ============================================================================

const DESIGN_TOKEN_REGEX = /[?#]tasarim=([A-Za-z0-9_-]{8,})/

function extractDesignUrlFromPngBytes(bytes: Uint8Array): string | null {
  if (bytes.byteLength < 33) return null
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return null
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let pos = 8
  while (pos + 12 <= bytes.byteLength) {
    const len = view.getUint32(pos, false)
    const end = pos + 12 + len
    if (end > bytes.byteLength) break
    const type = readFourCC(bytes, pos + 4)
    if (type === 'iTXt') {
      const data = bytes.subarray(pos + 8, pos + 8 + len)
      let nul = 0
      while (nul < data.length && data[nul] !== 0) nul++
      const key = new TextDecoder('latin1').decode(data.subarray(0, nul))
      if (key === 'Rika-Design-URL' && nul + 3 <= data.length && data[nul + 1] === 0) {
        let p = nul + 3
        while (p < data.length && data[p] !== 0) p++ // langTag
        p++
        while (p < data.length && data[p] !== 0) p++ // translatedKeyword
        p++
        if (p <= data.length) {
          return new TextDecoder('utf-8').decode(data.subarray(p)).trim()
        }
      }
    }
    pos = end
  }
  return null
}

/**
 * PNG, SVG, PDF, MP4 veya WebP bayt dizisinden gömülü `#tasarim=...` verisini çıkarıp
 * doğrulanmış `LevhaSnapshot` döndürür; tasarım metaverisi yoksa `null` döner.
 */
export function extractDesignSnapshotFromBytes(
  bytes: Uint8Array,
  defaults: LevhaSnapshot = DEFAULT_ATELIER_STATE
): LevhaSnapshot | null {
  const fromPng = extractDesignUrlFromPngBytes(bytes)
  if (fromPng) {
    try {
      const url = new URL(fromPng, RIKA_APP_URL)
      const parsed = parseDesignFromLocation(url, defaults)
      if (parsed) return parsed
    } catch {
      // Genel taramaya düş
    }
  }

  // Metin tabanlı (SVG, PDF Info, XMP, MP4 ilst) alanlarda `#tasarim=...` bağlantısını tara
  const textSample = new TextDecoder('latin1').decode(bytes)
  let match = textSample.match(DESIGN_TOKEN_REGEX)
  if (!match?.[1]) {
    // jsPDF, Latin-1 dışı karakter (ör. Arapça) içeren Info alanlarını UTF-16BE yazar;
    // ASCII bağlantının her karakterinden önce gelen NUL baytlarını atarak yeniden tara
    match = textSample.replace(/\u0000/g, '').match(DESIGN_TOKEN_REGEX)
  }
  if (!match?.[1]) return null

  return parseDesignFromLocation({ hash: `#tasarim=${match[1]}`, search: '' }, defaults)
}

export async function extractDesignSnapshotFromFile(
  file: Blob,
  defaults: LevhaSnapshot = DEFAULT_ATELIER_STATE
): Promise<LevhaSnapshot | null> {
  const buf = await file.arrayBuffer()
  return extractDesignSnapshotFromBytes(new Uint8Array(buf), defaults)
}
