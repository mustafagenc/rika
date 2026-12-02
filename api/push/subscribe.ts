/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { VALID_PUSH_FREQUENCIES, type PushFrequency } from '../../src/lib/pushSchedule.js'
import {
  consumeRateLimit,
  deletePushSubscription,
  isPushStorageConfigured,
  upsertPushSubscription,
} from '../_lib/upstash.js'
import {
  getPublicVapidKey,
  getVapidConfig,
  validatePushSubscriptionInput,
} from '../_lib/vapid.js'

const MAX_BODY_BYTES = 16_384

/** Aynı istemci (IP) için POST + DELETE toplamında dakikada en fazla 10 istek */
export const RATE_LIMIT_MAX_REQUESTS = 10
export const RATE_LIMIT_WINDOW_SECONDS = 60

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

/** Vercel, istemci IP'sini `x-real-ip` ve `x-forwarded-for` (ilk değer) başlıklarında iletir */
function getClientIdentifier(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || 'unknown'
}

/** Hız sınırı aşıldıysa 429 yanıtı, aksi halde `null` döndürür */
async function enforceRateLimit(request: Request): Promise<Response | null> {
  const result = await consumeRateLimit(
    getClientIdentifier(request),
    RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_SECONDS
  )
  if (result.allowed) return null
  return jsonResponse(
    { ok: false, error: 'Çok fazla istek. Lütfen biraz sonra tekrar deneyin.' },
    429,
    { 'Retry-After': String(result.retryAfterSeconds) }
  )
}

const ALLOWED_ORIGIN_HOSTNAMES = new Set(['rikapp.tr', 'www.rikapp.tr', 'localhost', '127.0.0.1'])

/**
 * CSRF önlemi: tarayıcılar POST/DELETE `fetch` isteklerinde her zaman `Origin` gönderir;
 * başlık yoksa veya izinli bir kaynaktan gelmiyorsa istek reddedilir.
 * Vercel önizleme dağıtımları kendi alan adlarından istek attığı için aynı-host kuralıyla geçer.
 */
function isSameOriginOrLocalRequest(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    const reqUrl = new URL(request.url)
    const originUrl = new URL(origin)
    if (originUrl.host === reqUrl.host) return true
    return ALLOWED_ORIGIN_HOSTNAMES.has(originUrl.hostname)
  } catch {
    return false
  }
}

async function readSafeJson(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text()
  if (!raw || raw.length > MAX_BODY_BYTES) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * İstemcinin VAPID açık anahtarını ve sunucu yapılandırma durumunu sorgulaması için kullanılır.
 */
export async function GET(): Promise<Response> {
  const publicKey = getPublicVapidKey()
  const configured = Boolean(getVapidConfig()) && isPushStorageConfigured()

  return jsonResponse({
    ok: true,
    configured,
    publicKey,
  })
}

/**
 * Kullanıcının Web Push aboneliğini ve bildirim sıklığı tercihini (`daily` | `friday`) kaydeder.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginOrLocalRequest(request)) {
    return jsonResponse({ ok: false, error: 'Geçersiz istek kaynağı.' }, 403)
  }

  if (!isPushStorageConfigured() || !getVapidConfig()) {
    return jsonResponse(
      {
        ok: false,
        error: 'Bildirim sunucusu henüz yapılandırılmamış.',
      },
      503
    )
  }

  try {
    const limited = await enforceRateLimit(request)
    if (limited) return limited
  } catch (err) {
    console.error('[push/subscribe POST rate-limit]', err)
    return jsonResponse({ ok: false, error: 'Abonelik kaydedilemedi.' }, 500)
  }

  const body = await readSafeJson(request)
  if (!body) {
    return jsonResponse({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400)
  }

  const subscription = validatePushSubscriptionInput(body.subscription)
  if (!subscription) {
    return jsonResponse({ ok: false, error: 'Geçersiz Web Push abonelik verisi.' }, 400)
  }

  const rawFreq = body.frequency
  const frequency: PushFrequency = VALID_PUSH_FREQUENCIES.includes(rawFreq as PushFrequency)
    ? (rawFreq as PushFrequency)
    : 'daily'

  try {
    await upsertPushSubscription(subscription, frequency)
    return jsonResponse({ ok: true, frequency })
  } catch (err) {
    console.error('[push/subscribe POST]', err)
    return jsonResponse({ ok: false, error: 'Abonelik kaydedilemedi.' }, 500)
  }
}

/**
 * Kullanıcının bildirim aboneliğini Upstash Redis üzerinden kalıcı olarak siler.
 */
export async function DELETE(request: Request): Promise<Response> {
  if (!isSameOriginOrLocalRequest(request)) {
    return jsonResponse({ ok: false, error: 'Geçersiz istek kaynağı.' }, 403)
  }

  if (!isPushStorageConfigured()) {
    return jsonResponse({ ok: true, removed: false })
  }

  try {
    const limited = await enforceRateLimit(request)
    if (limited) return limited
  } catch (err) {
    console.error('[push/subscribe DELETE rate-limit]', err)
    return jsonResponse({ ok: false, error: 'Abonelik silinemedi.' }, 500)
  }

  const body = await readSafeJson(request)
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint.trim() : ''
  if (!endpoint || endpoint.length > 2048) {
    return jsonResponse({ ok: false, error: 'Geçerli bir uç nokta belirtilmedi.' }, 400)
  }

  try {
    const removed = await deletePushSubscription(endpoint)
    return jsonResponse({ ok: true, removed })
  } catch (err) {
    console.error('[push/subscribe DELETE]', err)
    return jsonResponse({ ok: false, error: 'Abonelik silinemedi.' }, 500)
  }
}
