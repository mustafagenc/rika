/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React from 'react'
import {
  RIKA_BRAND_NAME,
  RIKA_BRAND_TAGLINE,
  RIKA_LOGO_VAV_PATH,
  RIKA_LOGO_VIEWBOX,
} from '../lib/brandLogo'

interface RikaLogoProps {
  className?: string
}

/**
 * Yüksek kontrastlı altın varak levha mührü üzerinde
 * kalın Rik'a "و" (Vav) harfi ve surh (lâl) hattat ölçü noktası.
 */
export const RikaLogo: React.FC<RikaLogoProps> = ({ className = 'w-10 h-10' }) => {
  return (
    <svg
      viewBox={RIKA_LOGO_VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rika-seal-gold" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f7e2aa" />
          <stop offset="48%" stopColor="#d4a64f" />
          <stop offset="100%" stopColor="#996c22" />
        </linearGradient>
      </defs>

      {/* Parlak Altın Varak Zemin (Koyu Üst Çubukta Yüksek Kontrast) */}
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#rika-seal-gold)" />

      {/* İnce İç Cetvel Çerçevesi */}
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="11.5"
        stroke="#2b1c0c"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />

      {/* Surh (Lâl Kırmızı) Hattat Ölçü Noktası */}
      <rect
        x="21.5"
        y="17"
        width="7.2"
        height="7.2"
        rx="1"
        transform="rotate(45 21.5 17)"
        fill="#8f1d18"
      />

      {/* Otantik Kalın Rik'a "و" (Vav) Harfi */}
      <path d={RIKA_LOGO_VAV_PATH} fill="#17120d" />
    </svg>
  )
}

interface RikaBrandProps {
  asHeading?: boolean
  href?: string
  showTagline?: boolean
}

/**
 * Atölye ve alt sayfalarda ortak kullanılan tam marka kilidi (Logo + Başlık + Alt Başlık).
 */
export const RikaBrand: React.FC<RikaBrandProps> = ({
  asHeading = false,
  href,
  showTagline = true,
}) => {
  const TitleTag = asHeading ? 'h1' : 'span'
  const content = (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
      <RikaLogo className="w-8 h-8 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_4px_12px_rgba(198,156,83,0.2)]" />
      <div className="min-w-0">
        <TitleTag className="block font-display-serif text-base sm:text-2xl font-semibold tracking-wide text-[#f7eedc] whitespace-nowrap truncate leading-tight">
          {RIKA_BRAND_NAME}
        </TitleTag>
        {showTagline && (
          <p className="text-xs text-[#9f917d] hidden sm:block truncate">{RIKA_BRAND_TAGLINE}</p>
        )}
      </div>
    </div>
  )

  if (href) {
    return (
      <a href={href} className="inline-flex items-center min-w-0">
        {content}
      </a>
    )
  }

  return content
}
