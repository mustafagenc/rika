/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { Download, FileImage, Info, Smartphone } from 'lucide-react'
import { RikaBrand } from './RikaLogo'
import { PushNotificationsMenu } from './PushNotificationsMenu'

interface AtelierHeaderProps {
  hasInstallPrompt: boolean
  onInstallPwa: () => void
  onOpenAbout: () => void
}

/**
 * Ana uygulama üst başlık çubuğu.
 */
export function AtelierHeader({
  hasInstallPrompt,
  onInstallPwa,
  onOpenAbout,
}: AtelierHeaderProps) {
  return (
    <header className="border-b border-[#2e2720] bg-[#1b1713]/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-380 mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        <RikaBrand asHeading href="/" />

        {/* Örnekler, Yükleme & Destek Butonları */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href="/ornekler"
            aria-label="Örnekler"
            data-tooltip="Hazır örnek levhalar galerisini aç"
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 justify-center rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <FileImage className="w-4 h-4 text-[#c69c53] shrink-0" />
            <span className="hidden sm:inline">Örnekler</span>
          </a>
          <a
            href="/duvar-kagitlari"
            aria-label="Duvar Kâğıtları"
            data-tooltip="Telefon duvar kâğıtlarını aç"
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#c69c53] shrink-0" />
            <span className="hidden sm:inline">Duvar Kâğıtları</span>
          </a>
          {hasInstallPrompt && (
            <button
              type="button"
              onClick={onInstallPwa}
              data-tooltip="Uygulamayı Cihaza Yükle"
              aria-label="Uygulamayı Cihaza Yükle"
              className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 text-[#c69c53] shrink-0" />
              <span className="hidden sm:inline">Uygulamayı Cihaza Yükle</span>
            </button>
          )}
          <PushNotificationsMenu />
          <button
            type="button"
            onClick={onOpenAbout}
            data-tooltip="Uygulama hakkında ve destek"
            className="inline-flex h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#c69c53]/12 hover:bg-[#c69c53]/22 border border-[#c69c53]/45 hover:border-[#c69c53] text-[#f3dfb4] font-medium text-xs sm:text-sm items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Info className="w-4 h-4 text-[#dfa950] shrink-0" />
            <span>Hakkında</span>
          </button>
        </div>
      </div>
    </header>
  )
}
