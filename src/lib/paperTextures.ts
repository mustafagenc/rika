/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
export type PaperStyleId =
  | 'aharli'
  | 'eskitme-abadi'
  | 'zerefsan-fildisi'
  | 'keten-dokulu'
  | 'nohudi-abadi'
  | 'ebru-hafif'
  | 'ebru-klasik'
  | 'ebru-gelgit'
  | 'ebru-tarakli'
  | 'ebru-gul'
  | 'ebru-bulbul'
  | 'ebru-hatip'
  | 'ebru-somaki'
  | 'ebru-neftli'
  | 'zumrut-zer'
  | 'ebru-gece'
  | 'bordo-zer'
  | 'duz-renk'
  | 'seffaf'
  | 'ozel-gorsel'

export interface PaperStyle {
  id: PaperStyleId
  name: string
  subtitle: string
  category: 'Klasik Kağıt' | 'Ebru Sanatı' | 'Koyu Levha' | 'Diğer'
  baseColor: string
  secondaryColor: string
  borderColor: string
  recommendedInk: string
  textureUrl?: string
  defaultIntensity?: number
  isDark?: boolean
  isTransparent?: boolean
  hasFrame?: boolean
}

export const PAPER_STYLES: PaperStyle[] = [
  {
    id: 'aharli',
    name: 'Aharlı Kağıt',
    subtitle: 'Yumurta akı ve çay ile terbiye edilmiş klasik sarımtırak hat kağıdı',
    category: 'Klasik Kağıt',
    baseColor: '#efe2c4',
    secondaryColor: '#dbc596',
    borderColor: '#b5945b',
    recommendedInk: '#181310',
    hasFrame: true,
  },
  {
    id: 'eskitme-abadi',
    name: 'Eskitme Âbâdî',
    subtitle: 'Kenarları yaşlandırılmış, su yolu çizgili tarihi el yapımı kağıt dokusu',
    category: 'Klasik Kağıt',
    baseColor: '#e7d3ad',
    secondaryColor: '#c7a774',
    borderColor: '#8d6834',
    recommendedInk: '#1c140d',
    hasFrame: true,
  },
  {
    id: 'zerefsan-fildisi',
    name: 'Zerefşânlı Fildişi',
    subtitle: 'Aydınlık fildişi kağıt üzerine ince altın varak (zer-efşân) serpmeli levha',
    category: 'Klasik Kağıt',
    baseColor: '#faf5eb',
    secondaryColor: '#ede2cd',
    borderColor: '#c9a968',
    recommendedInk: '#1a1715',
    hasFrame: true,
  },
  {
    id: 'keten-dokulu',
    name: 'Ham Keten & Pamuk',
    subtitle: 'Doğal çapraz keten lifli mat dokulu sanat kağıdı',
    category: 'Klasik Kağıt',
    baseColor: '#f3ede1',
    secondaryColor: '#e2d8c5',
    borderColor: '#a6906a',
    recommendedInk: '#1c1917',
    hasFrame: true,
  },
  {
    id: 'nohudi-abadi',
    name: 'Nohûdî Âbâdî',
    subtitle: 'Mühre ile parlatılmış sıcak nohûdî sarı klasik hat kağıdı',
    category: 'Klasik Kağıt',
    baseColor: '#ecd2a2',
    secondaryColor: '#d4b073',
    borderColor: '#9b7236',
    recommendedInk: '#19120b',
    hasFrame: true,
  },
  {
    id: 'ebru-hafif',
    name: 'Hafif (Yazılı) Ebru',
    subtitle: 'Hattatların üzerine doğrudan yazı yazdığı kumlu ve bulutsu hafif ebru',
    category: 'Ebru Sanatı',
    baseColor: '#f5efe2',
    secondaryColor: '#e6dac3',
    borderColor: '#a78852',
    recommendedInk: '#181310',
    textureUrl: '/textures/ebru-hafif.webp',
    defaultIntensity: 1,
    hasFrame: true,
  },
  {
    id: 'ebru-klasik',
    name: 'Battal Ebru',
    subtitle: 'Toprak, lahor çividi ve aşı boyası tonlarında öd damarlı geleneksel battal ebru',
    category: 'Ebru Sanatı',
    baseColor: '#efe4cf',
    secondaryColor: '#dcc9a9',
    borderColor: '#8c6d3f',
    recommendedInk: '#171310',
    textureUrl: '/textures/ebru-klasik.webp',
    defaultIntensity: 0.82,
    hasFrame: true,
  },
  {
    id: 'ebru-gelgit',
    name: 'Şal & Gelgit Ebru',
    subtitle: 'Biz ile ileri-geri ve S-kıvrımlı çekilmiş geleneksel şal ve gelgit ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#f2e7d3',
    secondaryColor: '#dfd0b4',
    borderColor: '#8f6e3c',
    recommendedInk: '#17120e',
    textureUrl: '/textures/ebru-gelgit.webp',
    defaultIntensity: 0.85,
    hasFrame: true,
  },
  {
    id: 'ebru-tarakli',
    name: 'Taraklı Ebru',
    subtitle: 'İnce ebru tarağıyla çekilmiş tüy kemerli klasik cilt ve levha ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#efe4d0',
    secondaryColor: '#dac8ab',
    borderColor: '#8b6f43',
    recommendedInk: '#161310',
    textureUrl: '/textures/ebru-tarakli.webp',
    defaultIntensity: 0.82,
    hasFrame: true,
  },
  {
    id: 'ebru-gul',
    name: 'Gül Kurusu Ebru',
    subtitle: 'Sıcak gül kurusu ve krem tonlarında yumuşak bülbülyuvası ve battal ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#f5e8df',
    secondaryColor: '#e4cec1',
    borderColor: '#9e6f56',
    recommendedInk: '#211310',
    textureUrl: '/textures/ebru-gul.webp',
    defaultIntensity: 0.88,
    hasFrame: true,
  },
  {
    id: 'ebru-bulbul',
    name: 'Bülbülyuvası Ebru',
    subtitle: 'Biz ile dıştan içe helezonik sarılmış geleneksel bülbülyuvası Türk ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#f0e3d2',
    secondaryColor: '#dcc8af',
    borderColor: '#8f6c43',
    recommendedInk: '#18120e',
    textureUrl: '/textures/ebru-bulbul.webp',
    defaultIntensity: 0.8,
    hasFrame: true,
  },
  {
    id: 'ebru-hatip',
    name: 'Hatip Ebrusu',
    subtitle: 'Hafif zemin üzerine çarkıfelek, yürek ve halkalı hatip ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#f7f1e3',
    secondaryColor: '#ebe0c9',
    borderColor: '#9c7b4b',
    recommendedInk: '#181310',
    textureUrl: '/textures/ebru-hatip.webp',
    defaultIntensity: 0.72,
    hasFrame: true,
  },
  {
    id: 'ebru-somaki',
    name: 'Somakî Ebru',
    subtitle: 'İnce taş damarlı ve kum serpmeli açık somakî mermer ebrusu',
    category: 'Ebru Sanatı',
    baseColor: '#f5eee0',
    secondaryColor: '#e5d9c4',
    borderColor: '#9a7b4f',
    recommendedInk: '#171310',
    textureUrl: '/textures/ebru-somaki.webp',
    defaultIntensity: 0.9,
    hasFrame: true,
  },
  {
    id: 'ebru-neftli',
    name: 'Neftli Battal Ebru',
    subtitle: 'Neft serpmeli gözenekli ve narin ağ dokulu klasik neftli ebru',
    category: 'Ebru Sanatı',
    baseColor: '#f4ecde',
    secondaryColor: '#e3d5be',
    borderColor: '#947449',
    recommendedInk: '#181310',
    textureUrl: '/textures/ebru-neftli.webp',
    defaultIntensity: 0.84,
    hasFrame: true,
  },
  {
    id: 'zumrut-zer',
    name: 'Zümrüt & Zer Levha',
    subtitle: 'Koyu dergâh zümrüdü üzerine altın serpme (zer-endûd) klasik levha',
    category: 'Koyu Levha',
    baseColor: '#112922',
    secondaryColor: '#0a1a15',
    borderColor: '#cfb062',
    recommendedInk: '#e7c675',
    isDark: true,
    hasFrame: true,
  },
  {
    id: 'ebru-gece',
    name: 'Lâcivert & Zer Ebru',
    subtitle: 'Gece lâciverdi battal ve şal ebru üzerine zer-efşân altın varak serpmeli levha',
    category: 'Koyu Levha',
    baseColor: '#131d2e',
    secondaryColor: '#0c1320',
    borderColor: '#c8a253',
    recommendedInk: '#e5c16c',
    textureUrl: '/textures/ebru-gece.webp',
    defaultIntensity: 1,
    isDark: true,
    hasFrame: true,
  },
  {
    id: 'bordo-zer',
    name: 'Lâl / Bordo & Zer',
    subtitle: 'Derin Osmanlı lâli ve bordo hareli zemin üzerine altın varak serpmeli levha',
    category: 'Koyu Levha',
    baseColor: '#2d0f17',
    secondaryColor: '#17060b',
    borderColor: '#d1b062',
    recommendedInk: '#e7c675',
    isDark: true,
    hasFrame: true,
  },
  {
    id: 'duz-renk',
    name: 'Düz Renk',
    subtitle: 'Seçilen tek renk ile sade ve modern levha arka planı',
    category: 'Diğer',
    baseColor: '#f7f1e3',
    secondaryColor: '#f7f1e3',
    borderColor: '#9a7432',
    recommendedInk: '#181310',
    hasFrame: true,
  },
  {
    id: 'seffaf',
    name: 'Şeffaf Zemin',
    subtitle: 'Tasarım programları ve baskı için arkaplansız çıktı',
    category: 'Diğer',
    baseColor: 'transparent',
    secondaryColor: 'transparent',
    borderColor: 'transparent',
    recommendedInk: '#181310',
    isTransparent: true,
    hasFrame: false,
  },
  {
    id: 'ozel-gorsel',
    name: 'Özel Görsel',
    subtitle: 'Cihazınızdan seçtiğiniz özel fotoğraf veya doku (hiçbir sunucuya yüklenmez)',
    category: 'Diğer',
    baseColor: '#f5efe2',
    secondaryColor: '#e6dac3',
    borderColor: '#9a7432',
    recommendedInk: '#181310',
    defaultIntensity: 0.85,
    hasFrame: true,
  },
]

export interface InkPreset {
  id: string
  name: string
  color: string
}

export const PAPER_COLOR_PRESETS: InkPreset[] = [
  { id: 'beyaz', name: 'Saf Beyaz', color: '#ffffff' },
  { id: 'fildisi', name: 'Fildişi', color: '#f7f1e3' },
  { id: 'krem', name: 'Sıcak Krem', color: '#efe2c4' },
  { id: 'kum', name: 'Kum Beji', color: '#e4d4b7' },
  { id: 'adacayi', name: 'Açık Adaçayı', color: '#e4ece3' },
  { id: 'pudra', name: 'Pudra Gül', color: '#f3e3df' },
  { id: 'buz', name: 'Buz Mavisi', color: '#e2eaf2' },
  { id: 'siyah', name: 'Mat Siyah', color: '#161310' },
  { id: 'antrasit', name: 'Antrasit', color: '#232120' },
  { id: 'lacivert', name: 'Gece Lâcivert', color: '#131d2e' },
  { id: 'zumrut', name: 'Dergâh Zümrüdü', color: '#112922' },
  { id: 'bordo', name: 'Osmanlı Bordo', color: '#2d0f17' },
  { id: 'murdum', name: 'Mürdüm', color: '#2c1626' },
]

export const TURKISH_SUBTITLE_COLOR_PRESETS: InkPreset[] = [
  { id: 'kahve', name: 'Klasik Kahve', color: '#4a3a28' },
  { id: 'siyah', name: 'İs Siyahı', color: '#181310' },
  { id: 'surh', name: 'Lâl / Bordo', color: '#7c1d1d' },
  { id: 'lacivert', name: 'Lâcivert', color: '#183059' },
  { id: 'altin', name: 'Altın (Zer)', color: '#d4af53' },
  { id: 'krem', name: 'Krem / Fildişi', color: '#e9dcc4' },
]

export const INK_PRESETS: InkPreset[] = [
  { id: 'is', name: 'İs Mürekkebi', color: '#181310' },
  { id: 'surh', name: 'Lâl / Surh', color: '#7c1d1d' },
  { id: 'asi', name: 'Aşı Boyası', color: '#8c381c' },
  { id: 'ceviz', name: 'Ceviz Kabuğu', color: '#472d18' },
  { id: 'lacivert', name: 'Çivit Lâcivert', color: '#183059' },
  { id: 'firuze', name: 'Fîrûze', color: '#145b69' },
  { id: 'zumrut', name: 'Zümrüt Yeşili', color: '#144536' },
  { id: 'erguvan', name: 'Erguvân', color: '#531c45' },
  { id: 'zer', name: 'Altın Varak (Zer)', color: '#d4af53' },
  { id: 'tebesir', name: 'Beyaz Mürekkep', color: '#f5efe4' },
]

export const FRAME_COLOR_PRESETS: InkPreset[] = [
  { id: 'altin', name: 'Klasik Altın (Zer)', color: '#9a7432' },
  { id: 'acik-altin', name: 'Parlak Altın', color: '#dab65c' },
  { id: 'bakir', name: 'Kızıl Altın / Bakır', color: '#9e522a' },
  { id: 'surh', name: 'Surh (Lâl)', color: '#862222' },
  { id: 'lacivert', name: 'Bedahşî Lâcivert', color: '#1f3f73' },
  { id: 'firuze', name: 'Fîrûze', color: '#196472' },
  { id: 'zumrut', name: 'Zümrüt', color: '#1b5441' },
  { id: 'erguvan', name: 'Erguvân', color: '#5f214f' },
  { id: 'gumus', name: 'Gümüş (Sim)', color: '#9aa3ad' },
]

export type FrameStyleId =
  | 'klasik'
  | 'tek-cetvel'
  | 'kuzulu'
  | 'kosebent'
  | 'zencirek'
  | 'dendanli'
  | 'pervaz'
  | 'halkar'
  | 'kubbe-kemer'
  | 'selcuklu-yildiz'

export interface FrameStyleMeta {
  id: FrameStyleId
  name: string
  subtitle: string
}

export const FRAME_STYLES: FrameStyleMeta[] = [
  {
    id: 'klasik',
    name: 'Klasik Rûmî',
    subtitle: 'Çift çizgili cetvel ve zarif rûmî köşe kıvrımları',
  },
  {
    id: 'tek-cetvel',
    name: 'İnce Tek Cetvel',
    subtitle: 'Sade meşk levhaları için tek ince çizgi ve köşe noktası',
  },
  {
    id: 'kuzulu',
    name: 'Sade Kuzulu',
    subtitle: 'İnce-kalın-ince üçlü klasik el yazması cetveli',
  },
  {
    id: 'kosebent',
    name: 'Selçuklu Köşebent',
    subtitle: 'İşlemeli köşebent üçgenleri ve kenar durak gülleri',
  },
  {
    id: 'zencirek',
    name: 'Zencirek Örgü',
    subtitle: 'Çift cetvel arası geleneksel elmas zencirek kuşağı',
  },
  {
    id: 'dendanli',
    name: 'Dendanlı Kemer',
    subtitle: 'İçbükey oymalı klasik levha köşesi ve tığ süslemeleri',
  },
  {
    id: 'pervaz',
    name: 'Kalın Pervaz',
    subtitle: 'Tahrirli geniş tezhip kuşağı ve köşe penç motifleri',
  },
  {
    id: 'halkar',
    name: 'Halkârî İnci',
    subtitle: 'Çift cetvel arası ince inci nokta dizisi ve köşe penç gülü',
  },
  {
    id: 'kubbe-kemer',
    name: 'Kubbe & Tığlı Kemer',
    subtitle: 'Kırık kemerli köşeler, köşe tığları ve kenar tepelikleri',
  },
  {
    id: 'selcuklu-yildiz',
    name: 'Sekizgen Yıldız',
    subtitle: 'Köşelerde ve kenar ortalarında sekiz köşeli Selçuklu yıldızı',
  },
]

export const WATERMARK_TEXT = "Rik'a Hat Atölyesi • www.rikapp.tr"

// --- Gerçek Ebru Görsel Önbelleği & Yükleyici ---
const loadedTextures = new Map<PaperStyleId, HTMLImageElement>()
const loadingTexturePromises = new Map<PaperStyleId, Promise<HTMLImageElement | null>>()
const textureListeners = new Set<() => void>()

// --- Kullanıcının Seçtiği Düz Arka Plan Rengi ---
let customSolidColor = '#f7f1e3'

export function setCustomPaperColor(hex: string): void {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return
  if (customSolidColor.toLowerCase() === hex.toLowerCase()) return
  customSolidColor = hex
  notifyTextureListeners()
}

export function getCustomPaperColor(): string {
  return customSolidColor
}

// --- Kullanıcının Cihazdan Seçtiği Yerel Arka Plan Görseli (Sunucuya Yüklenmez) ---
let customImageElement: HTMLImageElement | null = null
let customImageObjectUrl: string | null = null
let customImageIsDark = false

export function hasCustomPaperImage(): boolean {
  return Boolean(
    customImageElement && customImageElement.complete && customImageElement.naturalWidth > 0
  )
}

export function setCustomPaperImageFile(file: File): Promise<{ isDark: boolean } | null> {
  if (typeof Image === 'undefined' || !file.type.startsWith('image/')) {
    return Promise.resolve(null)
  }

  const nextUrl = URL.createObjectURL(file)
  return new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (customImageObjectUrl) {
        URL.revokeObjectURL(customImageObjectUrl)
      }
      customImageObjectUrl = nextUrl
      customImageElement = img

      // Görselin koyu mu açık mı olduğunu anlamak için 16x16 örnekleme yap
      let isDark = false
      try {
        const probe = document.createElement('canvas')
        probe.width = 16
        probe.height = 16
        const pCtx = probe.getContext('2d')
        if (pCtx) {
          pCtx.drawImage(img, 0, 0, 16, 16)
          const data = pCtx.getImageData(0, 0, 16, 16).data
          let sum = 0
          for (let i = 0; i < data.length; i += 4) {
            sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
          }
          isDark = sum / (16 * 16) < 125
        }
      } catch {
        isDark = false
      }

      customImageIsDark = isDark
      notifyTextureListeners()
      resolve({ isDark })
    }
    img.onerror = () => {
      URL.revokeObjectURL(nextUrl)
      resolve(null)
    }
    img.src = nextUrl
  })
}

export function clearCustomPaperImage(): void {
  if (customImageObjectUrl) {
    URL.revokeObjectURL(customImageObjectUrl)
    customImageObjectUrl = null
  }
  customImageElement = null
  customImageIsDark = false
  notifyTextureListeners()
}

function notifyTextureListeners() {
  for (const listener of textureListeners) {
    listener()
  }
}

export function subscribePaperTextures(listener: () => void): () => void {
  textureListeners.add(listener)
  return () => {
    textureListeners.delete(listener)
  }
}

export function ensurePaperTextureLoaded(styleId: PaperStyleId): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null)
  const existing = loadedTextures.get(styleId)
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing)
  }

  const inflight = loadingTexturePromises.get(styleId)
  if (inflight) return inflight

  const style = PAPER_STYLES.find((p) => p.id === styleId)
  if (!style?.textureUrl) return Promise.resolve(null)

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      loadedTextures.set(styleId, img)
      loadingTexturePromises.delete(styleId)
      notifyTextureListeners()
      resolve(img)
    }
    img.onerror = () => {
      loadingTexturePromises.delete(styleId)
      resolve(null)
    }
    img.src = style.textureUrl!
  })

  loadingTexturePromises.set(styleId, promise)
  return promise
}

export function preloadAllPaperTextures(): void {
  if (typeof Image === 'undefined') return
  for (const style of PAPER_STYLES) {
    if (style.textureUrl) {
      void ensurePaperTextureLoaded(style.id)
    }
  }
}

export function isHexColorDark(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex)
  return 0.299 * r + 0.587 * g + 0.114 * b < 125
}

export function isDarkPaperStyle(styleId: PaperStyleId): boolean {
  if (styleId === 'duz-renk') return isHexColorDark(customSolidColor)
  if (styleId === 'ozel-gorsel') return customImageIsDark
  return Boolean(PAPER_STYLES.find((p) => p.id === styleId)?.isDark)
}

export function getWatermarkSpec(
  width: number,
  height: number,
  styleId: PaperStyleId,
  showFrame: boolean,
  frameColor: string,
  inkColor: string
) {
  const minDim = Math.min(width, height)
  const pad = Math.round(minDim * 0.048)
  const fontSize = Math.max(13, Math.round(minDim * 0.0272 * 10) / 10)
  const x = Math.round(width / 2)
  const y = height - pad * 0.45
  const isDark = isDarkPaperStyle(styleId)

  let color: string
  let opacity: number
  if (styleId === 'seffaf') {
    color = inkColor
    opacity = 0.65
  } else if (isDark) {
    color = showFrame && frameColor ? frameColor : '#e5c470'
    opacity = 0.82
  } else {
    // Açık zeminlerde cetvel altın/açık tondaysa okunaklı koyu antik bronz tonu kullan
    const lowContrastOnLight = ['#9a7432', '#dab65c', '#9aa3ad']
    color =
      showFrame && frameColor && !lowContrastOnLight.includes(frameColor.toLowerCase())
        ? frameColor
        : '#543b15'
    opacity = 0.84
  }

  return { text: WATERMARK_TEXT, x, y, fontSize, color, opacity }
}

export function drawWatermarkToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  styleId: PaperStyleId,
  showFrame: boolean,
  frameColor: string,
  inkColor: string
) {
  const spec = getWatermarkSpec(width, height, styleId, showFrame, frameColor, inkColor)
  ctx.save()
  ctx.globalAlpha = spec.opacity
  ctx.fillStyle = spec.color
  ctx.font = `600 ${spec.fontSize}px "Cormorant Garamond", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(spec.text, spec.x, spec.y)
  ctx.restore()
}

export type TurkishSubtitleSize = 'small' | 'medium' | 'large'

export const TURKISH_SUBTITLE_SIZE_OPTIONS: {
  id: TurkishSubtitleSize
  label: string
  scale: number
  minPx: number
  maxPx: number
}[] = [
  { id: 'small', label: 'Küçük', scale: 0.82, minPx: 14, maxPx: 28 },
  { id: 'medium', label: 'Orta', scale: 1, minPx: 16, maxPx: 34 },
  { id: 'large', label: 'Büyük', scale: 1.25, minPx: 20, maxPx: 42 },
]

export interface TurkishSubtitleSpec {
  lines: string[]
  x: number
  firstBaselineY: number
  lineHeight: number
  fontSize: number
  totalReservePx: number
}

function estimateLatinSubtitleWidth(text: string, fontSize: number): number {
  let units = 0
  for (const ch of text) {
    if (ch === ' ') units += 0.25
    else if ('ilıİ.,;:\'"!|¡'.includes(ch)) units += 0.26
    else if ('fjrt()[]-–—'.includes(ch)) units += 0.32
    else if ('mwMWĞÜÖŞÇÂÎÛ'.includes(ch)) units += 0.62
    else if (ch >= 'A' && ch <= 'Z') units += 0.56
    else units += 0.43
  }
  return units * fontSize * 1.04
}

export function getTurkishSubtitleSpec(
  width: number,
  height: number,
  text: string,
  showFrame: boolean,
  size: TurkishSubtitleSize = 'medium',
  singleLine = false
): TurkishSubtitleSpec {
  const trimmed = text.trim()
  if (!trimmed) {
    return { lines: [], x: width / 2, firstBaselineY: height, lineHeight: 0, fontSize: 0, totalReservePx: 0 }
  }

  const effectiveSize: TurkishSubtitleSize = singleLine ? 'medium' : size
  const sizeCfg =
    TURKISH_SUBTITLE_SIZE_OPTIONS.find((opt) => opt.id === effectiveSize) ??
    TURKISH_SUBTITLE_SIZE_OPTIONS[1]
  const minDim = Math.min(width, height)
  let fontSize = Math.max(
    sizeCfg.minPx,
    Math.min(sizeCfg.maxPx, Math.round(minDim * 0.036 * sizeCfg.scale))
  )
  const sideMargin = Math.max(showFrame ? Math.round(minDim * 0.11) : 48, Math.round(minDim * 0.1))
  const maxAvailWidth = Math.max(120, width - sideMargin * 2)

  let lines: string[] = []
  if (singleLine) {
    const joined = trimmed.replace(/\s+/g, ' ')
    const estWidth = estimateLatinSubtitleWidth(joined, fontSize)
    if (estWidth > maxAvailWidth) {
      fontSize = Math.max(10, Math.floor(fontSize * (maxAvailWidth / estWidth)))
    }
    lines = [joined]
  } else {
    const maxChars = Math.max(24, Math.floor(maxAvailWidth / (fontSize * 0.47)))
    for (const rawLine of trimmed.split(/\r?\n/)) {
      const clean = rawLine.trim()
      if (!clean) continue
      const words = clean.split(/\s+/)
      let current = ''
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word
        if (candidate.length > maxChars && current) {
          lines.push(current)
          current = word
        } else {
          current = candidate
        }
      }
      if (current) lines.push(current)
    }
  }

  const lineHeight = Math.round(fontSize * 1.4)

  if (lines.length === 0) {
    return { lines: [], x: width / 2, firstBaselineY: height, lineHeight: 0, fontSize: 0, totalReservePx: 0 }
  }

  const bottomInset = showFrame ? Math.round(minDim * 0.098) : Math.round(minDim * 0.058)
  const lastBaselineY = height - bottomInset - fontSize * 0.35
  const firstBaselineY = lastBaselineY - (lines.length - 1) * lineHeight
  const totalReservePx = lines.length * lineHeight + Math.round(minDim * 0.065)

  return {
    lines,
    x: Math.round(width / 2),
    firstBaselineY,
    lineHeight,
    fontSize,
    totalReservePx,
  }
}

export function drawTurkishSubtitleToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  color: string,
  showFrame: boolean,
  scaleMultiplier = 1,
  size: TurkishSubtitleSize = 'medium',
  singleLine = false
) {
  const spec = getTurkishSubtitleSpec(
    width / scaleMultiplier,
    height / scaleMultiplier,
    text,
    showFrame,
    size,
    singleLine
  )
  if (spec.lines.length === 0) return

  ctx.save()
  ctx.scale(scaleMultiplier, scaleMultiplier)
  ctx.fillStyle = color
  ctx.globalAlpha = 0.92
  ctx.font = `italic 500 ${spec.fontSize}px "Cormorant Garamond", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  spec.lines.forEach((line, idx) => {
    ctx.fillText(line, spec.x, spec.firstBaselineY + idx * spec.lineHeight)
  })
  ctx.restore()
}

function seededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

let cachedNoiseCanvas: HTMLCanvasElement | null = null

/**
 * Kağıt yüzeyi için doğal mikro-gren (pamuk lifi pürüzü) deseni üretir
 */
function getPaperGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null
  if (!cachedNoiseCanvas) {
    const tile = document.createElement('canvas')
    tile.width = 140
    tile.height = 140
    const tctx = tile.getContext('2d')
    if (tctx) {
      const img = tctx.createImageData(tile.width, tile.height)
      const rand = seededRandom(7891)
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rand() > 0.5 ? 255 : 35
        const a = Math.floor(rand() * 14)
        img.data[i] = v
        img.data[i + 1] = v > 128 ? 248 : 25
        img.data[i + 2] = v > 128 ? 235 : 15
        img.data[i + 3] = a
      }
      tctx.putImageData(img, 0, 0)
    }
    cachedNoiseCanvas = tile
  }
  return ctx.createPattern(cachedNoiseCanvas, 'repeat')
}

function drawGoldSprinkles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rand: () => number,
  count: number,
  edgeBias: boolean,
  bright: boolean
) {
  for (let g = 0; g < count; g++) {
    let gx = rand() * width
    let gy = rand() * height
    if (edgeBias && rand() < 0.65) {
      // Kenarlara doğru yoğunlaşan klasik zer-efşân dağılımı
      const side = Math.floor(rand() * 4)
      const band = 0.24
      if (side === 0) gx = rand() * width * band
      else if (side === 1) gx = width * (1 - rand() * band)
      else if (side === 2) gy = rand() * height * band
      else gy = height * (1 - rand() * band)
    }
    const gr = (0.5 + rand() * 1.9) * Math.max(1, Math.min(width, height) / 520)
    ctx.fillStyle = bright
      ? `rgba(228, 191, 102, ${0.22 + rand() * 0.48})`
      : `rgba(184, 138, 46, ${0.16 + rand() * 0.34})`
    ctx.beginPath()
    ctx.arc(gx, gy, gr, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawLaidPaperFibers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rand: () => number,
  fiberOpacity: number,
  withChainLines: boolean
) {
  // El yapımı süzgeç (su yolu) yatay izleri
  if (withChainLines) {
    ctx.save()
    ctx.globalAlpha = fiberOpacity * 0.55
    ctx.strokeStyle = '#7a5928'
    ctx.lineWidth = Math.max(0.5, height / 900)
    const stepY = Math.max(3.5, height / 130)
    for (let y = 0; y < height; y += stepY) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    // Dikey tel (chain) izleri
    const stepX = Math.max(38, width / 14)
    ctx.globalAlpha = fiberOpacity * 0.45
    for (let x = stepX * 0.6; x < width; x += stepX) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Serbest pamuk/dut lifleri
  ctx.save()
  ctx.globalAlpha = fiberOpacity
  for (let i = 0; i < 240; i++) {
    const x = rand() * width
    const y = rand() * height
    const len = (16 + rand() * 75) * (width / 800)
    const angle = -0.35 + rand() * 0.7
    ctx.strokeStyle = i % 2 === 0 ? '#7b5b2a' : '#fffaf0'
    ctx.lineWidth = (0.5 + rand() * 1.0) * Math.max(0.8, width / 900)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    ctx.stroke()
  }
  ctx.restore()
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  opacity: number
) {
  const imgW = img.naturalWidth
  const imgH = img.naturalHeight
  if (!imgW || !imgH) return

  const scale = Math.max(width / imgW, height / imgH)
  const srcW = width / scale
  const srcH = height / scale
  const srcX = (imgW - srcW) * 0.5
  const srcY = (imgH - srcH) * 0.5

  ctx.save()
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity))
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, width, height)
  ctx.restore()
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
      return [r, g, b]
    }
  }
  return [154, 116, 50]
}

function drawPenchRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string
) {
  ctx.save()
  ctx.fillStyle = petalColor
  const petalDist = radius * 0.56
  const petalR = radius * 0.44
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4
    ctx.beginPath()
    ctx.arc(cx + Math.cos(ang) * petalDist, cy + Math.sin(ang) * petalDist, petalR, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = centerColor
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  fillColor: string,
  centerColor: string
) {
  const half = radius * 0.76
  ctx.save()
  ctx.fillStyle = fillColor
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = Math.max(0.85, radius * 0.11)
  for (const angle of [0, Math.PI / 4]) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.rect(-half, -half, half * 2, half * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = centerColor
  ctx.beginPath()
  ctx.arc(cx, cy, Math.max(1.2, radius * 0.24), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawTezhipFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameStyle: FrameStyleId,
  resolvedHex: string,
  isDark: boolean
) {
  const minDim = Math.min(width, height)
  const pad = Math.round(minDim * 0.048)
  const [r, g, b] = parseHexRgb(resolvedHex)

  const mainColor = `rgba(${r}, ${g}, ${b}, 0.88)`
  const softColor = `rgba(${r}, ${g}, ${b}, 0.5)`
  const bandFill = `rgba(${r}, ${g}, ${b}, ${isDark ? 0.22 : 0.14})`
  const richBandFill = `rgba(${r}, ${g}, ${b}, ${isDark ? 0.38 : 0.28})`
  const tahrirColor = isDark
    ? `rgba(${Math.round(r + (255 - r) * 0.42)}, ${Math.round(g + (242 - g) * 0.42)}, ${Math.round(b + (200 - b) * 0.42)}, 0.74)`
    : `rgba(${Math.round(r * 0.4)}, ${Math.round(g * 0.34)}, ${Math.round(b * 0.26)}, 0.76)`

  ctx.save()
  ctx.globalAlpha = 1
  ctx.lineJoin = 'miter'
  ctx.lineCap = 'butt'

  if (frameStyle === 'kuzulu') {
    const gap = Math.max(3.5, Math.round(minDim * 0.0075))
    const midPad = pad + gap
    const innerPad = midPad + gap

    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(0.9, minDim * 0.0014)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(2.2, minDim * 0.0046)
    ctx.strokeRect(midPad, midPad, width - midPad * 2, height - midPad * 2)

    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(0.9, minDim * 0.0014)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    const pinR = Math.max(1.8, minDim * 0.0032)
    ctx.fillStyle = mainColor
    for (const [cx, cy, sx, sy] of [
      [innerPad, innerPad, 1, 1],
      [width - innerPad, innerPad, -1, 1],
      [innerPad, height - innerPad, 1, -1],
      [width - innerPad, height - innerPad, -1, -1],
    ] as const) {
      const px = cx + sx * gap * 0.9
      const py = cy + sy * gap * 0.9
      ctx.beginPath()
      ctx.moveTo(px, py - pinR)
      ctx.lineTo(px + pinR, py)
      ctx.lineTo(px, py + pinR)
      ctx.lineTo(px - pinR, py)
      ctx.closePath()
      ctx.fill()
    }
  } else if (frameStyle === 'kosebent') {
    const innerPad = pad + Math.max(5, Math.round(minDim * 0.011))
    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.8, minDim * 0.0032)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(1, minDim * 0.0015)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    const kSize = Math.max(18, minDim * 0.068)
    ctx.lineWidth = Math.max(1.2, minDim * 0.002)
    for (const [cx, cy, sx, sy] of [
      [innerPad, innerPad, 1, 1],
      [width - innerPad, innerPad, -1, 1],
      [innerPad, height - innerPad, 1, -1],
      [width - innerPad, height - innerPad, -1, -1],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + sx * kSize, cy)
      ctx.quadraticCurveTo(
        cx + sx * kSize * 0.42,
        cy + sy * kSize * 0.24,
        cx + sx * kSize * 0.42,
        cy + sy * kSize * 0.42
      )
      ctx.quadraticCurveTo(
        cx + sx * kSize * 0.24,
        cy + sy * kSize * 0.42,
        cx,
        cy + sy * kSize
      )
      ctx.closePath()
      ctx.fillStyle = bandFill
      ctx.fill()
      ctx.strokeStyle = mainColor
      ctx.stroke()

      drawPenchRosette(
        ctx,
        cx + sx * kSize * 0.22,
        cy + sy * kSize * 0.22,
        Math.max(3.5, kSize * 0.14),
        mainColor,
        tahrirColor
      )
    }

    // Kenar orta durak gülleri
    const midBand = (pad + innerPad) * 0.5
    const durakR = Math.max(2.6, minDim * 0.0055)
    for (const [mx, my] of [
      [width * 0.5, midBand],
      [width * 0.5, height - midBand],
      [midBand, height * 0.5],
      [width - midBand, height * 0.5],
    ] as const) {
      drawPenchRosette(ctx, mx, my, durakR, mainColor, tahrirColor)
    }
  } else if (frameStyle === 'zencirek') {
    const bandW = Math.max(8, Math.round(minDim * 0.021))
    const innerPad = pad + bandW

    // Pervaz dolgu halkası
    ctx.beginPath()
    ctx.rect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.rect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)
    ctx.fillStyle = bandFill
    ctx.fill('evenodd')

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.5, minDim * 0.0026)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    // Yatay ve dikey zencirek elmas örgüsü
    const drawChainSegment = (x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1
      const dy = y2 - y1
      const len = Math.hypot(dx, dy)
      const targetStep = Math.max(7, bandW * 1.15)
      const count = Math.max(2, Math.round(len / targetStep))
      const ux = dx / len
      const uy = dy / len
      const nx = -uy
      const ny = ux
      const amp = bandW * 0.3

      ctx.strokeStyle = mainColor
      ctx.lineWidth = Math.max(0.95, minDim * 0.0016)
      ctx.beginPath()
      for (let i = 0; i < count; i++) {
        const s0 = (i / count) * len
        const sm = ((i + 0.5) / count) * len
        const s1 = ((i + 1) / count) * len
        ctx.moveTo(x1 + ux * s0, y1 + uy * s0)
        ctx.lineTo(x1 + ux * sm + nx * amp, y1 + uy * sm + ny * amp)
        ctx.lineTo(x1 + ux * s1, y1 + uy * s1)
        ctx.lineTo(x1 + ux * sm - nx * amp, y1 + uy * sm - ny * amp)
        ctx.closePath()
      }
      ctx.stroke()

      ctx.fillStyle = tahrirColor
      const dotR = Math.max(0.9, bandW * 0.09)
      for (let i = 0; i < count; i++) {
        const sm = ((i + 0.5) / count) * len
        ctx.beginPath()
        ctx.arc(x1 + ux * sm, y1 + uy * sm, dotR, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const mid = pad + bandW * 0.5
    drawChainSegment(innerPad, mid, width - innerPad, mid)
    drawChainSegment(innerPad, height - mid, width - innerPad, height - mid)
    drawChainSegment(mid, innerPad, mid, height - innerPad)
    drawChainSegment(width - mid, innerPad, width - mid, height - innerPad)

    // Köşe gülleri
    for (const [cx, cy] of [
      [mid, mid],
      [width - mid, mid],
      [mid, height - mid],
      [width - mid, height - mid],
    ] as const) {
      ctx.fillStyle = richBandFill
      ctx.fillRect(cx - bandW * 0.5, cy - bandW * 0.5, bandW, bandW)
      ctx.strokeStyle = mainColor
      ctx.lineWidth = Math.max(1, minDim * 0.0016)
      ctx.strokeRect(cx - bandW * 0.5, cy - bandW * 0.5, bandW, bandW)
      drawPenchRosette(ctx, cx, cy, bandW * 0.34, mainColor, tahrirColor)
    }
  } else if (frameStyle === 'dendanli') {
    const outerSub = pad + Math.max(3, Math.round(minDim * 0.0055))
    const innerPad = pad + Math.max(9, Math.round(minDim * 0.018))
    const archR = Math.max(16, minDim * 0.056)
    const step = archR * 0.18

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.8, minDim * 0.003)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(0.9, minDim * 0.0013)
    ctx.strokeRect(outerSub, outerSub, width - outerSub * 2, height - outerSub * 2)

    const traceScallopedRect = (inset: number, rCorner: number, st: number) => {
      const l = inset
      const rEdge = width - inset
      const t = inset
      const bEdge = height - inset
      ctx.beginPath()
      // Üst kenar
      ctx.moveTo(l + rCorner, t)
      ctx.lineTo(rEdge - rCorner, t)
      // Sağ üst dendanlı kemer
      ctx.lineTo(rEdge - rCorner, t + st)
      ctx.quadraticCurveTo(rEdge - rCorner * 0.45, t + rCorner * 0.45, rEdge - st, t + rCorner)
      ctx.lineTo(rEdge, t + rCorner)
      // Sağ kenar
      ctx.lineTo(rEdge, bEdge - rCorner)
      // Sağ alt dendanlı kemer
      ctx.lineTo(rEdge - st, bEdge - rCorner)
      ctx.quadraticCurveTo(rEdge - rCorner * 0.45, bEdge - rCorner * 0.45, rEdge - rCorner, bEdge - st)
      ctx.lineTo(rEdge - rCorner, bEdge)
      // Alt kenar
      ctx.lineTo(l + rCorner, bEdge)
      // Sol alt dendanlı kemer
      ctx.lineTo(l + rCorner, bEdge - st)
      ctx.quadraticCurveTo(l + rCorner * 0.45, bEdge - rCorner * 0.45, l + st, bEdge - rCorner)
      ctx.lineTo(l, bEdge - rCorner)
      // Sol kenar
      ctx.lineTo(l, t + rCorner)
      // Sol üst dendanlı kemer
      ctx.lineTo(l + st, t + rCorner)
      ctx.quadraticCurveTo(l + rCorner * 0.45, t + rCorner * 0.45, l + rCorner, t + st)
      ctx.closePath()
    }

    traceScallopedRect(innerPad, archR, step)
    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.5, minDim * 0.0025)
    ctx.stroke()

    const echoOffset = Math.max(3, Math.round(minDim * 0.0055))
    traceScallopedRect(innerPad + echoOffset, Math.max(10, archR - echoOffset * 0.7), step * 0.85)
    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(0.85, minDim * 0.0012)
    ctx.stroke()

    // Köşe tığ ve üç nokta (çintemani) süslemesi
    ctx.strokeStyle = mainColor
    ctx.fillStyle = mainColor
    ctx.lineWidth = Math.max(1.1, minDim * 0.0018)
    for (const [ox, oy, sx, sy] of [
      [outerSub, outerSub, 1, 1],
      [width - outerSub, outerSub, -1, 1],
      [outerSub, height - outerSub, 1, -1],
      [width - outerSub, height - outerSub, -1, -1],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(ox + sx * archR * 0.16, oy + sy * archR * 0.16)
      ctx.lineTo(ox + sx * archR * 0.52, oy + sy * archR * 0.52)
      ctx.stroke()

      const dotR = Math.max(1.3, archR * 0.055)
      ctx.beginPath()
      ctx.arc(ox + sx * archR * 0.3, oy + sy * archR * 0.16, dotR, 0, Math.PI * 2)
      ctx.arc(ox + sx * archR * 0.16, oy + sy * archR * 0.3, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (frameStyle === 'pervaz') {
    const bandW = Math.max(6.5, Math.round(minDim * 0.015))
    const bandInner = pad + bandW
    const kuzuPad = bandInner + Math.max(4, Math.round(minDim * 0.0075))

    // Kalın pervaz kuşağı
    ctx.beginPath()
    ctx.rect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.rect(bandInner, bandInner, width - bandInner * 2, height - bandInner * 2)
    ctx.fillStyle = richBandFill
    ctx.fill('evenodd')

    // Tahrir konturları
    ctx.strokeStyle = tahrirColor
    ctx.lineWidth = Math.max(1.2, minDim * 0.002)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.strokeRect(bandInner, bandInner, width - bandInner * 2, height - bandInner * 2)

    // İç ince kuzu cetveli
    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(0.95, minDim * 0.0015)
    ctx.strokeRect(kuzuPad, kuzuPad, width - kuzuPad * 2, height - kuzuPad * 2)

    // Köşe penç gülleri
    const mid = pad + bandW * 0.5
    const ornOffset = Math.max(9, minDim * 0.02)
    for (const [cx, cy, ix, iy] of [
      [mid, mid, kuzuPad + ornOffset, kuzuPad + ornOffset],
      [width - mid, mid, width - kuzuPad - ornOffset, kuzuPad + ornOffset],
      [mid, height - mid, kuzuPad + ornOffset, height - kuzuPad - ornOffset],
      [width - mid, height - mid, width - kuzuPad - ornOffset, height - kuzuPad - ornOffset],
    ] as const) {
      drawPenchRosette(ctx, cx, cy, bandW * 0.38, mainColor, tahrirColor)
      drawPenchRosette(ctx, ix, iy, Math.max(3.2, minDim * 0.0065), mainColor, tahrirColor)
    }
  } else if (frameStyle === 'tek-cetvel') {
    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.2, minDim * 0.0021)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    const dotOffset = Math.max(8, minDim * 0.019)
    const dotR = Math.max(1.6, minDim * 0.0032)
    ctx.fillStyle = mainColor
    for (const [cx, cy, sx, sy] of [
      [pad, pad, 1, 1],
      [width - pad, pad, -1, 1],
      [pad, height - pad, 1, -1],
      [width - pad, height - pad, -1, -1],
    ] as const) {
      ctx.beginPath()
      ctx.arc(cx + sx * dotOffset, cy + sy * dotOffset, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (frameStyle === 'halkar') {
    const bandW = Math.max(7, Math.round(minDim * 0.017))
    const innerPad = pad + bandW

    ctx.beginPath()
    ctx.rect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.rect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)
    ctx.fillStyle = bandFill
    ctx.fill('evenodd')

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.4, minDim * 0.0024)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(1, minDim * 0.0015)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    const mid = pad + bandW * 0.5
    const pearlR = Math.max(1.1, bandW * 0.14)
    const step = Math.max(5.5, bandW * 0.85)
    ctx.fillStyle = mainColor

    const drawBeadLine = (x1: number, y1: number, x2: number, y2: number) => {
      const len = Math.hypot(x2 - x1, y2 - y1)
      const count = Math.max(2, Math.floor(len / step))
      for (let i = 1; i < count; i++) {
        const t = i / count
        ctx.beginPath()
        ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, pearlR, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    drawBeadLine(innerPad, mid, width - innerPad, mid)
    drawBeadLine(innerPad, height - mid, width - innerPad, height - mid)
    drawBeadLine(mid, innerPad, mid, height - innerPad)
    drawBeadLine(width - mid, innerPad, width - mid, height - innerPad)

    for (const [cx, cy] of [
      [mid, mid],
      [width - mid, mid],
      [mid, height - mid],
      [width - mid, height - mid],
    ] as const) {
      drawPenchRosette(ctx, cx, cy, bandW * 0.36, mainColor, tahrirColor)
    }
  } else if (frameStyle === 'kubbe-kemer') {
    const innerPad = pad + Math.max(5, Math.round(minDim * 0.011))
    const cham = Math.max(18, minDim * 0.058)

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.6, minDim * 0.0028)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    // İç kırık kemer çerçeve
    const l = innerPad
    const rEdge = width - innerPad
    const t = innerPad
    const bEdge = height - innerPad
    ctx.beginPath()
    ctx.moveTo(l + cham, t)
    ctx.lineTo(rEdge - cham, t)
    ctx.lineTo(rEdge, t + cham)
    ctx.lineTo(rEdge, bEdge - cham)
    ctx.lineTo(rEdge - cham, bEdge)
    ctx.lineTo(l + cham, bEdge)
    ctx.lineTo(l, bEdge - cham)
    ctx.lineTo(l, t + cham)
    ctx.closePath()
    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(1.1, minDim * 0.0018)
    ctx.stroke()

    // Köşe üçgen dolgusu ve içe dönük tığ
    ctx.lineWidth = Math.max(1.1, minDim * 0.0018)
    for (const [cx, cy, sx, sy] of [
      [l, t, 1, 1],
      [rEdge, t, -1, 1],
      [l, bEdge, 1, -1],
      [rEdge, bEdge, -1, -1],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + sx * cham, cy)
      ctx.lineTo(cx, cy + sy * cham)
      ctx.closePath()
      ctx.fillStyle = bandFill
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(cx + sx * cham * 0.5, cy + sy * cham * 0.5)
      ctx.lineTo(cx + sx * cham * 0.84, cy + sy * cham * 0.84)
      ctx.strokeStyle = mainColor
      ctx.stroke()

      drawPenchRosette(
        ctx,
        cx + sx * cham * 0.3,
        cy + sy * cham * 0.3,
        Math.max(2.6, cham * 0.12),
        mainColor,
        tahrirColor
      )
    }

    // Üst ve alt orta küçük kubbe tepelik elması
    const dR = Math.max(4, minDim * 0.009)
    ctx.fillStyle = richBandFill
    ctx.strokeStyle = mainColor
    for (const [mx, my] of [
      [width * 0.5, t],
      [width * 0.5, bEdge],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(mx, my - dR)
      ctx.lineTo(mx + dR * 1.3, my)
      ctx.lineTo(mx, my + dR)
      ctx.lineTo(mx - dR * 1.3, my)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  } else if (frameStyle === 'selcuklu-yildiz') {
    const bandW = Math.max(8, Math.round(minDim * 0.02))
    const innerPad = pad + bandW

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.5, minDim * 0.0026)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    const mid = pad + bandW * 0.5
    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(0.85, minDim * 0.0012)
    ctx.strokeRect(mid, mid, width - mid * 2, height - mid * 2)

    const starR = bandW * 0.45
    const points: readonly (readonly [number, number])[] = [
      [mid, mid],
      [width - mid, mid],
      [mid, height - mid],
      [width - mid, height - mid],
      [width * 0.5, mid],
      [width * 0.5, height - mid],
      [mid, height * 0.5],
      [width - mid, height * 0.5],
    ]
    for (const [sx, sy] of points) {
      drawEightPointStar(ctx, sx, sy, starR, mainColor, richBandFill, tahrirColor)
    }
  } else {
    // 'klasik' — Klasik Çift Cetvel & Rûmî Köşe Süsü
    const innerPad = pad + Math.max(5, Math.round(minDim * 0.01))

    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.8, minDim * 0.0032)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    ctx.strokeStyle = softColor
    ctx.lineWidth = Math.max(1, minDim * 0.0014)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    const corners = [
      [innerPad, innerPad, 1, 1],
      [width - innerPad, innerPad, -1, 1],
      [innerPad, height - innerPad, 1, -1],
      [width - innerPad, height - innerPad, -1, -1],
    ] as const
    const ornSize = Math.max(12, minDim * 0.028)
    ctx.strokeStyle = mainColor
    ctx.lineWidth = Math.max(1.2, minDim * 0.002)
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath()
      ctx.moveTo(cx + sx * ornSize, cy)
      ctx.quadraticCurveTo(cx + sx * ornSize * 0.35, cy + sy * ornSize * 0.35, cx, cy + sy * ornSize)
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(
        cx + sx * ornSize * 0.28,
        cy + sy * ornSize * 0.28,
        Math.max(2, ornSize * 0.1),
        0,
        Math.PI * 2
      )
      ctx.fillStyle = mainColor
      ctx.fill()
    }
  }

  ctx.restore()
}

export function renderFrameSwatchToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameStyle: FrameStyleId,
  frameColor: string,
  isDark = false
) {
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = isDark ? '#142420' : '#efe2c6'
  ctx.fillRect(0, 0, width, height)

  // Sağ üst köşeyi yakınlaştırarak cetvel desenini net göster
  const virtualW = width * 2.35
  const virtualH = height * 2.35
  ctx.translate(width - virtualW + 2, -2)
  drawTezhipFrame(ctx, virtualW, virtualH, frameStyle, frameColor, isDark)
  ctx.restore()
}

/**
 * Hem canlı önizlemede, hem küçük doku önizlemelerinde hem de 3x HD PNG/PDF çıktısında
 * seçilen geleneksel kağıt veya gerçek ebru dokusunu Canvas üzerine çizer.
 */
export function renderPaperToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  styleId: PaperStyleId,
  showFrame: boolean,
  frameColor?: string,
  textureIntensity = 1,
  frameStyle: FrameStyleId = 'klasik',
  loadTextureIfMissing = true
) {
  ctx.save()
  ctx.clearRect(0, 0, width, height)

  if (styleId === 'seffaf') {
    ctx.restore()
    return
  }

  const rand = seededRandom(1453)
  const scaleRef = Math.max(0.25, Math.min(width, height) / 450)
  const styleMeta = PAPER_STYLES.find((p) => p.id === styleId)

  if (styleId === 'duz-renk') {
    ctx.fillStyle = customSolidColor
    ctx.fillRect(0, 0, width, height)
  } else if (styleId === 'ozel-gorsel') {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.8
    )
    if (customImageIsDark) {
      bgGrad.addColorStop(0, '#1e1915')
      bgGrad.addColorStop(1, '#100d0a')
    } else {
      bgGrad.addColorStop(0, styleMeta?.baseColor ?? '#f5efe2')
      bgGrad.addColorStop(1, styleMeta?.secondaryColor ?? '#e6dac3')
    }
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, width, height)

    if (customImageElement && customImageElement.complete && customImageElement.naturalWidth > 0) {
      drawImageCover(ctx, customImageElement, width, height, textureIntensity)
    }
  } else if (styleMeta?.textureUrl) {
    // Ahar taban rengi (hem doku yüklenene dek anlık zemin hem de yoğunluk tülü görevi görür)
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.8
    )
    bgGrad.addColorStop(0, styleMeta.baseColor)
    bgGrad.addColorStop(1, styleMeta.secondaryColor)
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, width, height)

    const loaded = loadedTextures.get(styleId)
    if (loaded && loaded.complete && loaded.naturalWidth > 0) {
      drawImageCover(ctx, loaded, width, height, textureIntensity)
    } else {
      // Küçük kartlarda WebP henüz indirilmeden önce zarif temsili ebru hareleri çiz
      ctx.save()
      ctx.strokeStyle = styleMeta.borderColor
      ctx.globalAlpha = 0.28
      ctx.lineWidth = Math.max(1, 2.2 * scaleRef)
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.ellipse(
          width * (0.28 + i * 0.16),
          height * (0.42 + (i % 2) * 0.18),
          Math.max(4, width * 0.18),
          Math.max(3, height * 0.14),
          i * 0.5,
          0,
          Math.PI * 2
        )
        ctx.stroke()
      }
      ctx.restore()
      if (loadTextureIfMissing) {
        void ensurePaperTextureLoaded(styleId)
      }
    }
  } else if (styleId === 'aharli') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    )
    grad.addColorStop(0, '#f5ead0')
    grad.addColorStop(0.65, '#ead8b3')
    grad.addColorStop(1, '#d8be8f')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    drawLaidPaperFibers(ctx, width, height, rand, 0.055, false)

    for (let i = 0; i < 18; i++) {
      const cx = rand() * width
      const cy = rand() * height
      const r = (30 + rand() * 95) * scaleRef
      const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      spot.addColorStop(0, 'rgba(155, 114, 54, 0.055)')
      spot.addColorStop(1, 'rgba(155, 114, 54, 0)')
      ctx.fillStyle = spot
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (styleId === 'eskitme-abadi') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    )
    grad.addColorStop(0, '#f0dfc0')
    grad.addColorStop(0.62, '#e0c799')
    grad.addColorStop(1, '#bfa06b')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    drawLaidPaperFibers(ctx, width, height, rand, 0.075, true)

    // Kenar yaşlandırma / çay ve ceviz suyu patinası
    for (let i = 0; i < 28; i++) {
      const onEdge = i < 18
      const cx = onEdge ? (rand() < 0.5 ? rand() * 0.18 : 0.82 + rand() * 0.18) * width : rand() * width
      const cy = onEdge ? rand() * height : rand() * height
      const r = (35 + rand() * 120) * scaleRef
      const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      spot.addColorStop(0, 'rgba(116, 78, 30, 0.09)')
      spot.addColorStop(1, 'rgba(116, 78, 30, 0)')
      ctx.fillStyle = spot
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (styleId === 'zerefsan-fildisi') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.8
    )
    grad.addColorStop(0, '#fdfbf6')
    grad.addColorStop(0.7, '#f6efe2')
    grad.addColorStop(1, '#e8dcc5')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    drawLaidPaperFibers(ctx, width, height, rand, 0.03, false)
    drawGoldSprinkles(ctx, width, height, rand, 240, true, false)
  } else if (styleId === 'keten-dokulu') {
    const grad = ctx.createLinearGradient(0, 0, width, height)
    grad.addColorStop(0, '#f6f1e7')
    grad.addColorStop(0.5, '#efe7d8')
    grad.addColorStop(1, '#e3d8c3')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    // İnce çapraz dokuma keten dokusu
    ctx.save()
    const step = Math.max(3, Math.round(4.2 * scaleRef))
    ctx.lineWidth = Math.max(0.6, 0.9 * scaleRef)
    for (let x = 0; x < width; x += step) {
      ctx.strokeStyle = x % (step * 2) === 0 ? 'rgba(120, 100, 72, 0.045)' : 'rgba(255, 252, 245, 0.07)'
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y < height; y += step) {
      ctx.strokeStyle = y % (step * 2) === 0 ? 'rgba(120, 100, 72, 0.045)' : 'rgba(255, 252, 245, 0.07)'
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    ctx.restore()
  } else if (styleId === 'nohudi-abadi') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.8
    )
    grad.addColorStop(0, '#f3dcad')
    grad.addColorStop(0.62, '#e6c588')
    grad.addColorStop(1, '#cea462')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    drawLaidPaperFibers(ctx, width, height, rand, 0.06, true)

    for (let i = 0; i < 16; i++) {
      const cx = rand() * width
      const cy = rand() * height
      const r = (35 + rand() * 105) * scaleRef
      const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      spot.addColorStop(0, 'rgba(166, 110, 36, 0.06)')
      spot.addColorStop(1, 'rgba(166, 110, 36, 0)')
      ctx.fillStyle = spot
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (styleId === 'zumrut-zer') {
    // Koyu Dergâh Zümrüdü & Altın Varak (Zer-efşân) Levha
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.82
    )
    grad.addColorStop(0, '#18382e')
    grad.addColorStop(0.6, '#102720')
    grad.addColorStop(1, '#081612')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    // İnce koyu hareler
    for (let b = 0; b < 18; b++) {
      ctx.beginPath()
      const baseY = (b / 17) * height
      ctx.moveTo(0, baseY)
      for (let x = 0; x <= width; x += Math.max(6, width / 120)) {
        ctx.lineTo(x, baseY + Math.sin((x / width) * Math.PI * 3 + b) * 18 * scaleRef)
      }
      ctx.strokeStyle = b % 2 === 0 ? 'rgba(38, 96, 76, 0.16)' : 'rgba(212, 175, 83, 0.06)'
      ctx.lineWidth = 14 * scaleRef
      ctx.stroke()
    }

    drawGoldSprinkles(ctx, width, height, rand, 180, true, true)
  } else if (styleId === 'bordo-zer') {
    // Derin Lâl / Bordo & Altın Varak (Zer-efşân) Levha
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.82
    )
    grad.addColorStop(0, '#3a141e')
    grad.addColorStop(0.62, '#240b12')
    grad.addColorStop(1, '#120408')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    // İnce koyu yakut hareler
    for (let b = 0; b < 18; b++) {
      ctx.beginPath()
      const baseY = (b / 17) * height
      ctx.moveTo(0, baseY)
      for (let x = 0; x <= width; x += Math.max(6, width / 120)) {
        ctx.lineTo(x, baseY + Math.sin((x / width) * Math.PI * 3 + b * 0.9) * 16 * scaleRef)
      }
      ctx.strokeStyle = b % 2 === 0 ? 'rgba(116, 36, 56, 0.18)' : 'rgba(212, 175, 83, 0.06)'
      ctx.lineWidth = 14 * scaleRef
      ctx.stroke()
    }

    drawGoldSprinkles(ctx, width, height, rand, 180, true, true)
  }

  // Tüm kağıtlara hafif doğal pamuk lifi mikro-dokusu uygula (düz renk zemin hariç)
  if (styleId !== 'duz-renk') {
    const grain = getPaperGrainPattern(ctx)
    if (grain) {
      ctx.save()
      ctx.fillStyle = grain
      ctx.fillRect(0, 0, width, height)
      ctx.restore()
    }
  }

  // Klasik Osmanlı Cetvel (Levha Çerçevesi & Köşebent) çizimi
  if (showFrame) {
    const isDark = isDarkPaperStyle(styleId)
    const resolvedHex = frameColor || (isDark ? '#dab65c' : '#9a7432')
    drawTezhipFrame(ctx, width, height, frameStyle, resolvedHex, isDark)
  }

  ctx.restore()
}
