/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React from 'react'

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
      viewBox="0 0 64 64"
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
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill="url(#rika-seal-gold)"
      />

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
      <path
        d="M37.45 29.72 Q36.94 29.13 36.61 28.45 Q36.27 27.78 36.27 26.76 Q36.27 25.24 37.07 23.68 Q37.87 22.12 38.46 20.93 Q39.48 18.74 40.49 16.66 Q41.51 14.59 43.03 12.9 Q44.13 11.81 45.23 11.81 Q46.41 11.81 47.38 12.4 Q48.35 12.99 48.94 13.58 Q53.0 17.72 53.0 23.55 L53.0 24.06 Q53.0 27.44 52.03 30.44 Q51.06 33.44 49.79 35.89 Q47.93 39.35 45.1 42.61 Q42.27 45.86 38.72 48.27 Q35.17 50.68 30.94 51.52 Q29.08 51.86 27.23 52.03 Q25.37 52.2 23.25 52.2 L22.41 52.2 Q19.87 52.2 17.34 51.95 Q14.8 51.69 12.35 51.52 Q11.0 51.35 11.0 50.09 Q11.0 49.07 11.76 48.57 Q18.18 45.02 25.45 42.23 Q32.72 39.44 39.73 36.57 Q43.2 35.13 45.48 32.59 Q45.48 31.83 45.14 31.24 Q44.04 31.5 42.69 31.5 Q38.97 31.5 37.45 29.72 Z"
        fill="#17120d"
      />
    </svg>
  )
}
