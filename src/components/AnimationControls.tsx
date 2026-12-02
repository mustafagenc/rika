/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { Eye, Pause, Play, RotateCcw } from 'lucide-react'

interface AnimationControlsProps {
  shaperReady: boolean
  hasGlyphs: boolean
  isAnimating: boolean
  animProgress: number
  animSpeed: number
  showGhostGuide: boolean
  videoError: string | null
  onTogglePlay: () => void
  onReplay: () => void
  onScrub: (value: number) => void
  onChangeSpeed: (speed: number) => void
  onToggleGhostGuide: () => void
}

/**
 * Kamış kalem yazılış animasyonu oynatma, zaman çubuğu, hız ve meşk kılavuzu kontrolleri.
 */
export function AnimationControls({
  shaperReady,
  hasGlyphs,
  isAnimating,
  animProgress,
  animSpeed,
  showGhostGuide,
  videoError,
  onTogglePlay,
  onReplay,
  onScrub,
  onChangeSpeed,
  onToggleGhostGuide,
}: AnimationControlsProps) {
  const disabled = !shaperReady || !hasGlyphs

  return (
    <>
      <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="w-full sm:w-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={disabled}
            className="h-9 px-4 rounded-xl bg-[#c69c53] hover:bg-[#d5ad64] disabled:opacity-40 text-[#181310] font-semibold text-xs sm:text-sm inline-grid place-items-center cursor-pointer transition-colors"
          >
            <span
              aria-hidden={!isAnimating}
              className={`[grid-area:1/1] inline-flex items-center justify-center gap-1.5 ${
                isAnimating ? '' : 'invisible'
              }`}
            >
              <Pause className="w-4 h-4 shrink-0" />
              <span>Duraklat</span>
            </span>
            <span
              aria-hidden={isAnimating}
              className={`[grid-area:1/1] inline-flex items-center justify-center gap-1.5 ${
                isAnimating ? 'invisible' : ''
              }`}
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Kalemle Yazdır</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            disabled={disabled}
            data-tooltip="Baştan kamış kalemle çiz"
            className="h-9 px-3 rounded-xl bg-[#27221c] hover:bg-[#322b24] border border-[#3d342a] disabled:opacity-40 text-xs text-[#dfd2be] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
            <span>Baştan</span>
          </button>
        </div>

        {/* Zaman Çubuğu (Scrubber) */}
        <div className="flex-1 min-w-[140px] sm:min-w-[160px] flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={1}
            step={0.002}
            value={animProgress}
            aria-label="Yazılış animasyonu ilerlemesi"
            onChange={(e) => onScrub(parseFloat(e.target.value))}
            className="w-full accent-[#c69c53] cursor-pointer"
          />
          <span className="text-xs tabular-nums text-[#a89a85] w-10 text-right shrink-0">
            %{Math.round(animProgress * 100)}
          </span>
        </div>

        {/* Hız ve Kılavuz Seçenekleri */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs">
            {[
              [0.5, '0.5x'],
              [1, '1x'],
              [2, '2x'],
            ].map(([spd, lbl]) => (
              <button
                key={lbl}
                type="button"
                onClick={() => onChangeSpeed(spd as number)}
                className={`px-2 py-1 rounded-md cursor-pointer ${
                  animSpeed === spd
                    ? 'bg-[#c69c53]/25 text-[#f3dfb4] font-semibold'
                    : 'text-[#9c8e79] hover:text-[#e5d8c3]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleGhostGuide}
            data-tooltip="Yazılırken altta soluk meşk kılavuz çizgisini göster"
            className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer ${
              showGhostGuide
                ? 'bg-[#c69c53]/15 border-[#c69c53]/50 text-[#ebd5a7]'
                : 'bg-[#26211b] border-[#383027] text-[#9c8e79]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Meşk İzi</span>
          </button>
        </div>
      </div>

      {videoError && (
        <p className="text-[11px] text-red-300 bg-red-950/40 border border-red-800/50 rounded-xl px-3 py-2">
          {videoError}
        </p>
      )}
    </>
  )
}
