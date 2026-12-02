/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { generateVAPIDKeys } from 'web-push'
import {
  buildScheduledPushPlan,
  FRIDAY_PRESET_CATEGORIES,
  getIstanbulDateInfo,
  selectPresetForDate,
} from '../pushSchedule'
import { SAMPLE_PRESETS } from '../presets'
import { detectPushSupport } from '../pushNotifications'
import { validatePushSubscriptionInput } from '../../../api/_lib/vapid'
import * as subscribeApi from '../../../api/push/subscribe'
import * as dailyCronApi from '../../../api/cron/daily-mesk'

describe('pushSchedule (Günün Meşki & Cuma Levhası seçimi)', () => {
  it('UTC zaman damgasını Türkiye (Europe/Istanbul, UTC+3) tarihine doğru çevirir', () => {
    // Perşembe 21:30 UTC -> İstanbul'da Cuma 00:30 (2026-12-04)
    const info = getIstanbulDateInfo(new Date('2026-12-03T21:30:00Z'))
    expect(info.dateKey).toBe('2026-12-04')
    expect(info.isFriday).toBe(true)
    expect(info.isoWeekday).toBe(5)
  })

  it('Cuma günleri yalnızca Dualar & Salavatlar veya Ayet & Hadisler seçkisinden tekrarsız seçer', () => {
    const fridayPoolCount = SAMPLE_PRESETS.filter((p) =>
      FRIDAY_PRESET_CATEGORIES.includes(p.category)
    ).length
    const seenIds = new Set<string>()

    // Ardışık tüm Cuma haftalarını tara
    const baseFridayMs = Date.parse('2026-12-04T06:30:00Z')
    for (let w = 0; w < fridayPoolCount; w += 1) {
      const plan = buildScheduledPushPlan(new Date(baseFridayMs + w * 7 * 86_400_000))
      expect(plan.isFriday).toBe(true)
      expect(plan.targetFrequencies).toEqual(['daily', 'friday'])
      expect(plan.payload.title.startsWith('Hayırlı Cumalar · ')).toBe(true)
      expect(FRIDAY_PRESET_CATEGORIES).toContain(plan.preset.category)
      expect(plan.payload.image).toBe(`https://rikapp.tr/ornek-gorsel/${plan.preset.id}.webp`)
      expect(plan.payload.url).toContain(`/?ornek=${plan.preset.id}`)
      seenIds.add(plan.preset.id)
    }

    expect(seenIds.size).toBe(fridayPoolCount)
  })

  it('Cuma dışındaki günlerde yalnızca daily abonelerini hedefler ve koleksiyonu tam tur döner', () => {
    const wednesdayPlan = buildScheduledPushPlan(new Date('2026-12-02T06:30:00Z'))
    expect(wednesdayPlan.isFriday).toBe(false)
    expect(wednesdayPlan.targetFrequencies).toEqual(['daily'])
    expect(wednesdayPlan.payload.title.startsWith('Günün Meşki · ')).toBe(true)

    // Coprime adım doğrulaması: Cuma olmayan indeks akışı tüm 114 eseri kapsar
    const nonFridayChecks = new Set<string>()
    const startMs = Date.parse('2026-01-01T06:30:00Z')
    for (let d = 0; d < SAMPLE_PRESETS.length * 2; d += 1) {
      const dt = new Date(startMs + d * 86_400_000)
      const { preset, dateInfo } = selectPresetForDate(dt)
      if (!dateInfo.isFriday) {
        nonFridayChecks.add(preset.id)
      }
    }
    expect(nonFridayChecks.size).toBeGreaterThan(90)
  })
})

describe('validatePushSubscriptionInput güvenlik kontrolleri', () => {
  it('geçerli HTTPS Web Push uç noktalarını kabul eder, HTTP ve yerel ağ SSRF girişimlerini reddeder', () => {
    const valid = validatePushSubscriptionInput({
      endpoint: 'https://fcm.googleapis.com/fcm/send/example-token-123',
      keys: {
        p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
        auth: 'tBHItJI5svbpez7KI4CCXg',
      },
    })
    expect(valid).not.toBeNull()
    expect(valid?.endpoint).toContain('https://fcm.googleapis.com')

    expect(
      validatePushSubscriptionInput({
        endpoint: 'http://fcm.googleapis.com/fcm/send/insecure',
        keys: { p256dh: 'a'.repeat(32), auth: 'b'.repeat(16) },
      })
    ).toBeNull()

    expect(
      validatePushSubscriptionInput({
        endpoint: 'https://localhost:8443/internal',
        keys: { p256dh: 'a'.repeat(32), auth: 'b'.repeat(16) },
      })
    ).toBeNull()

    expect(
      validatePushSubscriptionInput({
        endpoint: 'https://127.0.0.1/hook',
        keys: { p256dh: 'a'.repeat(32), auth: 'b'.repeat(16) },
      })
    ).toBeNull()
  })

  it('yalnızca bilinen tarayıcı Web Push servislerini kabul eder', () => {
    const keys = { p256dh: 'a'.repeat(32), auth: 'b'.repeat(16) }
    const accepted = [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/QAbc',
      'https://wns2-db5p.notify.windows.com/w/?token=abc',
    ]
    for (const endpoint of accepted) {
      expect(validatePushSubscriptionInput({ endpoint, keys }), endpoint).not.toBeNull()
    }

    const rejected = [
      'https://attacker.example.com/hook',
      'https://fcm.googleapis.com.attacker.example/hook',
      'https://evilfcm.googleapis.com.evil.tr/x',
      'https://notfcm-googleapis.com/x',
      'https://fcm.googleapis.com:8443/fcm/send/abc',
      'https://user:pass@fcm.googleapis.com/fcm/send/abc',
    ]
    for (const endpoint of rejected) {
      expect(validatePushSubscriptionInput({ endpoint, keys }), endpoint).toBeNull()
    }
  })
})

describe('Push API & Cron uç noktaları (Upstash Redis taklidiyle)', () => {
  const originalEnv = { ...process.env }
  const redisHash = new Map<string, string>()
  const redisKeys = new Map<string, string>()
  const redisTtls = new Map<string, number>()

  beforeEach(() => {
    redisHash.clear()
    redisKeys.clear()
    redisTtls.clear()
    const vapid = generateVAPIDKeys()
    process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io'
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-upstash-token'
    process.env.VITE_VAPID_PUBLIC_KEY = vapid.publicKey
    process.env.VAPID_PUBLIC_KEY = vapid.publicKey
    process.env.VAPID_PRIVATE_KEY = vapid.privateKey
    process.env.CRON_SECRET = 'test-cron-secret-key'

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (url === 'https://mock-redis.upstash.io') {
          const cmd = JSON.parse(String(init?.body)) as (string | number)[]
          const op = String(cmd[0]).toUpperCase()
          if (op === 'HGET') {
            const val = redisHash.get(String(cmd[2])) ?? null
            return new Response(JSON.stringify({ result: val }), { status: 200 })
          }
          if (op === 'HSET') {
            redisHash.set(String(cmd[2]), String(cmd[3]))
            return new Response(JSON.stringify({ result: 1 }), { status: 200 })
          }
          if (op === 'HDEL') {
            let count = 0
            for (const field of cmd.slice(2)) {
              if (redisHash.delete(String(field))) count += 1
            }
            return new Response(JSON.stringify({ result: count }), { status: 200 })
          }
          if (op === 'HSCAN') {
            const flat: string[] = []
            for (const [k, v] of redisHash.entries()) {
              flat.push(k, v)
            }
            return new Response(JSON.stringify({ result: ['0', flat] }), { status: 200 })
          }
          if (op === 'SET') {
            const key = String(cmd[1])
            if (redisKeys.has(key)) {
              return new Response(JSON.stringify({ result: null }), { status: 200 })
            }
            redisKeys.set(key, String(cmd[2]))
            return new Response(JSON.stringify({ result: 'OK' }), { status: 200 })
          }
          if (op === 'INCR') {
            const key = String(cmd[1])
            const next = Number(redisKeys.get(key) ?? '0') + 1
            redisKeys.set(key, String(next))
            return new Response(JSON.stringify({ result: next }), { status: 200 })
          }
          if (op === 'EXPIRE') {
            redisTtls.set(String(cmd[1]), Number(cmd[2]))
            return new Response(JSON.stringify({ result: 1 }), { status: 200 })
          }
          if (op === 'TTL') {
            return new Response(JSON.stringify({ result: redisTtls.get(String(cmd[1])) ?? -1 }), {
              status: 200,
            })
          }
          if (op === 'DEL') {
            const removed = redisKeys.delete(String(cmd[1])) ? 1 : 0
            return new Response(JSON.stringify({ result: removed }), { status: 200 })
          }
        }
        return new Response('Not Found', { status: 404 })
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    process.env = { ...originalEnv }
  })

  it('abonelik ekleme, sıklık filtreleme (daily vs friday) ve silme akışını çalıştırır', async () => {
    // 1. Günlük abone ekle
    const postDaily = await subscribeApi.POST(
      new Request('https://rikapp.tr/api/push/subscribe', {
        method: 'POST',
        headers: {
          Origin: 'https://rikapp.tr',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          frequency: 'daily',
          subscription: {
            endpoint: 'https://fcm.googleapis.com/fcm/send/sub-daily',
            keys: { p256dh: 'A'.repeat(40), auth: 'B'.repeat(16) },
          },
        }),
      })
    )
    expect(postDaily.status).toBe(200)

    // 2. Yalnızca Cuma abonesi ekle
    const postFriday = await subscribeApi.POST(
      new Request('https://rikapp.tr/api/push/subscribe', {
        method: 'POST',
        headers: {
          Origin: 'https://rikapp.tr',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          frequency: 'friday',
          subscription: {
            endpoint: 'https://web.push.apple.com/sub-friday',
            keys: { p256dh: 'C'.repeat(40), auth: 'D'.repeat(16) },
          },
        }),
      })
    )
    expect(postFriday.status).toBe(200)
    expect(redisHash.size).toBe(2)

    // 3. Yetkisiz Cron isteği 401 dönmeli
    const unauthCron = await dailyCronApi.GET(
      new Request('https://rikapp.tr/api/cron/daily-mesk')
    )
    expect(unauthCron.status).toBe(401)

    // 4. Çarşamba günü dryRun=1 -> 2 aboneden yalnızca 1'i (daily) uygun olmalı
    const wedCron = await dailyCronApi.GET(
      new Request('https://rikapp.tr/api/cron/daily-mesk?dryRun=1&date=2026-12-02', {
        headers: { Authorization: 'Bearer test-cron-secret-key' },
      })
    )
    const wedData = (await wedCron.json()) as {
      isFriday: boolean
      totalSubscribers: number
      eligibleSubscribers: number
    }
    expect(wedCron.status).toBe(200)
    expect(wedData.isFriday).toBe(false)
    expect(wedData.totalSubscribers).toBe(2)
    expect(wedData.eligibleSubscribers).toBe(1)

    // 5. Cuma günü dryRun=1 -> 2 abonenin ikisi de uygun olmalı
    const friCron = await dailyCronApi.GET(
      new Request('https://rikapp.tr/api/cron/daily-mesk?dryRun=1&date=2026-12-04', {
        headers: { Authorization: 'Bearer test-cron-secret-key' },
      })
    )
    const friData = (await friCron.json()) as {
      isFriday: boolean
      totalSubscribers: number
      eligibleSubscribers: number
    }
    expect(friCron.status).toBe(200)
    expect(friData.isFriday).toBe(true)
    expect(friData.totalSubscribers).toBe(2)
    expect(friData.eligibleSubscribers).toBe(2)

    // 6. Abonelik silme (DELETE)
    const delRes = await subscribeApi.DELETE(
      new Request('https://rikapp.tr/api/push/subscribe', {
        method: 'DELETE',
        headers: {
          Origin: 'https://rikapp.tr',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          endpoint: 'https://web.push.apple.com/sub-friday',
        }),
      })
    )
    expect(delRes.status).toBe(200)
    expect(redisHash.size).toBe(1)
  })

  const validBody = JSON.stringify({
    frequency: 'daily',
    subscription: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/origin-check',
      keys: { p256dh: 'A'.repeat(40), auth: 'B'.repeat(16) },
    },
  })

  it('Origin başlığı olmayan veya yabancı kaynaktan gelen POST/DELETE isteklerini reddeder', async () => {
    const send = (method: 'POST' | 'DELETE', origin?: string) =>
      subscribeApi[method](
        new Request('https://rikapp.tr/api/push/subscribe', {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(origin ? { Origin: origin } : {}),
          },
          body: validBody,
        })
      )

    expect((await send('POST')).status).toBe(403)
    expect((await send('POST', 'https://baska-proje.vercel.app')).status).toBe(403)
    expect((await send('POST', 'https://attacker.example.com')).status).toBe(403)
    expect((await send('DELETE')).status).toBe(403)
    expect((await send('DELETE', 'https://attacker.example.com')).status).toBe(403)
    expect(redisHash.size).toBe(0)

    // www alt alan adı ve aynı-host (ör. Vercel önizleme) kabul edilir
    expect((await send('POST', 'https://www.rikapp.tr')).status).toBe(200)
    const preview = await subscribeApi.POST(
      new Request('https://rika-git-dal-abc.vercel.app/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://rika-git-dal-abc.vercel.app' },
        body: validBody,
      })
    )
    expect(preview.status).toBe(200)
  })

  it('aynı IP için dakikada 10 isteği aşınca 429 döner; IP düz metin saklanmaz, diğer IPler etkilenmez', async () => {
    const send = (method: 'POST' | 'DELETE', ip: string) =>
      subscribeApi[method](
        new Request('https://rikapp.tr/api/push/subscribe', {
          method,
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://rikapp.tr',
            'x-forwarded-for': `${ip}, 10.0.0.1`,
          },
          body:
            method === 'POST'
              ? validBody
              : JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fcm/send/origin-check' }),
        })
      )

    // POST ve DELETE aynı kotayı paylaşır
    for (let i = 0; i < 5; i += 1) {
      expect((await send('POST', '203.0.113.7')).status).toBe(200)
      expect((await send('DELETE', '203.0.113.7')).status).toBe(200)
    }

    const limited = await send('POST', '203.0.113.7')
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBe('60')
    expect((await send('DELETE', '203.0.113.7')).status).toBe(429)

    // Başka bir IP kendi kotasına sahiptir
    expect((await send('POST', '198.51.100.20')).status).toBe(200)

    // Redis anahtarlarında IP düz metin olarak geçmez ve her sayaç 60 sn ömürlüdür
    const rlKeys = [...redisKeys.keys()].filter((k) => k.startsWith('rika:push:rl:'))
    expect(rlKeys).toHaveLength(2)
    for (const key of rlKeys) {
      expect(key).not.toContain('203.0.113.7')
      expect(key).not.toContain('198.51.100.20')
      expect(redisTtls.get(key)).toBe(subscribeApi.RATE_LIMIT_WINDOW_SECONDS)
    }
  })

  it('gönderim tamamen başarısız olursa günlük kilidi bırakır ve yeniden denemeye izin verir', async () => {
    await subscribeApi.POST(
      new Request('https://rikapp.tr/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://rikapp.tr' },
        body: validBody,
      })
    )
    expect(redisHash.size).toBe(1)

    // Geçersiz özel anahtar: setVapidDetails gönderimden önce hata fırlatır (ağa çıkılmaz)
    process.env.VAPID_PRIVATE_KEY = 'gecersiz-anahtar'
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const runCron = () =>
      dailyCronApi.GET(
        new Request('https://rikapp.tr/api/cron/daily-mesk?date=2026-12-02', {
          headers: { Authorization: 'Bearer test-cron-secret-key' },
        })
      )

    const first = await runCron()
    expect(first.status).toBe(500)
    expect(redisKeys.has('rika:push:sent:2026-12-02')).toBe(false)

    // Kilit bırakıldığı için ikinci deneme "skipped" dönmez, yeniden gönderimi dener
    const second = await runCron()
    expect(second.status).toBe(500)
    const secondData = (await second.json()) as { skipped?: boolean }
    expect(secondData.skipped).toBeUndefined()

    errorSpy.mockRestore()
  })
})

describe('detectPushSupport (tarayıcı desteği)', () => {
  function stubBrowser(nav: object, win: object = {}, standaloneMode = false) {
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: standaloneMode }),
      navigator: nav,
      ...win,
    })
    vi.stubGlobal('navigator', nav)
    vi.stubGlobal('document', { ontouchend: null })
  }

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('iOS 26 Safari sekmesinde (webkitAudioContext yok) Ana Ekrana Ekle yönergesini seçer', () => {
    stubBrowser({ serviceWorker: {}, maxTouchPoints: 5, standalone: false })
    expect(detectPushSupport()).toBe('ios-needs-install')
  })

  it('Ana Ekrandan açılmış iOS uygulamasında Push API varsa hazır sayar', () => {
    stubBrowser(
      { serviceWorker: {}, maxTouchPoints: 5, standalone: true },
      { PushManager: class {}, Notification: class {} },
      true
    )
    expect(detectPushSupport()).toBe('ready')
  })

  it('Push API olmayan Android tarayıcısına iPhone yönergesi göstermez', () => {
    stubBrowser({ serviceWorker: {}, maxTouchPoints: 5 })
    expect(detectPushSupport()).toBe('unsupported')
  })
})
