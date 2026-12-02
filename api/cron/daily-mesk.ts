/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Vercel Cron tarafından her sabah 06:30 UTC (Türkiye saatiyle 09:30) tetiklenen
 * "Günün Meşki" ve Cuma günleri otomatik "Cuma Levhası" dağıtım uç noktası.
 */
import crypto from 'node:crypto'
import { buildScheduledPushPlan } from '../../src/lib/pushSchedule.js'
import {
  acquireDailyDispatchLock,
  deleteSubscriptionsByIds,
  isPushStorageConfigured,
  releaseDailyDispatchLock,
  scanAllPushSubscriptions,
} from '../_lib/upstash.js'
import { dispatchWebPushNotifications, getVapidConfig } from '../_lib/vapid.js'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function isAuthorizedCronRequest(request: Request): boolean {
  const cronSecret = (process.env.CRON_SECRET || '').trim()
  if (!cronSecret) return false

  const authHeader = request.headers.get('authorization') || ''
  const expected = `Bearer ${cronSecret}`

  const actualBuf = Buffer.from(authHeader, 'utf8')
  const expectedBuf = Buffer.from(expected, 'utf8')
  if (actualBuf.length !== expectedBuf.length) return false

  return crypto.timingSafeEqual(actualBuf, expectedBuf)
}

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorizedCronRequest(request)) {
    return jsonResponse({ ok: false, error: 'Yetkisiz Cron isteği.' }, 401)
  }

  if (!isPushStorageConfigured() || !getVapidConfig()) {
    return jsonResponse(
      {
        ok: false,
        error: 'Upstash Redis veya VAPID ortam değişkenleri eksik.',
      },
      503
    )
  }

  const url = new URL(request.url)
  const dryRun = url.searchParams.get('dryRun') === '1'
  const force = url.searchParams.get('force') === '1'
  const dateOverrideParam = url.searchParams.get('date')

  let targetDate = new Date()
  if (dateOverrideParam && /^\d{4}-\d{2}-\d{2}$/.test(dateOverrideParam)) {
    targetDate = new Date(`${dateOverrideParam}T06:30:00Z`)
  }

  const siteOrigin = (process.env.SITE_URL || 'https://rikapp.tr').trim()
  const plan = buildScheduledPushPlan(targetDate, siteOrigin)

  try {
    const allSubs = await scanAllPushSubscriptions()
    const eligible = allSubs.filter(({ subscription }) =>
      plan.targetFrequencies.includes(subscription.frequency)
    )

    if (dryRun) {
      return jsonResponse({
        ok: true,
        dryRun: true,
        dateKey: plan.dateInfo.dateKey,
        isFriday: plan.isFriday,
        presetId: plan.preset.id,
        presetTitle: plan.preset.title,
        totalSubscribers: allSubs.length,
        eligibleSubscribers: eligible.length,
        payload: plan.payload,
      })
    }

    if (!force) {
      const acquired = await acquireDailyDispatchLock(plan.dateInfo.dateKey)
      if (!acquired) {
        return jsonResponse({
          ok: true,
          skipped: true,
          reason: `${plan.dateInfo.dateKey} tarihi için gönderim daha önce tamamlandı.`,
        })
      }
    }

    if (eligible.length === 0) {
      return jsonResponse({
        ok: true,
        dateKey: plan.dateInfo.dateKey,
        isFriday: plan.isFriday,
        presetId: plan.preset.id,
        totalSubscribers: allSubs.length,
        attempted: 0,
        sent: 0,
        failed: 0,
        prunedExpired: 0,
      })
    }

    let summary: Awaited<ReturnType<typeof dispatchWebPushNotifications>>
    try {
      summary = await dispatchWebPushNotifications(eligible, plan.payload)
    } catch (dispatchErr) {
      // Hiçbir bildirim gönderilemeden hata alındıysa kilidi bırak ki yeniden denenebilsin
      if (!force) {
        await releaseDailyDispatchLock(plan.dateInfo.dateKey).catch(() => {})
      }
      throw dispatchErr
    }

    let prunedExpired = 0
    if (summary.expiredIds.length > 0) {
      prunedExpired = await deleteSubscriptionsByIds(summary.expiredIds)
    }

    return jsonResponse({
      ok: true,
      dateKey: plan.dateInfo.dateKey,
      isFriday: plan.isFriday,
      presetId: plan.preset.id,
      presetTitle: plan.preset.title,
      totalSubscribers: allSubs.length,
      ...summary,
      prunedExpired,
    })
  } catch (err) {
    console.error('[cron/daily-mesk]', err)
    return jsonResponse(
      {
        ok: false,
        error: 'Bildirim dağıtımı sırasında hata oluştu.',
      },
      500
    )
  }
}
