/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ChevronDown,
  Sliders,
} from 'lucide-react'
import {
  RIKA_FONTS,
  type RikaFontId,
  type RikaFontMeta,
  type TextAlignOption,
} from '../lib/rikaShaper'

interface TypographyCardProps {
  isIstifOpen: boolean
  onToggleOpen: () => void
  activeFontMeta: RikaFontMeta
  fontId: RikaFontId
  onChangeFontId: (id: RikaFontId) => void
  penNibMm: number
  onChangePenNibMm: (mm: number) => void
  lineHeight: number
  onChangeLineHeight: (value: number) => void
  wordSpacing: number
  onChangeWordSpacing: (value: number) => void
  textAlign: TextAlignOption
  onChangeTextAlign: (align: TextAlignOption) => void
  autoWrap: boolean
  onToggleAutoWrap: (checked: boolean) => void
}

/**
 * Kalem üslubu, kalem ağzı kalınlığı, satır/kelime aralığı ve istif hizalama kartı.
 */
export function TypographyCard({
  isIstifOpen,
  onToggleOpen,
  activeFontMeta,
  fontId,
  onChangeFontId,
  penNibMm,
  onChangePenNibMm,
  lineHeight,
  onChangeLineHeight,
  wordSpacing,
  onChangeWordSpacing,
  textAlign,
  onChangeTextAlign,
  autoWrap,
  onToggleAutoWrap,
}: TypographyCardProps) {
  return (
    <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
      <button
        type="button"
        aria-expanded={isIstifOpen}
        onClick={onToggleOpen}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sliders className="w-4 h-4 text-[#c69c53] shrink-0" />
          <span className="text-sm font-semibold text-[#e8dac2] truncate">
            Kalem Ağzı &amp; İstif Ayarları
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-[#9c8d78] tabular-nums hidden sm:inline">
            {isIstifOpen ? 'Gizle' : `${activeFontMeta.name} • ${penNibMm.toFixed(1)} mm`}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isIstifOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
            }`}
          />
        </div>
      </button>

      {isIstifOpen && (
        <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-3.5">
          {/* Kalem Üslubu (İnce / Kalın) */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#b5a58d]">Kalem Üslubu</span>
            <div className="inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs">
              {RIKA_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeFontId(f.id)}
                  data-tooltip={f.subtitle}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    fontId === f.id
                      ? 'bg-[#c69c53] text-[#181310] font-semibold'
                      : 'text-[#a89a85] hover:text-[#e8dac2]'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          {/* Kalem Ağzı (mm) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#b5a58d]">
              <span>Kalem Ağzı (mm)</span>
              <div className="flex items-center gap-1.5">
                {[1.5, 2.5, 3.5, 5.0].map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onChangePenNibMm(mm)}
                    className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums border cursor-pointer transition-colors ${
                      Math.abs(penNibMm - mm) < 0.05
                        ? 'bg-[#c69c53]/25 border-[#c69c53] text-[#f5dfb2] font-semibold'
                        : 'bg-[#171410] border-[#2e2720] text-[#9c8d78] hover:text-[#dfd2be]'
                    }`}
                  >
                    {mm.toFixed(1)}
                  </button>
                ))}
                <span className="tabular-nums font-semibold text-[#e6d5b8] ml-1">
                  {penNibMm.toFixed(1)} mm
                </span>
              </div>
            </div>
            <input
              type="range"
              min={1.0}
              max={5.0}
              step={0.1}
              value={penNibMm}
              aria-label="Kalem ağzı kalınlığı"
              onChange={(e) => onChangePenNibMm(Number(e.target.value))}
              className="w-full accent-[#c69c53] cursor-pointer"
            />
          </div>

          {/* Satır Aralığı */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#b5a58d]">
              <span>Satır Aralığı</span>
              <span className="tabular-nums text-[#e6d5b8]">{lineHeight.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={1.25}
              max={2.4}
              step={0.05}
              value={lineHeight}
              aria-label="Satır aralığı"
              onChange={(e) => onChangeLineHeight(Number(e.target.value))}
              className="w-full accent-[#c69c53] cursor-pointer"
            />
          </div>

          {/* Kelime Aralığı */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#b5a58d]">
              <span>Kelime Aralığı (İstif Sıklığı)</span>
              <span className="tabular-nums text-[#e6d5b8]">{wordSpacing.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={-0.6}
              max={2.0}
              step={0.1}
              value={wordSpacing}
              aria-label="Kelime aralığı"
              onChange={(e) => onChangeWordSpacing(Number(e.target.value))}
              className="w-full accent-[#c69c53] cursor-pointer"
            />
          </div>

          {/* Hizalama ve Satır Kaydırma */}
          <div className="space-y-2.5 pt-2 border-t border-[#2c251d]">
            <div className="w-full grid grid-cols-4 gap-1 rounded-xl bg-[#15120f] p-1 border border-[#2d261f] text-xs">
              {(
                [
                  ['center', 'Ortalı', AlignCenter],
                  ['right', 'Sağa', AlignRight],
                  ['left', 'Sola', AlignLeft],
                  ['justify', 'İki Yana', AlignJustify],
                ] as const
              ).map(([val, lbl, Icon]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeTextAlign(val)}
                  className={`py-1.5 px-2 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    textAlign === val
                      ? 'bg-[#c69c53]/25 text-[#f5dfb2] font-semibold'
                      : 'text-[#9e8f7a] hover:text-[#dfd2be]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{lbl}</span>
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#b5a58d] cursor-pointer select-none px-0.5">
              <input
                type="checkbox"
                checked={autoWrap}
                onChange={(e) => onToggleAutoWrap(e.target.checked)}
                className="accent-[#c69c53]"
              />
              <span>Uzun metinlerde otomatik satır kaydır</span>
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
