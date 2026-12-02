/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Ayarlar penceresi: hangi tercihlerin tarayıcıda hatırlanacağı, Son Levhalar'ın açık/kapalı
 * durumu ve atölye ayarlarını sıfırlama.
 */
import { useEffect, useState } from 'react'
import { History, RotateCcw, Save, Settings, X } from 'lucide-react'
import { PERSIST_GROUPS, type AtelierSettings, type PersistGroupId } from '../lib/atelierSettings'

interface SettingsModalProps {
  settings: AtelierSettings
  onChangeSettings: (next: AtelierSettings) => void
  onReset: () => void
  onClose: () => void
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
        checked ? 'bg-[#c69c53] border-[#c69c53]' : 'bg-[#15120f] border-[#4a3f33]'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-[#181310]" fill="none">
          <path d="M2.5 6.2 5 8.5 9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  )
}

export function SettingsModal({ settings, onChangeSettings, onReset, onClose }: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const toggleGroup = (id: PersistGroupId) => {
    onChangeSettings({
      ...settings,
      persistGroups: { ...settings.persistGroups, [id]: !settings.persistGroups[id] },
    })
  }

  const enabledCount = PERSIST_GROUPS.filter((g) => settings.persistGroups[g.id]).length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-[#1c1814] border border-[#3a3127] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2e261e] bg-[#211c17] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#2a241d] border border-[#3e352b] flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5 text-[#c69c53]" />
            </span>
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-display-serif text-lg sm:text-xl font-semibold text-[#f7eedc] truncate"
              >
                Ayarlar
              </h2>
              <p className="text-xs text-[#9f917d] truncate">
                Tercihler yalnızca bu cihazda, bu tarayıcıda saklanır
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            data-tooltip="Kapat (Esc)"
            className="w-8 h-8 rounded-lg bg-[#2a241d] hover:bg-[#383027] border border-[#3e352b] flex items-center justify-center text-[#cbbba2] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-5 overflow-y-auto space-y-6 text-left">
          {/* 1. Hatırlanacaklar */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c69c53]">
                <Save className="w-3.5 h-3.5" />
                Tarayıcıda Hatırla
              </h3>
              <span className="text-[11px] tabular-nums text-[#8f806c]">
                {enabledCount}/{PERSIST_GROUPS.length}
              </span>
            </div>
            <p className="text-xs text-[#9f917d] leading-relaxed">
              İşaretli ayarlar sayfayı kapatıp açtığınızda olduğu gibi kalır. İşareti kaldırılan
              ayarların kaydı silinir; bir sonraki girişte varsayılan değerleriyle açılır.
            </p>
            <div className="grid gap-1.5">
              {PERSIST_GROUPS.map((group) => {
                const checked = settings.persistGroups[group.id]
                return (
                  <label
                    key={group.id}
                    className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 bg-[#211c17] hover:bg-[#28221b] border border-[#2e261e] hover:border-[#c69c53]/40 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={checked}
                      onChange={() => toggleGroup(group.id)}
                    />
                    <Checkbox checked={checked} />
                    <span className="min-w-0 peer-focus-visible:underline">
                      <span className="block text-sm font-medium text-[#ede2cf]">{group.label}</span>
                      <span className="block text-[11px] leading-snug text-[#9f917d]">
                        {group.description}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </section>

          {/* 2. Son Levhalar */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c69c53]">
              <History className="w-3.5 h-3.5" />
              Son Levhalar
            </h3>
            <label className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 bg-[#211c17] border border-[#2e261e] cursor-pointer">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#ede2cf]">
                  Son Levhalar'ı göster ve kaydet
                </span>
                <span className="block text-[11px] leading-snug text-[#9f917d]">
                  Kapalıyken bölüm gizlenir ve yeni levha kaydedilmez. Mevcut geçmiş silinmez.
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="sr-only peer"
                checked={settings.historyEnabled}
                onChange={() =>
                  onChangeSettings({ ...settings, historyEnabled: !settings.historyEnabled })
                }
              />
              <span
                aria-hidden="true"
                className={`relative w-10 h-6 rounded-full shrink-0 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#c69c53]/60 ${
                  settings.historyEnabled ? 'bg-[#c69c53]' : 'bg-[#3a3127]'
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 rounded-full bg-[#f7eedc] transition-[left] ${
                    settings.historyEnabled ? 'left-5' : 'left-1'
                  }`}
                />
              </span>
            </label>
          </section>

          {/* 3. Sıfırla */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c69c53]">
              <RotateCcw className="w-3.5 h-3.5" />
              Sıfırla
            </h3>
            <div className="rounded-xl px-3 py-3 bg-[#211c17] border border-[#2e261e] space-y-2.5">
              <p className="text-xs text-[#9f917d] leading-relaxed">
                Boyut, istif, kağıt, mürekkep ve cetvel ayarlarını varsayılana döndürür. Yazdığınız
                metin ve Son Levhalar korunur.
              </p>
              {confirmReset ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#f3dfb4]">Emin misiniz?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false)
                      onReset()
                    }}
                    className="h-8 px-3 rounded-lg bg-red-900/60 hover:bg-red-800/70 border border-red-800/70 text-xs font-semibold text-red-100 cursor-pointer transition-colors"
                  >
                    Evet, sıfırla
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-8 px-3 rounded-lg bg-[#2a241d] hover:bg-[#383027] border border-[#3e352b] text-xs text-[#cbbba2] cursor-pointer transition-colors"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="h-8 px-3 rounded-lg bg-[#2a241d] hover:bg-red-950/40 border border-[#3e352b] hover:border-red-800/50 text-xs font-medium text-[#e5d8c3] hover:text-red-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ayarları sıfırla
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
