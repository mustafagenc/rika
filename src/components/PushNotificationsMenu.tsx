/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { useEffect, useId, useRef, useState } from 'react'
import { Bell, BellOff, BellRing, Check, Loader2, Share, Sparkles, X } from 'lucide-react'
import {
  readClientPushStatus,
  subscribeOrUpdatePush,
  unsubscribeFromPush,
  type ClientPushStatus,
} from '../lib/pushNotifications'
import type { PushFrequency } from '../lib/pushSchedule'
import { trackEvent } from '../lib/analytics'

const FREQUENCY_OPTIONS: ReadonlyArray<{
  id: PushFrequency
  title: string
  badge: string
  description: string
}> = [
  {
    id: 'daily',
    title: 'Her gün (Günün Meşki)',
    badge: '09:00–10:00',
    description:
      'Her sabah seçkin bir Rik\'a beyit, kelâm-ı kibâr veya dua levhası (Cuma özel seçkisi dahil).',
  },
  {
    id: 'friday',
    title: 'Yalnızca Cuma (Cuma Levhası)',
    badge: 'Cuma sabahı',
    description:
      'Haftada bir kez, Cuma sabahları 09:00–10:00 arası dua, salavat veya âyet-i kerîme levhası.',
  },
]

export function PushNotificationsMenu() {
  const panelId = useId()
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [status, setStatus] = useState<ClientPushStatus>({
    support: 'ready',
    permission: 'default',
    subscribed: false,
    frequency: 'daily',
    serverConfigured: null,
  })
  const [pendingFreq, setPendingFreq] = useState<PushFrequency | 'unsubscribe' | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    let active = true
    void readClientPushStatus().then((next) => {
      if (active) setStatus(next)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return

    void readClientPushStatus().then((next) => {
      setStatus(next)
    })

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSelectFrequency = async (frequency: PushFrequency) => {
    if (pendingFreq !== null) return
    if (status.subscribed && status.frequency === frequency) {
      setFeedback({
        kind: 'ok',
        text:
          frequency === 'daily'
            ? 'Günün Meşki bildirimleri zaten açık.'
            : 'Cuma Levhası bildirimleri zaten açık.',
      })
      return
    }

    setPendingFreq(frequency)
    setFeedback(null)
    try {
      const wasSubscribed = status.subscribed
      const { status: updated } = await subscribeOrUpdatePush(frequency)
      setStatus(updated)
      setFeedback({
        kind: 'ok',
        text:
          frequency === 'daily'
            ? 'Günün Meşki bildirimleri açıldı (09:00–10:00).'
            : 'Yalnızca Cuma Levhası bildirimleri açıldı.',
      })
      trackEvent(wasSubscribed ? 'push_change_frequency' : 'push_subscribe', {
        frequency,
      })
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Bildirim ayarı güncellenemedi.',
      })
    } finally {
      setPendingFreq(null)
    }
  }

  const handleDisable = async () => {
    if (pendingFreq !== null) return
    setPendingFreq('unsubscribe')
    setFeedback(null)
    try {
      const updated = await unsubscribeFromPush()
      setStatus(updated)
      setFeedback({
        kind: 'ok',
        text: 'Bildirim aboneliğiniz kapatıldı ve sunucu kaydı silindi.',
      })
      trackEvent('push_unsubscribe')
    } catch {
      setFeedback({
        kind: 'err',
        text: 'Bildirim kapatılırken bir sorun oluştu.',
      })
    } finally {
      setPendingFreq(null)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => {
          setIsOpen((prev) => {
            const next = !prev
            if (next) {
              setFeedback(null)
              trackEvent('open_push_menu')
            }
            return next
          })
        }}
        data-tooltip={
          status.subscribed
            ? status.frequency === 'daily'
              ? 'Bildirimler açık: Her gün (Günün Meşki)'
              : 'Bildirimler açık: Yalnızca Cuma (Cuma Levhası)'
            : 'Günün Meşki & Cuma Levhası bildirim ayarları'
        }
        aria-label="Bildirim ayarları"
        className={`relative h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-lg border font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
          status.subscribed
            ? 'bg-[#c69c53]/14 hover:bg-[#c69c53]/22 border-[#c69c53]/50 text-[#f3dfb4]'
            : 'bg-[#27221c] hover:bg-[#332c24] border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf]'
        }`}
      >
        <span className="relative inline-flex">
          {status.subscribed ? (
            <BellRing className="w-4 h-4 text-[#dfa950] shrink-0" />
          ) : (
            <Bell className="w-4 h-4 text-[#c69c53] shrink-0" />
          )}
          {status.subscribed && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#dfa950] ring-2 ring-[#1b1713]"
            />
          )}
        </span>
        <span className="hidden md:inline">Bildirimler</span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-15 sm:top-full sm:mt-2 sm:w-88 rounded-2xl bg-[#1e1914] border border-[#3d3328] shadow-2xl shadow-black/60 p-3.5 z-50 text-left"
        >
          {/* Üst Başlık */}
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#2f271f]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#dfa950] shrink-0" />
                <h2 className="text-sm font-semibold text-[#f5ead7]">
                  Meşk &amp; Levha Bildirimleri
                </h2>
              </div>
              <p className="text-[11px] text-[#a79882] mt-0.5">
                Sabah 09:00–10:00 arası seçkin Rik&apos;a levha hatırlatması
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Bildirim menüsünü kapat"
              className="p-1 rounded-lg text-[#9e8f7a] hover:text-[#f3ece1] hover:bg-[#2c251e] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Platform Durumuna Göre İçerik */}
          {status.support === 'ios-needs-install' ? (
            <div className="mt-3 rounded-xl bg-[#2a2219] border border-[#c69c53]/35 p-3 text-xs text-[#e8dac3] space-y-1.5 leading-relaxed">
              <p className="font-medium text-[#f4dfB4] flex items-center gap-1.5">
                <Share className="w-3.5 h-3.5 text-[#dfa950] shrink-0" />
                <span>iPhone / iPad Kurulumu Gerekli</span>
              </p>
              <p className="text-[#c5b59d]">
                Apple kısıtlaması nedeniyle bildirim alabilmek için Safari&apos;de{' '}
                <strong className="text-[#f3ece1]">Paylaş → Ana Ekrana Ekle</strong> adımıyla
                atölyeyi ana ekranınıza ekleyip oradan açmanız yeterlidir.
              </p>
            </div>
          ) : status.support === 'unsupported' ? (
            <div className="mt-3 rounded-xl bg-[#262019] border border-[#3a3026] p-3 text-xs text-[#bdb09c] leading-relaxed">
              Bu tarayıcı veya gizli sekme modu Web Push bildirimlerini desteklemiyor. Güncel
              Chrome, Safari, Edge veya Firefox üzerinden açabilirsiniz.
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {FREQUENCY_OPTIONS.map((opt) => {
                const isSelected = status.subscribed && status.frequency === opt.id
                const isBusy = pendingFreq === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={pendingFreq !== null}
                    onClick={() => void handleSelectFrequency(opt.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left rounded-xl p-2.5 border transition-all cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'bg-[#c69c53]/14 border-[#c69c53]/65 shadow-inner'
                        : 'bg-[#262019] hover:bg-[#2f2820] border-[#3a3026] hover:border-[#c69c53]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-[13px] font-semibold text-[#f5ead7]">
                        {opt.title}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1b1612] border border-[#3a3026] text-[#c9b89e]">
                          {opt.badge}
                        </span>
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 text-[#dfa950] animate-spin" />
                        ) : isSelected ? (
                          <span className="w-4 h-4 rounded-full bg-[#c69c53] text-[#19140f] inline-flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[2.75]" />
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#b4a48d] mt-1 leading-relaxed">
                      {opt.description}
                    </p>
                  </button>
                )
              })}

              {feedback && (
                <div
                  role="status"
                  className={`rounded-lg px-2.5 py-2 text-[11px] leading-relaxed border ${
                    feedback.kind === 'ok'
                      ? 'bg-emerald-950/40 border-emerald-700/45 text-emerald-200'
                      : 'bg-amber-950/45 border-amber-700/50 text-amber-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {status.subscribed && (
                <button
                  type="button"
                  disabled={pendingFreq !== null}
                  onClick={() => void handleDisable()}
                  className="w-full mt-1 h-8 rounded-lg bg-[#241e18] hover:bg-red-950/35 border border-[#3a3026] hover:border-red-800/50 text-[#c9b89e] hover:text-red-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                >
                  {pendingFreq === 'unsubscribe' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5" />
                  )}
                  <span>Bildirimleri Kapat</span>
                </button>
              )}

              <p className="text-[10.5px] text-[#8d7f6b] pt-1 leading-snug">
                Yalnızca seçtiğiniz sıklıkta levha bildirimi gönderilir; kişisel veri veya tarayıcı
                izi tutulmaz.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
