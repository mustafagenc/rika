/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Sıfır harici bağımlılıklı Upstash Redis HTTP REST istemcisi.
 * Veri azaltma (data minimization) ilkesi gereği yalnızca şifreli Web Push uç noktası,
 * el sıkışma anahtarları ve kullanıcının seçtiği sıklık (`daily` | `friday`) saklanır;
 * IP adresi, tarayıcı parmak izi veya kişisel veri tutulmaz.
 */
import crypto from 'node:crypto'
import type { PushFrequency } from '../../src/lib/pushSchedule.js'

const SUBSCRIPTIONS_HASH_KEY = 'rika:push:subs'
const SENT_LOCK_PREFIX = 'rika:push:sent:'

export interface PushSubscriptionInput {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
}

export interface StoredPushSubscription {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
  frequency: PushFrequency
  createdAt: string
  updatedAt: string
}

interface UpstashResponse<T> {
  result?: T
  error?: string
}

function getRedisCredentials(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '')

  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim()

  if (!url || !token) return null
  return { url, token }
}

export function isPushStorageConfigured(): boolean {
  return getRedisCredentials() !== null
}

export function computeSubscriptionId(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 32)
}

async function redisCommand<T = unknown>(args: (string | number)[]): Promise<T> {
  const creds = getRedisCredentials()
  if (!creds) {
    throw new Error('Upstash Redis ortam değişkenleri (UPSTASH_REDIS_REST_URL / TOKEN) tanımlı değil.')
  }

  const response = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`Upstash Redis HTTP ${response.status}: ${text.slice(0, 200)}`)
  }

  const data = (await response.json()) as UpstashResponse<T>
  if (data.error) {
    throw new Error(`Upstash Redis hatası: ${data.error}`)
  }
  return data.result as T
}

export async function getSubscriptionByEndpoint(
  endpoint: string
): Promise<StoredPushSubscription | null> {
  const id = computeSubscriptionId(endpoint)
  const raw = await redisCommand<string | null>(['HGET', SUBSCRIPTIONS_HASH_KEY, id])
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredPushSubscription
  } catch {
    return null
  }
}

export async function upsertPushSubscription(
  sub: PushSubscriptionInput,
  frequency: PushFrequency
): Promise<{ id: string; record: StoredPushSubscription }> {
  const id = computeSubscriptionId(sub.endpoint)
  const existing = await getSubscriptionByEndpoint(sub.endpoint)
  const nowIso = new Date().toISOString()

  const record: StoredPushSubscription = {
    endpoint: sub.endpoint,
    keys: {
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    },
    frequency,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  }

  await redisCommand<number>(['HSET', SUBSCRIPTIONS_HASH_KEY, id, JSON.stringify(record)])
  return { id, record }
}

export async function deletePushSubscription(endpoint: string): Promise<boolean> {
  const id = computeSubscriptionId(endpoint)
  const deleted = await redisCommand<number>(['HDEL', SUBSCRIPTIONS_HASH_KEY, id])
  return deleted > 0
}

export async function deleteSubscriptionsByIds(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0
  return redisCommand<number>(['HDEL', SUBSCRIPTIONS_HASH_KEY, ...ids])
}

/**
 * Tüm abonelikleri `HSCAN` ile 500'erli dilimler halinde okur;
 * böylece binlerce abonede dahi yalnızca birkaç Redis komutu harcanır.
 */
export async function scanAllPushSubscriptions(): Promise<
  Array<{ id: string; subscription: StoredPushSubscription }>
> {
  const items: Array<{ id: string; subscription: StoredPushSubscription }> = []
  let cursor = '0'
  const malformedIds: string[] = []

  do {
    const [nextCursor, flatPairs] = await redisCommand<[string, string[]]>([
      'HSCAN',
      SUBSCRIPTIONS_HASH_KEY,
      cursor,
      'COUNT',
      500,
    ])
    cursor = String(nextCursor)

    for (let i = 0; i < flatPairs.length; i += 2) {
      const id = flatPairs[i]
      const rawJson = flatPairs[i + 1]
      try {
        const parsed = JSON.parse(rawJson) as StoredPushSubscription
        if (
          parsed &&
          typeof parsed.endpoint === 'string' &&
          parsed.keys &&
          typeof parsed.keys.p256dh === 'string' &&
          typeof parsed.keys.auth === 'string'
        ) {
          items.push({ id, subscription: parsed })
        } else {
          malformedIds.push(id)
        }
      } catch {
        malformedIds.push(id)
      }
    }
  } while (cursor !== '0')

  if (malformedIds.length > 0) {
    await deleteSubscriptionsByIds(malformedIds).catch(() => {})
  }

  return items
}

/**
 * Aynı gün içerisinde Cron yeniden tetiklenirse çift bildirim gitmesini önleyen
 * 36 saat ömürlü (`EX 129600 NX`) atomik gönderim kilidi.
 */
export async function acquireDailyDispatchLock(dateKey: string): Promise<boolean> {
  const result = await redisCommand<'OK' | null>([
    'SET',
    `${SENT_LOCK_PREFIX}${dateKey}`,
    new Date().toISOString(),
    'EX',
    129_600,
    'NX',
  ])
  return result === 'OK'
}

const RATE_LIMIT_PREFIX = 'rika:push:rl:'

export interface RateLimitResult {
  allowed: boolean
  /** Pencerenin sıfırlanmasına kalan saniye (429 yanıtındaki Retry-After için) */
  retryAfterSeconds: number
}

/**
 * İstemci kimliğini (IP) gizlilik gereği düz metin olarak saklamaz: sunucu tarafı gizli
 * anahtarla HMAC-SHA256 özeti alınır ve yalnızca pencere süresi kadar (varsayılan 60 sn) tutulur.
 */
export function hashRateLimitClient(clientId: string): string {
  const secret = (process.env.VAPID_PRIVATE_KEY || process.env.CRON_SECRET || 'rika-rl').trim()
  return crypto.createHmac('sha256', secret).update(clientId).digest('hex').slice(0, 32)
}

/**
 * Sabit pencereli hız sınırı: aynı istemci `windowSeconds` içinde en fazla `limit` istek yapabilir.
 */
export async function consumeRateLimit(
  clientId: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const key = `${RATE_LIMIT_PREFIX}${hashRateLimitClient(clientId)}`
  const count = await redisCommand<number>(['INCR', key])
  if (count === 1) {
    await redisCommand<number>(['EXPIRE', key, windowSeconds])
  }
  if (count <= limit) {
    return { allowed: true, retryAfterSeconds: 0 }
  }
  const ttl = await redisCommand<number>(['TTL', key])
  if (ttl < 0) {
    // Süresi atanmamış anahtar kalmasın (EXPIRE çağrısı kesilmiş olabilir)
    await redisCommand<number>(['EXPIRE', key, windowSeconds])
  }
  return { allowed: false, retryAfterSeconds: ttl > 0 ? ttl : windowSeconds }
}

/**
 * Gönderim tamamen başarısız olduğunda kilidi bırakır; böylece aynı gün yeniden
 * tetiklenen Cron bildirimi tekrar deneyebilir.
 */
export async function releaseDailyDispatchLock(dateKey: string): Promise<void> {
  await redisCommand<number>(['DEL', `${SENT_LOCK_PREFIX}${dateKey}`])
}
