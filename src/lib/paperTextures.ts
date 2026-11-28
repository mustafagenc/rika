export type PaperStyleId = 'aharli' | 'ebru-klasik' | 'ebru-gece' | 'fildisi' | 'seffaf'

export interface PaperStyle {
  id: PaperStyleId
  name: string
  subtitle: string
  baseColor: string
  secondaryColor: string
  borderColor: string
  recommendedInk: string
  isTransparent?: boolean
  hasFrame?: boolean
}

export const PAPER_STYLES: PaperStyle[] = [
  {
    id: 'aharli',
    name: 'Aharlı Kağıt',
    subtitle: 'Yumurta akı ve çay ile terbiye edilmiş klasik sarımtırak hat kağıdı',
    baseColor: '#efe2c4',
    secondaryColor: '#dfcba0',
    borderColor: '#b5945b',
    recommendedInk: '#1b1612',
    hasFrame: true,
  },
  {
    id: 'ebru-klasik',
    name: 'Hatip & Battal Ebru',
    subtitle: 'Toprak, lâcivert ve gül kurusu tonlarında geleneksel ebru zemin',
    baseColor: '#e8dcc6',
    secondaryColor: '#cbb692',
    borderColor: '#8c6d3f',
    recommendedInk: '#171310',
    hasFrame: true,
  },
  {
    id: 'fildisi',
    name: 'Fildişi Levha',
    subtitle: 'Sade, aydınlık müze levhası dokusu',
    baseColor: '#faf6ee',
    secondaryColor: '#efe8d8',
    borderColor: '#c9b38c',
    recommendedInk: '#1a1816',
    hasFrame: true,
  },
  {
    id: 'ebru-gece',
    name: 'Lâcivert & Zer Levha',
    subtitle: 'Gece lâciverdi üzerine altın varak (zer-endûd) meşk zemini',
    baseColor: '#131d2e',
    secondaryColor: '#0c1320',
    borderColor: '#c8a253',
    recommendedInk: '#e5c16c',
    hasFrame: true,
  },
  {
    id: 'seffaf',
    name: 'Şeffaf Zemin',
    subtitle: 'Tasarım programları ve baskı için arkaplansız çıktı',
    baseColor: 'transparent',
    secondaryColor: 'transparent',
    borderColor: 'transparent',
    recommendedInk: '#1b1612',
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
  { id: 'lacivert', name: 'Çivit Lâcivert', color: '#183059' },
  { id: 'zumrut', name: 'Zümrüt Yeşili', color: '#144536' },
  { id: 'ceviz', name: 'Ceviz Kabuğu', color: '#472d18' },
  { id: 'zer', name: 'Altın Varak (Zer)', color: '#d4af53' },
  { id: 'tebesir', name: 'Beyaz Mürekkep', color: '#f5efe4' },
]

function seededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * Hem canlı önizlemede hem de yüksek çözünürlüklü PNG/PDF çıktısında kullanılmak üzere
 * belirtilen boyutta kağıt/ebru/tezhip cetveli dokusunu Canvas üzerine çizer.
 */
export function renderPaperToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  styleId: PaperStyleId,
  showFrame: boolean
) {
  ctx.save()
  ctx.clearRect(0, 0, width, height)

  if (styleId === 'seffaf') {
    ctx.restore()
    return
  }

  const rand = seededRandom(1453)

  if (styleId === 'aharli' || styleId === 'fildisi') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    )
    if (styleId === 'aharli') {
      grad.addColorStop(0, '#f5ead0')
      grad.addColorStop(0.65, '#ead8b3')
      grad.addColorStop(1, '#d8be8f')
    } else {
      grad.addColorStop(0, '#fdfbf6')
      grad.addColorStop(0.7, '#f6efe2')
      grad.addColorStop(1, '#eae0cc')
    }
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)

    // İnce lif ve ahar perdah izleri
    ctx.globalAlpha = styleId === 'aharli' ? 0.055 : 0.03
    for (let i = 0; i < 240; i++) {
      const x = rand() * width
      const y = rand() * height
      const len = 20 + rand() * 90
      const angle = -0.18 + rand() * 0.36
      ctx.strokeStyle = i % 2 === 0 ? '#7b5b2a' : '#fffaf0'
      ctx.lineWidth = 0.6 + rand() * 1.1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
      ctx.stroke()
    }

    // Yaşlandırılmış hafif çay lekeleri (sadece aharlıda)
    if (styleId === 'aharli') {
      for (let i = 0; i < 18; i++) {
        const cx = rand() * width
        const cy = rand() * height
        const r = 30 + rand() * (Math.min(width, height) * 0.22)
        const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        spot.addColorStop(0, 'rgba(155, 114, 54, 0.055)')
        spot.addColorStop(1, 'rgba(155, 114, 54, 0)')
        ctx.globalAlpha = 1
        ctx.fillStyle = spot
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (styleId === 'ebru-klasik' || styleId === 'ebru-gece') {
    const isNight = styleId === 'ebru-gece'
    const bgGrad = ctx.createLinearGradient(0, 0, width, height)
    if (isNight) {
      bgGrad.addColorStop(0, '#162338')
      bgGrad.addColorStop(0.5, '#101a2b')
      bgGrad.addColorStop(1, '#0b121e')
    } else {
      bgGrad.addColorStop(0, '#efe3cc')
      bgGrad.addColorStop(0.5, '#e5d4b5')
      bgGrad.addColorStop(1, '#dac39d')
    }
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, width, height)

    // Geleneksel su dalgası / taraklı şal ebru damarları
    const palette = isNight
      ? [
          'rgba(38, 67, 108, 0.28)',
          'rgba(196, 156, 72, 0.10)',
          'rgba(24, 92, 83, 0.18)',
          'rgba(12, 22, 38, 0.35)',
        ]
      : [
          'rgba(143, 98, 56, 0.11)',
          'rgba(46, 82, 112, 0.085)',
          'rgba(148, 68, 62, 0.075)',
          'rgba(78, 108, 86, 0.08)',
        ]

    ctx.globalAlpha = 1
    for (let b = 0; b < 26; b++) {
      ctx.beginPath()
      const baseY = (b / 25) * (height * 1.2) - height * 0.1
      const amp1 = 18 + rand() * 34
      const amp2 = 8 + rand() * 18
      const freq1 = (2 + rand() * 3) / width
      const freq2 = (6 + rand() * 6) / width
      const phase = rand() * Math.PI * 2
      ctx.moveTo(0, baseY)
      for (let x = 0; x <= width; x += Math.max(6, width / 160)) {
        const y =
          baseY +
          Math.sin(x * freq1 * Math.PI + phase) * amp1 +
          Math.cos(x * freq2 * Math.PI - phase * 0.7) * amp2
        ctx.lineTo(x, y)
      }
      ctx.strokeStyle = palette[b % palette.length]
      ctx.lineWidth = 8 + rand() * 22
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    // Battal ebru serpme damlacıkları (öd açılımı halkaları)
    for (let d = 0; d < 42; d++) {
      const cx = rand() * width
      const cy = rand() * height
      const rx = 10 + rand() * 44
      const ry = rx * (0.65 + rand() * 0.6)
      const rot = rand() * Math.PI
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = palette[d % palette.length]
      ctx.fill()
      ctx.restore()
    }

    // Altın serpme (zer-efşan) zerreleri
    const goldCount = isNight ? 140 : 65
    for (let g = 0; g < goldCount; g++) {
      const gx = rand() * width
      const gy = rand() * height
      const gr = 0.6 + rand() * 1.8
      ctx.fillStyle = isNight
        ? `rgba(222, 184, 96, ${0.18 + rand() * 0.42})`
        : `rgba(176, 132, 48, ${0.12 + rand() * 0.25})`
      ctx.beginPath()
      ctx.arc(gx, gy, gr, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Klasik Osmanlı Cetvel (Levha Çerçevesi & Köşebent) çizimi
  if (showFrame) {
    const pad = Math.round(Math.min(width, height) * 0.048)
    const innerPad = pad + Math.max(5, Math.round(Math.min(width, height) * 0.01))
    const isNight = styleId === 'ebru-gece'
    const goldOuter = isNight ? 'rgba(212, 175, 83, 0.72)' : 'rgba(154, 116, 50, 0.62)'
    const goldInner = isNight ? 'rgba(212, 175, 83, 0.40)' : 'rgba(122, 86, 34, 0.36)'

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
      ctx.arc(cx + sx * ornSize * 0.28, cy + sy * ornSize * 0.28, Math.max(2, ornSize * 0.1), 0, Math.PI * 2)
      ctx.fillStyle = goldOuter
      ctx.fill()
    }
  }

  ctx.restore()
}
