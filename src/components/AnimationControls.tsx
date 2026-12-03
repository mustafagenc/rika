/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { useRef } from 'react'
import { Eye, Music, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { MAX_MUSIC_BYTES } from '../lib/videoAudio'

interface AnimationControlsProps {
  shaperReady: boolean
  hasGlyphs: boolean
  isAnimating: boolean
  animProgress: number
  animSpeed: number
  showGhostGuide: boolean
  /** Videoya kalem cızırtısı eklensin mi */
  penSound: boolean
  /** Videoya eklenecek müziğin dosya adı */
  musicName: string | null
  videoError: string | null
  onTogglePlay: () => void
  onReplay: () => void
  onScrub: (value: number) => void
  onChangeSpeed: (speed: number) => void
  onToggleGhostGuide: () => void
  onTogglePenSound: () => void
  onSelectMusic: (file: File | null) => void
  onMusicError: (message: string) => void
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
  penSound,
  musicName,
  videoError,
  onTogglePlay,
  onReplay,
  onScrub,
  onChangeSpeed,
  onToggleGhostGuide,
  onTogglePenSound,
  onSelectMusic,
  onMusicError,
}: AnimationControlsProps) {
  const disabled = !shaperReady || !hasGlyphs
  const musicInputRef = useRef<HTMLInputElement>(null)

  const handleMusicFile = (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_MUSIC_BYTES) {
      onMusicError('Müzik dosyası çok büyük (en fazla 25 MB).')
      return
    }
    onSelectMusic(file)
  }

  const toggleClass = (active: boolean) =>
    `h-8 w-8 rounded-lg border inline-grid place-items-center cursor-pointer ${
      active
        ? 'bg-[#c69c53]/15 border-[#c69c53]/50 text-[#ebd5a7]'
        : 'bg-[#26211b] border-[#383027] text-[#9c8e79] hover:text-[#e5d8c3]'
    }`

  return (
    <>
      <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] px-3.5 sm:px-4 py-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={disabled}
            aria-label={isAnimating ? 'Duraklat' : 'Kalemle Yazdır'}
            data-tooltip={isAnimating ? 'Duraklat' : 'Kalemle yazdır'}
            className="h-9 w-9 rounded-xl bg-[#c69c53] hover:bg-[#d5ad64] disabled:opacity-40 text-[#181310] inline-grid place-items-center cursor-pointer transition-colors"
          >
            {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
          </button>

          <button
            type="button"
            onClick={onReplay}
            disabled={disabled}
            aria-label="Baştan"
            data-tooltip="Baştan kamış kalemle çiz"
            className="h-9 w-9 rounded-xl bg-[#27221c] hover:bg-[#322b24] border border-[#3d342a] disabled:opacity-40 inline-grid place-items-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#c69c53]" />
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

        {/* Hız, meşk izi ve video sesi (ses yalnızca indirilen/paylaşılan MP4'e eklenir) */}
        <div className="ml-auto flex items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs mr-0.5">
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
            aria-pressed={showGhostGuide}
            aria-label="Meşk İzi"
            data-tooltip="Meşk izi: yazılırken altta soluk kılavuz çizgisini göster"
            className={toggleClass(showGhostGuide)}
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePenSound}
            aria-pressed={penSound}
            aria-label="Kalem sesi"
            data-tooltip="Kalem sesi: indirilen videoya kamış kalemin kâğıttaki sesini ekle"
            className={toggleClass(penSound)}
          >
            {penSound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => (musicName ? onSelectMusic(null) : musicInputRef.current?.click())}
            aria-pressed={!!musicName}
            aria-label={musicName ? `Müziği kaldır: ${musicName}` : 'Müzik ekle'}
            data-tooltip={
              musicName
                ? `Müzik: ${musicName}. Kaldırmak için tıkla.`
                : 'Müzik ekle: indirilen videoya kendi müziğini ekle (MP3, M4A, WAV). Kullanım hakkı size aittir.'
            }
            className={`relative ${toggleClass(!!musicName)}`}
          >
            <Music className="w-4 h-4" />
            {musicName && (
              <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#c69c53] text-[#181310] inline-grid place-items-center">
                <X className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
            )}
          </button>

          <input
            ref={musicInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              handleMusicFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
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
