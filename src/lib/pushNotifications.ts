/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
/// <reference types="vite/client" />
import { VALID_PUSH_FREQUENCIES, type PushFrequency } from './pushSchedule'

const PUSH_PREF_STORAGE_KEY = 'rika_push_pref_v1'

export type PushSupportState = 'ready' | 'ios-needs-install' | 'unsupported'

export interface ClientPushStatus {
  support: PushSupportState
  permission: NotificationPermission | 'unsupported'
  subscribed: boolean
  frequency: PushFrequency
  serverConfigured: boolean | null
}

interface PersistedPushPref {
  enabled: boolean
  frequency: PushFrequency
}

function loadPersistedPref(): PersistedPushPref {
  if (typeof window === 'undefined') {
    return { enabled: false, frequency: 'daily' }
  }
  try {
    const raw = window.localStorage.getItem(PUSH_PREF_STORAGE_KEY)
    if (!raw) return { enabled: false, frequency: 'daily' }
    const parsed = JSON.parse(raw) as Partial<PersistedPushPref>
    const frequency: PushFrequency = VALID_PUSH_FREQUENCIES.includes(
      parsed.frequency as PushFrequency
    )
      ? (parsed.frequency as PushFrequency)
      : 'daily'
    return {
      enabled: Boolean(parsed.enabled),
      frequency,
    }
  } catch {
    return { enabled: false, frequency: 'daily' }
  }
}

function savePersistedPref(pref: PersistedPushPref): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PUSH_PREF_STORAGE_KEY, JSON.stringify(pref))
  } catch {
    // Depolama kotası veya gizli sekme kısıtlarında sessizce geç
  }
}

function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  ) {
    return true
  }
  return Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
}

/**
 * Parmak izi (fingerprinting) üretmeden yetenek algılama (feature detection) ile
 * tarayıcının Web Push desteğini ve iOS Ana Ekran (PWA) gereksinimini belirler.
 */
export function detectPushSupport(): PushSupportState {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return 'unsupported'
  }

  if ('PushManager' in window && 'Notification' in window) {
    return 'ready'
  }

  // iOS / iPadOS'ta PushManager yalnızca Ana Ekrana Eklenmiş (standalone) PWA'da açılır.
  // `navigator.standalone` yalnızca iOS / iPadOS WebKit'inde bulunur; `webkitAudioContext`
  // iOS 26'da kaldırıldığı için ayırt edici olarak kullanılamaz.
  const isTouchAppleLike =
    'standalone' in navigator &&
    navigator.maxTouchPoints > 0 &&
    !isStandaloneDisplayMode()

  if (isTouchAppleLike) {
    return 'ios-needs-install'
  }

  return 'unsupported'
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

async function ensureServiceWorkerReady(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (!existing) {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  }
  return navigator.serviceWorker.ready
}

let cachedServerConfig: { configured: boolean; publicKey: string | null } | null = null

async function fetchServerPushConfig(): Promise<{
  configured: boolean
  publicKey: string | null
}> {
  const envPublicKey = (
    import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
  )?.trim()

  try {
    const res = await fetch('/api/push/subscribe', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
    if (res.ok) {
      const data = (await res.json()) as {
        configured?: boolean
        publicKey?: string | null
      }
      cachedServerConfig = {
        configured: Boolean(data.configured),
        publicKey: data.publicKey || envPublicKey || null,
      }
      return cachedServerConfig
    }
  } catch {
    // Çevrimdışıysa yerel ortam değişkenine geri dön
  }

  if (envPublicKey) {
    return { configured: true, publicKey: envPublicKey }
  }
  return cachedServerConfig ?? { configured: false, publicKey: null }
}

/**
 * Mevcut tarayıcı izin ve abonelik durumunu okuyarak arayüz durumunu senkronize eder.
 */
export async function readClientPushStatus(): Promise<ClientPushStatus> {
  const support = detectPushSupport()
  const persisted = loadPersistedPref()

  if (support !== 'ready') {
    return {
      support,
      permission: 'unsupported',
      subscribed: false,
      frequency: persisted.frequency,
      serverConfigured: null,
    }
  }

  const permission = Notification.permission
  if (permission !== 'granted') {
    if (persisted.enabled) {
      savePersistedPref({ enabled: false, frequency: persisted.frequency })
    }
    return {
      support,
      permission,
      subscribed: false,
      frequency: persisted.frequency,
      serverConfigured: cachedServerConfig?.configured ?? null,
    }
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration('/')
    const subscription = registration
      ? await registration.pushManager.getSubscription()
      : null

    const subscribed = Boolean(subscription) && persisted.enabled
    return {
      support,
      permission,
      subscribed,
      frequency: persisted.frequency,
      serverConfigured: cachedServerConfig?.configured ?? null,
    }
  } catch {
    return {
      support,
      permission,
      subscribed: false,
      frequency: persisted.frequency,
      serverConfigured: cachedServerConfig?.configured ?? null,
    }
  }
}

/**
 * Kullanıcı zil menüsünden bildirim açtığında veya sıklık tercihini değiştirdiğinde
 * tarayıcı iznini isteyip aboneliği Upstash Redis'e kaydeder.
 */
export async function subscribeOrUpdatePush(frequency: PushFrequency): Promise<{
  status: ClientPushStatus
}> {
  const support = detectPushSupport()
  if (support === 'ios-needs-install') {
    throw new Error(
      'iPhone ve iPad cihazlarda bildirim alabilmek için önce Safari Paylaş menüsünden "Ana Ekrana Ekle" seçeneğiyle uygulamayı yükleyin.'
    )
  }
  if (support !== 'ready') {
    throw new Error('Tarayıcınız Web Push bildirimlerini desteklemiyor.')
  }

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }

  if (permission === 'denied') {
    savePersistedPref({ enabled: false, frequency })
    throw new Error(
      'Bildirim izni engellenmiş görünüyor. Adres çubuğundaki site ayarları simgesinden bildirimlere izin verip tekrar deneyebilirsiniz.'
    )
  }

  if (permission !== 'granted') {
    throw new Error('Bildirim izni onaylanmadı.')
  }

  const serverCfg = await fetchServerPushConfig()
  if (!serverCfg.publicKey || !serverCfg.configured) {
    throw new Error(
      'Bildirim servisi şu an bakım veya kurulum aşamasında. Lütfen daha sonra tekrar deneyin.'
    )
  }

  const registration = await ensureServiceWorkerReady()
  let subscription = await registration.pushManager.getSubscription()

  if (!subscription) {
    const applicationServerKey = urlBase64ToUint8Array(serverCfg.publicKey)
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    })
  }

  const response = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      frequency,
    }),
  })

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(errPayload?.error || 'Bildirim aboneliği kaydedilemedi.')
  }

  savePersistedPref({ enabled: true, frequency })

  return {
    status: {
      support: 'ready',
      permission: 'granted',
      subscribed: true,
      frequency,
      serverConfigured: true,
    },
  }
}

/**
 * Kullanıcının bildirim aboneliğini hem tarayıcıdan hem de sunucudan kaldırır.
 */
export async function unsubscribeFromPush(): Promise<ClientPushStatus> {
  const persisted = loadPersistedPref()
  const support = detectPushSupport()

  if (support === 'ready') {
    try {
      const registration = await navigator.serviceWorker.getRegistration('/')
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null

      if (subscription) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        }).catch(() => {})

        await subscription.unsubscribe().catch(() => {})
      }
    } catch {
      // Yerel temizliğe devam et
    }
  }

  savePersistedPref({ enabled: false, frequency: persisted.frequency })

  return {
    support,
    permission: support === 'ready' ? Notification.permission : 'unsupported',
    subscribed: false,
    frequency: persisted.frequency,
    serverConfigured: cachedServerConfig?.configured ?? null,
  }
}
