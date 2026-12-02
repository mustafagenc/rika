/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { useEffect, useRef, type ChangeEvent, type RefObject } from 'react'
import { ChevronDown, Frame, ImagePlus, Layers, Palette, X } from 'lucide-react'
import {
  ensurePaperTextureLoaded,
  FRAME_COLOR_PRESETS,
  FRAME_STYLES,
  INK_PRESETS,
  PAPER_COLOR_PRESETS,
  PAPER_STYLES,
  renderFrameSwatchToCanvas,
  renderPaperToCanvas,
  subscribePaperTextures,
  type FrameStyleId,
  type FrameStyleMeta,
  type InkPreset,
  type PaperStyle,
  type PaperStyleId,
} from '../lib/paperTextures'

function PaperSwatch({ paper }: { paper: PaperStyle }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    if (paper.isTransparent || !ref.current) return
    const paint = () => {
      const ctx = ref.current?.getContext('2d')
      if (!ctx) return
      renderPaperToCanvas(ctx, 72, 52, paper.id, false, undefined, 1, 'klasik', false)
    }
    paint()
    return subscribePaperTextures(paint)
  }, [paper.id, paper.isTransparent])

  if (paper.isTransparent) {
    return <span className="w-7 h-5 rounded-md shrink-0 border border-black/30 checkerboard-bg" />
  }
  return (
    <canvas
      ref={ref}
      width={72}
      height={52}
      className="w-7 h-5 rounded-md shrink-0 border border-black/30 object-cover"
    />
  )
}

function FrameSwatch({
  frameStyle,
  frameColor,
  isDark,
}: {
  frameStyle: FrameStyleId
  frameColor: string
  isDark: boolean
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    renderFrameSwatchToCanvas(ctx, 76, 54, frameStyle, frameColor, isDark)
  }, [frameStyle, frameColor, isDark])

  return (
    <canvas
      ref={ref}
      width={76}
      height={54}
      className="w-7 h-5 rounded-md shrink-0 border border-black/30 object-cover"
    />
  )
}

interface AppearanceCardsProps {
  isPaperOpen: boolean
  onTogglePaperOpen: () => void
  paperStyle: PaperStyleId
  activePaperMeta: PaperStyle
  paperColor: string
  activePaperColorMeta: InkPreset | null
  customImageName: string | null
  customImageInputRef: RefObject<HTMLInputElement | null>
  onCustomImageChange: (e: ChangeEvent<HTMLInputElement>) => void
  onSelectPaper: (id: PaperStyleId) => void
  onRemoveCustomImage: () => void
  onSelectPaperColor: (color: string) => void
  textureIntensity: number
  onChangeTextureIntensity: (value: number) => void
  isInkOpen: boolean
  onToggleInkOpen: () => void
  inkColor: string
  activeInkMeta: { id: string; name: string; color: string } | null
  onChangeInkColor: (color: string) => void
  isFrameOpen: boolean
  onToggleFrameOpen: () => void
  showFrame: boolean
  onToggleShowFrame: (show: boolean) => void
  frameStyle: FrameStyleId
  activeFrameMeta: FrameStyleMeta
  onSelectFrameStyle: (id: FrameStyleId) => void
  frameColor: string
  onSelectFrameColor: (color: string) => void
}

/**
 * Kağıt dokusu, mürekkep rengi ve tezhip cetveli & çerçeve ayar kartları.
 */
export function AppearanceCards({
  isPaperOpen,
  onTogglePaperOpen,
  paperStyle,
  activePaperMeta,
  paperColor,
  activePaperColorMeta,
  customImageName,
  customImageInputRef,
  onCustomImageChange,
  onSelectPaper,
  onRemoveCustomImage,
  onSelectPaperColor,
  textureIntensity,
  onChangeTextureIntensity,
  isInkOpen,
  onToggleInkOpen,
  inkColor,
  activeInkMeta,
  onChangeInkColor,
  isFrameOpen,
  onToggleFrameOpen,
  showFrame,
  onToggleShowFrame,
  frameStyle,
  activeFrameMeta,
  onSelectFrameStyle,
  frameColor,
  onSelectFrameColor,
}: AppearanceCardsProps) {
  return (
    <>
      {/* Kağıt Dokusu Kartı (Accordion - Varsayılan Açık) */}
      <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
        <button
          type="button"
          aria-expanded={isPaperOpen}
          onClick={onTogglePaperOpen}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-[#c69c53] shrink-0" />
            <span className="text-sm font-semibold text-[#e8dac2] truncate">Kağıt Dokusu</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#9c8d78] hidden sm:inline">
              {isPaperOpen ? 'Gizle' : activePaperMeta.name}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isPaperOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
              }`}
            />
          </div>
        </button>

        {isPaperOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-3">
            <input
              ref={customImageInputRef}
              type="file"
              accept="image/*"
              onChange={onCustomImageChange}
              className="hidden"
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {PAPER_STYLES.map((p) => {
                const isCustomTile = p.id === 'ozel-gorsel'
                const hasCustom = Boolean(customImageName)
                const isActive = paperStyle === p.id

                if (isCustomTile && hasCustom) {
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border transition-all flex items-center gap-1 pr-1 ${
                        isActive
                          ? 'bg-[#c69c53]/15 border-[#c69c53] text-[#f7e5bd]'
                          : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectPaper(p.id)}
                        data-tooltip={p.subtitle}
                        className="flex-1 min-w-0 px-2 py-1.5 text-left cursor-pointer flex items-center gap-2"
                      >
                        <PaperSwatch paper={p} />
                        <span className="text-xs font-medium truncate">{p.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onRemoveCustomImage}
                        data-tooltip="Görseli kaldır"
                        aria-label="Görseli kaldır"
                        className="p-1 rounded-lg text-[#a89a85] hover:text-red-300 hover:bg-red-950/50 cursor-pointer transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )
                }

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPaper(p.id)}
                    onMouseEnter={() => {
                      if (p.textureUrl) void ensurePaperTextureLoaded(p.id)
                    }}
                    onFocus={() => {
                      if (p.textureUrl) void ensurePaperTextureLoaded(p.id)
                    }}
                    data-tooltip={p.subtitle}
                    className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                      isActive
                        ? 'bg-[#c69c53]/15 border-[#c69c53] text-[#f7e5bd]'
                        : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                    }`}
                  >
                    {isCustomTile ? (
                      <span className="w-7 h-5 rounded-md shrink-0 border border-dashed border-[#c69c53]/60 bg-[#181410] inline-flex items-center justify-center text-[#c69c53]">
                        <ImagePlus className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <PaperSwatch paper={p} />
                    )}
                    <span className="text-xs font-medium truncate">
                      {isCustomTile ? 'Kendi Görselin' : p.name}
                    </span>
                  </button>
                )
              })}
            </div>

            {paperStyle === 'duz-renk' && (
              <div className="space-y-2.5 px-3 py-2.5 rounded-xl bg-[#161310] border border-[#2c251d]">
                <div className="flex items-center justify-between text-xs text-[#a89a85]">
                  <span>
                    {activePaperColorMeta ? activePaperColorMeta.name : 'Özel Arka Plan Rengi'}
                  </span>
                  <span className="font-mono text-[11px] uppercase">{paperColor}</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PAPER_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectPaperColor(c.color)}
                      data-tooltip={c.name}
                      className={`h-7 px-2 rounded-lg border text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                        paperColor.toLowerCase() === c.color.toLowerCase()
                          ? 'border-[#c69c53] bg-[#c69c53]/15 text-[#f6e3ba]'
                          : 'border-[#383027] bg-[#25201a] text-[#cbbca6] hover:border-[#574a3b]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      <span>{c.name}</span>
                    </button>
                  ))}

                  <label
                    data-tooltip="Özel arka plan rengi seç"
                    className="h-7 px-2 rounded-lg border border-[#383027] bg-[#25201a] text-[11px] text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
                  >
                    <input
                      type="color"
                      value={paperColor}
                      onChange={(e) => onSelectPaperColor(e.target.value)}
                      className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                    />
                    <span>Özel</span>
                  </label>
                </div>
              </div>
            )}

            {(activePaperMeta.textureUrl || (paperStyle === 'ozel-gorsel' && customImageName)) && (
              <div className="space-y-2 px-2.5 py-2 rounded-xl bg-[#161310] border border-[#2c251d]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#b5a58d]">
                    <span>
                      {paperStyle === 'ozel-gorsel'
                        ? 'Görsel Yoğunluğu (Okunabilirlik Ayarı)'
                        : 'Ebru Doku Yoğunluğu (Okunabilirlik Ayarı)'}
                    </span>
                    <span className="tabular-nums font-medium text-[#e6d5b8]">
                      %{Math.round(textureIntensity * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1}
                    step={0.05}
                    value={textureIntensity}
                    aria-label="Kağıt doku yoğunluğu"
                    onChange={(e) => onChangeTextureIntensity(Number(e.target.value))}
                    className="w-full accent-[#c69c53] cursor-pointer"
                  />
                </div>

                {paperStyle === 'ozel-gorsel' && customImageName && (
                  <div className="pt-1.5 border-t border-[#262019] flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#9e8e78] truncate" data-tooltip={customImageName}>
                      {customImageName} · cihazda işlenir
                    </span>
                    <button
                      type="button"
                      onClick={() => customImageInputRef.current?.click()}
                      className="px-2 py-0.5 rounded-md bg-[#25201a] hover:bg-[#312a22] border border-[#3a3127] text-[#e6d5b8] cursor-pointer transition-colors shrink-0"
                    >
                      Değiştir
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mürekkep Rengi Kartı (Accordion - Varsayılan Açık) */}
      <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
        <button
          type="button"
          aria-expanded={isInkOpen}
          onClick={onToggleInkOpen}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="w-4 h-4 text-[#c69c53] shrink-0" />
            <span className="text-sm font-semibold text-[#e8dac2] truncate">Mürekkep Rengi</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInkOpen && (
              <span
                className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                style={{ backgroundColor: inkColor }}
              />
            )}
            <span className="text-[11px] text-[#9c8d78] hidden sm:inline">
              {isInkOpen ? 'Gizle' : activeInkMeta ? activeInkMeta.name : inkColor.toUpperCase()}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isInkOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
              }`}
            />
          </div>
        </button>

        {isInkOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#a89a85]">
              <span>{activeInkMeta ? activeInkMeta.name : 'Özel Mürekkep Tonu'}</span>
              <span className="font-mono text-[11px] uppercase">{inkColor}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {INK_PRESETS.map((ink) => (
                <button
                  key={ink.id}
                  type="button"
                  onClick={() => onChangeInkColor(ink.color)}
                  data-tooltip={ink.name}
                  className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    inkColor.toLowerCase() === ink.color.toLowerCase()
                      ? 'border-[#c69c53] bg-[#c69c53]/15 text-[#f6e3ba]'
                      : 'border-[#383027] bg-[#25201a] text-[#cbbca6] hover:border-[#574a3b]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/20"
                    style={{ backgroundColor: ink.color }}
                  />
                  <span>{ink.name}</span>
                </button>
              ))}

              <label
                data-tooltip="Özel mürekkep rengi seç"
                className="h-8 px-2.5 rounded-lg border border-[#383027] bg-[#25201a] text-xs text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
              >
                <input
                  type="color"
                  value={inkColor}
                  onChange={(e) => onChangeInkColor(e.target.value)}
                  className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                />
                <span>Özel</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Tezhip Cetveli & Çerçeve Kartı (Accordion - Varsayılan Açık) */}
      <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
        <button
          type="button"
          aria-expanded={isFrameOpen}
          onClick={onToggleFrameOpen}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Frame className="w-4 h-4 text-[#c69c53] shrink-0" />
            <span className="text-sm font-semibold text-[#e8dac2] truncate">
              Tezhip Cetveli &amp; Çerçeve
            </span>
            {!showFrame && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#2a231c] border border-[#3d342a] text-[#9c8d78] shrink-0">
                Kapalı
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#9c8d78] hidden sm:inline">
              {isFrameOpen ? 'Gizle' : showFrame ? activeFrameMeta.name : 'Cetvel Yok'}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isFrameOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
              }`}
            />
          </div>
        </button>

        {isFrameOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-3.5">
            {/* Cetvel Açma / Kapatma Anahtarı */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#161310] border border-[#2c251d]">
              <span className="text-xs text-[#cbbca6]">Cetvel Görünümü</span>
              <div className="inline-flex rounded-lg bg-[#1d1915] p-0.5 border border-[#322a22] text-xs">
                <button
                  type="button"
                  onClick={() => onToggleShowFrame(true)}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    showFrame
                      ? 'bg-[#c69c53] text-[#181310] font-semibold'
                      : 'text-[#9c8d78] hover:text-[#e8dac2]'
                  }`}
                >
                  Açık
                </button>
                <button
                  type="button"
                  onClick={() => onToggleShowFrame(false)}
                  className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                    !showFrame
                      ? 'bg-[#362e25] text-[#f3ece1] font-semibold'
                      : 'text-[#9c8d78] hover:text-[#e8dac2]'
                  }`}
                >
                  Kapalı
                </button>
              </div>
            </div>

            {paperStyle === 'seffaf' && (
              <p className="text-[11px] text-[#b89b67] bg-[#c69c53]/10 border border-[#c69c53]/25 rounded-xl px-3 py-2">
                Şeffaf zeminde yalnızca hat çıktısı alınır; tezhip cetveli kağıt ve ebru zeminlerde görünür.
              </p>
            )}

            {/* Çerçeve / Cetvel Çeşitleri */}
            <div className={`space-y-1.5 transition-opacity ${!showFrame ? 'opacity-55' : ''}`}>
              <div className="flex items-center justify-between text-xs text-[#a89a85]">
                <span>Çerçeve Çeşidi</span>
                <span className="text-[11px] text-[#cbbca6]">{activeFrameMeta.name}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {FRAME_STYLES.map((fs) => {
                  const active = showFrame && frameStyle === fs.id
                  return (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => onSelectFrameStyle(fs.id)}
                      data-tooltip={fs.subtitle}
                      className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-[#c69c53]/15 border-[#c69c53] text-[#f7e5bd]'
                          : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                      }`}
                    >
                      <FrameSwatch
                        frameStyle={fs.id}
                        frameColor={frameColor}
                        isDark={Boolean(activePaperMeta.isDark)}
                      />
                      <span className="text-xs font-medium truncate">{fs.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Cetvel Rengi Seçenekleri */}
            <div
              className={`space-y-2 pt-2 border-t border-[#2c251d] transition-opacity ${
                !showFrame ? 'opacity-55' : ''
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#a89a85]">
                <span>Cetvel Rengi</span>
                <span className="font-mono text-[11px] uppercase">{frameColor}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {FRAME_COLOR_PRESETS.map((fc) => {
                  const active = showFrame && frameColor.toLowerCase() === fc.color.toLowerCase()
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      onClick={() => onSelectFrameColor(fc.color)}
                      data-tooltip={fc.name}
                      className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                        active
                          ? 'border-[#c69c53] bg-[#c69c53]/15 text-[#f6e3ba]'
                          : 'border-[#383027] bg-[#25201a] text-[#cbbca6] hover:border-[#574a3b]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: fc.color }}
                      />
                      <span>{fc.name}</span>
                    </button>
                  )
                })}

                <label
                  data-tooltip="Özel cetvel rengi seç"
                  className="h-8 px-2.5 rounded-lg border border-[#383027] bg-[#25201a] text-xs text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
                >
                  <input
                    type="color"
                    value={frameColor}
                    onChange={(e) => onSelectFrameColor(e.target.value)}
                    className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                  />
                  <span>Özel</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
