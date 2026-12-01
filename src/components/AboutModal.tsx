/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { RikaLogo } from './RikaLogo'
import { trackEvent } from '../lib/analytics'

interface AboutModalProps {
  isOpen: boolean
  onClose: () => void
}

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

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        className="relative w-full max-w-lg rounded-2xl bg-[#1c1814] border border-[#3a3127] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2e261e] bg-[#211c17]">
          <div className="flex items-center gap-3 min-w-0">
            <RikaLogo className="w-10 h-10 shrink-0 drop-shadow-[0_4px_12px_rgba(198,156,83,0.2)]" />
            <div className="min-w-0">
              <h2
                id="about-modal-title"
                className="font-display-serif text-lg sm:text-xl font-semibold text-[#f7eedc] truncate"
              >
                Rik&apos;a Hat Atölyesi
              </h2>
              <p className="text-xs text-[#9f917d] truncate">
                Osmanlıca &amp; Arapça Vektörel Hat Uygulaması
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            title="Kapat (Esc)"
            className="w-8 h-8 rounded-lg bg-[#2a241d] hover:bg-[#383027] border border-[#3e352b] flex items-center justify-center text-[#cbbba2] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* İçerik */}
        <div className="px-6 py-7 text-center space-y-4">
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
              title="Geliştiriciye bir çay ısmarlayarak destek olun"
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

        {/* Alt Bağlantılar */}
        <div className="px-5 py-3 border-t border-[#2f271f] bg-[#16130f] flex items-center justify-center gap-3 text-[11px] text-[#9b8c78]">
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
