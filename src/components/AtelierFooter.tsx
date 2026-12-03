/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { Mail } from 'lucide-react'

interface AtelierFooterProps {
  onOpenOpenSource: () => void
}

/**
 * Ana uygulama alt bilgi ve sosyal medya bağlantıları çubuğu.
 */
export function AtelierFooter({ onOpenOpenSource }: AtelierFooterProps) {
  return (
    <footer className="max-w-380 w-full mx-auto px-4 sm:px-6 pb-5">
      <div className="border-t border-[#2a231c] pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#a69781]">
        <div className="flex items-center gap-1.5">
          <a
            href="https://www.youtube.com/@rikapp-tr"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="YouTube — @rikapp-tr"
            aria-label="YouTube"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
              <path d="m10 15 5-3-5-3z" />
            </svg>
          </a>
          <a
            href="https://www.instagram.com/rikapp.tr"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="Instagram — @rikapp.tr"
            aria-label="Instagram"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>
          <a
            href="https://www.facebook.com/rikapp.tr/"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="Facebook — rikapp.tr"
            aria-label="Facebook"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
          </a>
          <a
            href="https://pinterest.com/rikaapptr/"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="Pinterest — rikaapptr"
            aria-label="Pinterest"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9.5" />
              <path d="M8.5 20.5 11 11" />
              <path d="M10.5 14.5c.8.9 2.1 1.4 3.4 1.1 2.2-.5 3.4-2.8 3.1-5.1-.4-2.7-2.8-4.5-5.6-4.2-3 .3-5 2.7-4.5 5.4.2 1 .8 1.9 1.6 2.3" />
            </svg>
          </a>
          <a
            href="https://www.tiktok.com/@rikapp.tr"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="TikTok — @rikapp.tr"
            aria-label="TikTok"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <path d="M9 12a4 4 0 1 0 4 4V2a5 5 0 0 0 5 5" />
            </svg>
          </a>
          <a
            href="https://mustafagenc.com/iletisim"
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="İletişim"
            aria-label="İletişim"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
          <span>
            © 2026{' '}
            <a
              href="https://mustafagenc.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#cbbba2] hover:text-[#f2d8a0] underline underline-offset-2 decoration-[#c69c53]/40 hover:decoration-[#c69c53] transition-colors"
            >
              Mustafa Genç
            </a>{' '}
            · Tüm hakları saklıdır ·{' '}
            <a
              href="/LICENSE.txt"
              target="_blank"
              rel="noopener noreferrer"
              data-tooltip="PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir"
              className="underline underline-offset-2 decoration-[#7a6d5b]/50 hover:text-[#cbbba2] transition-colors"
            >
              Lisans
            </a>{' '}
            ·{' '}
            <button
              type="button"
              onClick={onOpenOpenSource}
              data-tooltip="Üçüncü taraf açık kaynak bileşenler ve lisanslar"
              className="inline p-0 bg-transparent border-0 underline underline-offset-2 decoration-[#7a6d5b]/50 hover:text-[#cbbba2] transition-colors cursor-pointer"
            >
              Açık Kaynak
            </button>
          </span>
        </div>
      </div>
    </footer>
  )
}
