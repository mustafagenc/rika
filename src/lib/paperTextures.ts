export type PaperStyleId =
  | 'aharli'
  | 'eskitme-abadi'
  | 'zerefsan-fildisi'
  | 'keten-dokulu'
  | 'ebru-hafif'
  | 'ebru-klasik'
  | 'ebru-gelgit'
  | 'ebru-tarakli'
  | 'ebru-gul'
  | 'ebru-bulbul'
  | 'zumrut-zer'
  | 'ebru-gece'
  | 'seffaf'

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
]

export interface InkPreset {
  id: string
  name: string
  color: string
}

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
  { id: 'zumrut', name: 'Zümrüt', color: '#1b5441' },
  { id: 'gumus', name: 'Gümüş (Sim)', color: '#9aa3ad' },
]

export const WATERMARK_TEXT = "Rik'a Hat Atölyesi • rika.mustafagenc.com"

// --- Gerçek Ebru Görsel Önbelleği & Yükleyici ---
const loadedTextures = new Map<PaperStyleId, HTMLImageElement>()
const loadingTexturePromises = new Map<PaperStyleId, Promise<HTMLImageElement | null>>()
const textureListeners = new Set<() => void>()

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
  const fontSize = Math.max(12, Math.round(minDim * 0.025 * 10) / 10)
  const x = width - pad
  const y = height - pad * 0.45
  const isDark = styleId === 'ebru-gece' || styleId === 'zumrut-zer'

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
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillText(spec.text, spec.x, spec.y)
  ctx.restore()
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }
  }
  return hex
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
  textureIntensity = 1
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

  if (styleMeta?.textureUrl) {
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
      void ensurePaperTextureLoaded(styleId)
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
  }

  // Tüm kağıtlara hafif doğal pamuk lifi mikro-dokusu uygula
  const grain = getPaperGrainPattern(ctx)
  if (grain) {
    ctx.save()
    ctx.fillStyle = grain
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }

  // Klasik Osmanlı Cetvel (Levha Çerçevesi & Köşebent) çizimi
  if (showFrame) {
    const pad = Math.round(Math.min(width, height) * 0.048)
    const innerPad = pad + Math.max(5, Math.round(Math.min(width, height) * 0.01))
    const isDark = styleId === 'ebru-gece' || styleId === 'zumrut-zer'
    const resolvedHex = frameColor || (isDark ? '#dab65c' : '#9a7432')
    const goldOuter = hexToRgba(resolvedHex, 0.82)
    const goldInner = hexToRgba(resolvedHex, 0.48)

    ctx.globalAlpha = 1
    ctx.strokeStyle = goldOuter
    ctx.lineWidth = Math.max(1.8, Math.min(width, height) * 0.0032)
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    ctx.strokeStyle = goldInner
    ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.0014)
    ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2)

    // Köşe rûmî / münhanî süs noktaları
    const corners = [
      [innerPad, innerPad, 1, 1],
      [width - innerPad, innerPad, -1, 1],
      [innerPad, height - innerPad, 1, -1],
      [width - innerPad, height - innerPad, -1, -1],
    ] as const
    const ornSize = Math.max(12, Math.min(width, height) * 0.028)
    ctx.strokeStyle = goldOuter
    ctx.lineWidth = Math.max(1.2, Math.min(width, height) * 0.002)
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
      ctx.fillStyle = goldOuter
      ctx.fill()
    }
  }

  ctx.restore()
}
