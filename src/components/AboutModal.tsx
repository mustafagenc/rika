/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { useEffect, useState } from 'react'
import { ArrowLeft, ExternalLink, X } from 'lucide-react'
import { RikaLogo } from './RikaLogo'
import { trackEvent } from '../lib/analytics'

export type AboutModalView = 'about' | 'opensource'

interface AboutModalProps {
  isOpen: boolean
  initialView?: AboutModalView
  onClose: () => void
}

interface OpenSourceItem {
  name: string
  description: string
  copyright?: string
  license: string
  licenseUrl: string
  projectUrl: string
}

const CORE_CREDITS: OpenSourceItem[] = [
  {
    name: 'Aref Ruqaa (Ottoman)',
    description: "Geleneksel Rik'a hattı yazı tipi ailesi",
    copyright: '© 2015–2022 The Aref Ruqaa Project Authors (EURM10)',
    license: 'SIL OFL 1.1',
    licenseUrl: '/fonts/OFL.txt',
    projectUrl: 'https://github.com/aliftype/aref-ruqaa',
  },
  {
    name: 'HarfBuzz & harfbuzzjs',
    description: 'WebAssembly tabanlı OpenType hat şekillendirme ve dizgi motoru',
    license: 'MIT',
    licenseUrl: 'https://github.com/harfbuzz/harfbuzz/blob/main/COPYING',
    projectUrl: 'https://github.com/harfbuzz/harfbuzzjs',
  },
]

const OTHER_LIBRARIES: OpenSourceItem[] = [
  {
    name: 'React & React DOM',
    description: 'Kullanıcı arayüzü kütüphanesi',
    license: 'MIT',
    licenseUrl: 'https://github.com/facebook/react/blob/main/LICENSE',
    projectUrl: 'https://react.dev',
  },
  {
    name: 'jsPDF',
    description: 'Baskıya hazır PDF levha çıktısı üretimi',
    license: 'MIT',
    licenseUrl: 'https://github.com/parallax/jsPDF/blob/master/LICENSE',
    projectUrl: 'https://github.com/parallax/jsPDF',
  },
  {
    name: 'mp4-muxer',
    description: 'Kamış kalem yazılış animasyonu MP4 video paketleyicisi',
    license: 'MIT',
    licenseUrl: 'https://github.com/Vanilagy/mp4-muxer/blob/main/LICENSE',
    projectUrl: 'https://github.com/Vanilagy/mp4-muxer',
  },
  {
    name: 'Quill and Parchment — Nickh69 (Freesound)',
    description: 'Video kalem sesi için kullanılan tüy kalem yazı kaydı',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    projectUrl: 'https://freesound.org/people/Nickh69/sounds/507864/',
  },
  {
    name: 'Lucide Icons',
    description: 'Arayüz simge seti (lucide-react)',
    license: 'ISC',
    licenseUrl: 'https://lucide.dev/license',
    projectUrl: 'https://lucide.dev',
  },
  {
    name: 'Cormorant Garamond, Plus Jakarta Sans & Noto Naskh Arabic',
    description: 'Arayüz başlıkları, metinler ve sanal klavye yazı tipleri',
    license: 'SIL OFL 1.1',
    licenseUrl: 'https://openfontlicense.org',
    projectUrl: 'https://fonts.google.com',
  },
  {
    name: '@vercel/speed-insights',
    description: 'Anonim web performans ölçümü',
    license: 'Apache-2.0',
    licenseUrl: 'https://github.com/vercel/speed-insights/blob/main/LICENSE',
    projectUrl: 'https://github.com/vercel/speed-insights',
  },
  {
    name: 'web-push',
    description: 'İsteğe bağlı Günün Meşki & Cuma Levhası VAPID Web Push şifrelemesi',
    license: 'MPL-2.0',
    licenseUrl: 'https://github.com/web-push-libs/web-push/blob/master/LICENSE',
    projectUrl: 'https://github.com/web-push-libs/web-push',
  },
]

function TeaGlassIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Tüten ince çay buharı */}
      <path d="M10.2 5c0-1 .8-1.4.8-2.4" opacity="0.75" />
      <path d="M13.8 5c0-1 .8-1.4.8-2.4" opacity="0.75" />
      {/* Çay dem dolgusu */}
      <path
        d="M8.3 10.2h7.4c-.5 1.1-1.1 2-1.1 3.3 0 1.7 1.8 3 1.2 4.8-.3.7-1.1 1.1-2 1.1h-3.6c-.9 0-1.7-.4-2-1.1-.6-1.8 1.2-3.1 1.2-4.8 0-1.3-.6-2.2-1.1-3.3Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="none"
      />
      {/* İnce belli çay bardağı gövdesi */}
      <path d="M7 7.5h10c0 2.7-2.4 4.1-2.4 6 0 1.7 1.8 3 1.2 4.9-.3.8-1.1 1.1-2 1.1h-3.6c-.9 0-1.7-.3-2-1.1-.6-1.9 1.2-3.2 1.2-4.9 0-1.9-2.4-3.3-2.4-6Z" />
      {/* Çay tabağı */}
      <path d="M5.5 21c3.6 1.1 9.4 1.1 13 0" />
    </svg>
  )
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  initialView = 'about',
  onClose,
}) => {
  const [view, setView] = useState<AboutModalView>(initialView)

  useEffect(() => {
    if (isOpen) {
      setView(initialView)
    }
  }, [isOpen, initialView])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (view === 'opensource' && initialView === 'about') {
          setView('about')
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, initialView, onClose, view])

  if (!isOpen) return null

  const isOpenSourceView = view === 'opensource'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        className="relative w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-[#1c1814] border border-[#3a3127] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2e261e] bg-[#211c17] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {isOpenSourceView ? (
              <button
                type="button"
                onClick={() => setView('about')}
                aria-label="Hakkında görünümüne dön"
                data-tooltip="Hakkında görünümüne dön"
                className="w-9 h-9 rounded-lg bg-[#2a241d] hover:bg-[#383027] border border-[#3e352b] flex items-center justify-center text-[#dfc288] cursor-pointer transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <RikaLogo className="w-10 h-10 shrink-0 drop-shadow-[0_4px_12px_rgba(198,156,83,0.2)]" />
            )}
            <div className="min-w-0">
              <h2
                id="about-modal-title"
                className="font-display-serif text-lg sm:text-xl font-semibold text-[#f7eedc] truncate"
              >
                {isOpenSourceView ? 'Açık Kaynak Bileşenler' : "Rik'a Hat Atölyesi"}
              </h2>
              <p className="text-xs text-[#9f917d] truncate">
                {isOpenSourceView
                  ? 'Üçüncü taraf yazı tipleri, kütüphaneler ve lisans bildirimleri'
                  : 'Osmanlıca & Arapça Vektörel Hat Uygulaması'}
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

        {/* İçerik */}
        {isOpenSourceView ? (
          <div className="px-5 sm:px-6 py-5 overflow-y-auto space-y-4 text-left">
            <p className="text-xs text-[#b8a78f] leading-relaxed">
              Bu uygulama, ana lisansından (PolyForm Noncommercial 1.0.0) bağımsız olarak kendi
              lisans koşullarıyla sunulan aşağıdaki açık kaynak projelerden güç alır:
            </p>

            {/* Öne Çıkan Hat & Dizgi Çekirdeği */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#c69c53]">
                Hat &amp; Dizgi Çekirdeği
              </h3>
              <div className="space-y-2">
                {CORE_CREDITS.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl bg-[#241e18] border border-[#3a3025] px-3.5 py-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <a
                        href={item.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#f5e6c8] hover:text-[#fae8c0] transition-colors"
                      >
                        <span>{item.name}</span>
                        <ExternalLink className="w-3 h-3 text-[#a7957c] shrink-0" />
                      </a>
                      <a
                        href={item.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-tooltip={`${item.name} — ${item.license} lisans metni`}
                        className="shrink-0 px-2 py-0.5 rounded-md bg-[#c69c53]/15 hover:bg-[#c69c53]/25 border border-[#c69c53]/40 text-[11px] font-medium text-[#ebd19b] transition-colors"
                      >
                        {item.license}
                      </a>
                    </div>
                    <p className="text-xs text-[#c7b79e] leading-snug">{item.description}</p>
                    {item.copyright && (
                      <p className="text-[11px] text-[#968671] leading-snug">{item.copyright}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Diğer Kütüphaneler */}
            <div className="space-y-2 pt-1">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#a89882]">
                Diğer Kütüphaneler &amp; Yazı Tipleri
              </h3>
              <div className="rounded-xl bg-[#201b16] border border-[#312920] divide-y divide-[#2c251d]">
                {OTHER_LIBRARIES.map((item) => (
                  <div
                    key={item.name}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <a
                        href={item.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#e7d9c1] hover:text-[#f5e6c8] transition-colors"
                      >
                        <span className="truncate">{item.name}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-[#8f7f6a] shrink-0" />
                      </a>
                      <p className="text-[11px] text-[#9c8d78] leading-snug">{item.description}</p>
                    </div>
                    <a
                      href={item.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-tooltip={`${item.name} — ${item.license} lisans metni`}
                      className="shrink-0 px-2 py-0.5 rounded bg-[#2a231c] hover:bg-[#352c23] border border-[#3c3228] text-[10px] font-medium text-[#cbbba2] hover:text-[#ebd19b] transition-colors"
                    >
                      {item.license}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-6 py-7 overflow-y-auto text-center space-y-4">
            <p className="text-sm sm:text-[15px] text-[#f0e4d0] leading-relaxed">
              Bu uygulama{' '}
              <a
                href="https://mustafagenc.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#f2d8a0] hover:text-[#fae6bb] underline underline-offset-4 decoration-[#c69c53]/60 hover:decoration-[#c69c53] font-medium transition-colors"
              >
                Mustafa Genç
              </a>{' '}
              tarafından geliştirilmiştir.
            </p>

            <p className="text-xs sm:text-sm text-[#cbbba2] leading-relaxed">
              Rik&apos;a hat yazma dersi sürecinde Osmanlı Türkçesini okuyup yazma pratiğini pekiştirmek için kişisel bir öğrenme aracı olarak ortaya çıktı; aynı merak ve sevgiyi paylaşan herkesin faydalanabilmesi için sunuldu.
            </p>

            <p className="text-xs sm:text-sm text-[#b9a890] leading-relaxed pt-1">
              Tamamen ücretsiz ve reklamsız sunulan bu uygulamanın gelişimine katkıda bulunmak isterseniz bir çay ikram edebilirsiniz:
            </p>

            <div className="pt-1">
              <a
                href="https://buymeacoffee.com/mustafagenc"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('click_support_tea', { location: 'about_modal' })}
                data-tooltip="Geliştiriciye bir çay ısmarlayarak destek olun"
                className="inline-flex h-10 px-5 rounded-xl bg-[#c69c53]/15 hover:bg-[#c69c53]/25 border border-[#c69c53]/55 hover:border-[#c69c53] text-[#f5e3bc] font-medium text-sm items-center gap-2 transition-colors"
              >
                <TeaGlassIcon className="w-4 h-4 text-[#dfa950] shrink-0" />
                <span>Çay Ismarla</span>
              </a>
            </div>

            <p className="pt-2 border-t border-[#2c251d] text-[11px] text-[#a39480] leading-relaxed">
              Osmanlıca imlâ çevirisi, hat dizgisi ve hazır örnek meâllerinde sehven hata bulunabilir. Bir hata fark ederseniz{' '}
              <a
                href="https://mustafagenc.com/iletisim"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d6c5ab] hover:text-[#f2d8a0] underline underline-offset-2 decoration-[#c69c53]/45 hover:decoration-[#c69c53] transition-colors"
              >
                lütfen bildirin
              </a>
              .
            </p>
          </div>
        )}

        {/* Alt Bağlantılar */}
        <div className="px-5 py-3 border-t border-[#2f271f] bg-[#16130f] flex items-center justify-center gap-3 text-[11px] text-[#9b8c78] shrink-0">
          <a
            href="/LICENSE.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#d8c8b0] underline underline-offset-2 decoration-[#6d5f4d]"
          >
            Lisans
          </a>
          <span aria-hidden="true" className="text-[#54493b]">
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              const next = isOpenSourceView ? 'about' : 'opensource'
              setView(next)
              if (next === 'opensource') {
                trackEvent('open_opensource_credits', { location: 'about_modal' })
              }
            }}
            className="hover:text-[#d8c8b0] underline underline-offset-2 decoration-[#6d5f4d] cursor-pointer"
          >
            {isOpenSourceView ? '← Hakkında' : 'Açık Kaynak'}
          </button>
          <span aria-hidden="true" className="text-[#54493b]">
            ·
          </span>
          <a
            href="https://mustafagenc.com/iletisim"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#d8c8b0] underline underline-offset-2 decoration-[#6d5f4d]"
          >
            İletişim
          </a>
        </div>
      </div>
    </div>
  )
}
