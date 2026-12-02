/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { SAMPLE_PRESETS, type PresetCategory, type SamplePreset } from './presets.js'

export type PushFrequency = 'daily' | 'friday'

export const VALID_PUSH_FREQUENCIES: readonly PushFrequency[] = ['daily', 'friday']

export const FRIDAY_PRESET_CATEGORIES: readonly PresetCategory[] = [
  'Dualar & Salavatlar',
  'Ayet & Hadisler',
]

export interface PushNotificationAction {
  action: 'atelier' | 'detail'
  title: string
}

export interface PushNotificationPayload {
  title: string
  body: string
  url: string
  detailUrl: string
  image: string
  icon: string
  badge: string
  tag: string
  presetId: string
  category: PresetCategory
  frequencyKind: PushFrequency
  actions: PushNotificationAction[]
}

export interface IstanbulDateInfo {
  /** YYYY-MM-DD biçiminde Türkiye (Europe/Istanbul) yerel tarihi */
  dateKey: string
  year: number
  month: number
  day: number
  /** Pazartesi=1 ... Cuma=5 ... Pazar=7 */
  isoWeekday: number
  isFriday: boolean
  /** 1970-01-01'den itibaren İstanbul yerel gün indeksi */
  epochDayIndex: number
}

export interface ScheduledPushPlan {
  dateInfo: IstanbulDateInfo
  isFriday: boolean
  preset: SamplePreset
  targetFrequencies: PushFrequency[]
  payload: PushNotificationPayload
}

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x
}

/**
 * Koleksiyon uzunluğu ile aralarında asal (coprime) bir adım seçerek
 * tüm öğelerin tekrara düşmeden tam tur dönmesini garanti eder.
 */
function pickCoprimeStep(length: number, preferred: number): number {
  if (length <= 1) return 1
  let step = preferred % length
  if (step <= 1) step = 3 % length || 1
  while (gcd(step, length) !== 1) {
    step = (step + 1) % length
    if (step === 0) step = 1
  }
  return step
}

/**
 * Verilen zaman damgasını sunucu saat diliminden bağımsız olarak
 * Türkiye saatine (`Europe/Istanbul`, UTC+3) göre çözümler.
 */
export function getIstanbulDateInfo(now: Date = new Date()): IstanbulDateInfo {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  })

  const parts = formatter.formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ''

  const year = Number(get('year'))
  const month = Number(get('month'))
  const day = Number(get('day'))
  const weekdayShort = get('weekday')
  const isoWeekday = WEEKDAY_MAP[weekdayShort] ?? 1

  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  const dateKey = `${year}-${mm}-${dd}`
  const epochDayIndex = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)

  return {
    dateKey,
    year,
    month,
    day,
    isoWeekday,
    isFriday: isoWeekday === 5,
    epochDayIndex,
  }
}

/**
 * Belirli bir gün için gönderilecek levhayı deterministik ve tekrarsız biçimde seçer:
 * - Cuma günleri: "Dualar & Salavatlar" ve "Ayet & Hadisler" seçkisinden
 * - Diğer günler: Tüm 114 hazır meşk ve levha koleksiyonundan
 */
export function selectPresetForDate(now: Date = new Date()): {
  preset: SamplePreset
  dateInfo: IstanbulDateInfo
} {
  const dateInfo = getIstanbulDateInfo(now)

  if (dateInfo.isFriday) {
    const fridayPool = SAMPLE_PRESETS.filter((p) =>
      FRIDAY_PRESET_CATEGORIES.includes(p.category)
    )
    const pool = fridayPool.length > 0 ? fridayPool : SAMPLE_PRESETS
    const fridayWeekIndex = Math.floor((dateInfo.epochDayIndex + 3) / 7)
    const step = pickCoprimeStep(pool.length, 17)
    const idx = ((fridayWeekIndex * step + 5) % pool.length + pool.length) % pool.length
    return { preset: pool[idx], dateInfo }
  }

  const step = pickCoprimeStep(SAMPLE_PRESETS.length, 31)
  const idx =
    ((dateInfo.epochDayIndex * step + 11) % SAMPLE_PRESETS.length + SAMPLE_PRESETS.length) %
    SAMPLE_PRESETS.length
  return { preset: SAMPLE_PRESETS[idx], dateInfo }
}

function truncateText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxChars) return clean
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`
}

/**
 * Günlük veya Cuma gönderimi için hazır Web Push bildirim paketini üretir.
 */
export function buildScheduledPushPlan(
  now: Date = new Date(),
  siteOrigin = 'https://rikapp.tr'
): ScheduledPushPlan {
  const origin = siteOrigin.replace(/\/+$/, '')
  const { preset, dateInfo } = selectPresetForDate(now)
  const { isFriday, dateKey } = dateInfo

  const campaign = isFriday ? 'cuma_levhasi' : 'gunun_meski'
  const utm = `utm_source=push&utm_medium=notification&utm_campaign=${campaign}`

  const title = isFriday
    ? `Hayırlı Cumalar · ${preset.title}`
    : `Günün Meşki · ${preset.title}`

  const rawBody = `«${preset.reading}» — ${preset.note}`
  const body = truncateText(rawBody, 180)

  const payload: PushNotificationPayload = {
    title,
    body,
    url: `${origin}/?ornek=${encodeURIComponent(preset.id)}&${utm}`,
    detailUrl: `${origin}/ornek/${encodeURIComponent(preset.id)}?${utm}`,
    image: `${origin}/ornek-gorsel/${encodeURIComponent(preset.id)}.webp`,
    icon: `${origin}/pwa-192x192.png`,
    badge: `${origin}/favicon-96x96.png`,
    tag: `rika-mesk-${dateKey}`,
    presetId: preset.id,
    category: preset.category,
    frequencyKind: isFriday ? 'friday' : 'daily',
    actions: [
      { action: 'atelier', title: 'Atölyede Aç' },
      { action: 'detail', title: 'Anlamını İncele' },
    ],
  }

  return {
    dateInfo,
    isFriday,
    preset,
    targetFrequencies: isFriday ? ['daily', 'friday'] : ['daily'],
    payload,
  }
}
