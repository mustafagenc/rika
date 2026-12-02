/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { sendNotification, setVapidDetails, WebPushError } from 'web-push'
import type { PushNotificationPayload } from '../../src/lib/pushSchedule.js'
import type { PushSubscriptionInput, StoredPushSubscription } from './upstash.js'

const DEFAULT_VAPID_SUBJECT = 'mailto:iletisim@mustafagenc.com'
const BATCH_CONCURRENCY = 25

const MAX_ENDPOINT_LENGTH = 2048
const MAX_KEY_LENGTH = 256

/**
 * Tarayıcıların kullandığı bilinen Web Push servisleri. Yalnızca bu alan adlarına (veya alt
 * alan adlarına) ait HTTPS uç noktaları kaydedilir; böylece Cron, rastgele sunuculara istek atmaz.
 * - FCM: Chrome, Edge (Chromium), Opera, Brave, Samsung Internet
 * - Mozilla Autopush: Firefox
 * - Apple Push: Safari (macOS / iOS 16.4+)
 * - WNS: Edge (eski), Windows
 */
export const ALLOWED_PUSH_SERVICE_DOMAINS: readonly string[] = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
]

export function isAllowedPushServiceHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  return ALLOWED_PUSH_SERVICE_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  )
}

export interface VapidConfig {
  publicKey: string
  privateKey: string
  subject: string
}

export function getPublicVapidKey(): string | null {
  const key = (
    process.env.VAPID_PUBLIC_KEY ||
    process.env.VITE_VAPID_PUBLIC_KEY ||
    ''
  ).trim()
  return key || null
}

export function getVapidConfig(): VapidConfig | null {
  const publicKey = getPublicVapidKey()
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim()
  const subject = (process.env.VAPID_SUBJECT || DEFAULT_VAPID_SUBJECT).trim()

  if (!publicKey || !privateKey) return null
  return { publicKey, privateKey, subject }
}

export function validatePushSubscriptionInput(raw: unknown): PushSubscriptionInput | null {
  if (!raw || typeof raw !== 'object') return null
  const candidate = raw as Record<string, unknown>
  if (typeof candidate.endpoint !== 'string') return null

  const endpoint = candidate.endpoint.trim()
  if (!endpoint || endpoint.length > MAX_ENDPOINT_LENGTH) return null

  try {
    const parsedUrl = new URL(endpoint)
    if (parsedUrl.protocol !== 'https:') return null
    // SSRF / spam önlemi: kimlik bilgisi, özel port ve bilinmeyen sunucular reddedilir
    if (parsedUrl.username || parsedUrl.password || parsedUrl.port) return null
    if (!isAllowedPushServiceHost(parsedUrl.hostname)) return null
  } catch {
    return null
  }

  if (!candidate.keys || typeof candidate.keys !== 'object') return null
  const keys = candidate.keys as Record<string, unknown>
  const p256dh = typeof keys.p256dh === 'string' ? keys.p256dh.trim() : ''
  const auth = typeof keys.auth === 'string' ? keys.auth.trim() : ''

  if (
    !p256dh ||
    !auth ||
    p256dh.length < 16 ||
    p256dh.length > MAX_KEY_LENGTH ||
    auth.length < 8 ||
    auth.length > MAX_KEY_LENGTH
  ) {
    return null
  }

  return {
    endpoint,
    keys: { p256dh, auth },
  }
}

export interface DispatchSummary {
  attempted: number
  sent: number
  failed: number
  expiredIds: string[]
}

/**
 * Hedef abonelere Web Push bildirimlerini 25'erli paralel gruplar halinde iletir;
 * tarayıcı tarafından iptal edilmiş (`404` / `410 Gone`) abonelik kimliklerini döndürür.
 */
export async function dispatchWebPushNotifications(
  targets: Array<{ id: string; subscription: StoredPushSubscription }>,
  payload: PushNotificationPayload
): Promise<DispatchSummary> {
  const vapid = getVapidConfig()
  if (!vapid) {
    throw new Error('VAPID anahtarları (VITE_VAPID_PUBLIC_KEY ve VAPID_PRIVATE_KEY) tanımlı değil.')
  }

  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey)
  const serialized = JSON.stringify(payload)

  let sent = 0
  let failed = 0
  const expiredIds: string[] = []

  for (let offset = 0; offset < targets.length; offset += BATCH_CONCURRENCY) {
    const slice = targets.slice(offset, offset + BATCH_CONCURRENCY)
    const outcomes = await Promise.allSettled(
      slice.map(({ subscription }) =>
        sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: subscription.keys,
          },
          serialized,
          {
            TTL: 43_200, // 12 saat içinde çevrimiçi olan cihazlara teslim et
            urgency: 'normal',
            topic: payload.tag.slice(0, 32),
          }
        )
      )
    )

    outcomes.forEach((outcome, index) => {
      if (outcome.status === 'fulfilled') {
        sent += 1
        return
      }
      failed += 1
      const err = outcome.reason
      const statusCode =
        err instanceof WebPushError
          ? err.statusCode
          : typeof (err as { statusCode?: unknown })?.statusCode === 'number'
            ? (err as { statusCode: number }).statusCode
            : 0
      if (statusCode === 404 || statusCode === 410) {
        expiredIds.push(slice[index].id)
      }
    })
  }

  return {
    attempted: targets.length,
    sent,
    failed,
    expiredIds,
  }
}
