/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { RefObject } from 'react'
import {
  Check,
  ChevronDown,
  Download,
  FileImage,
  FileText,
  FileType2,
  Film,
  FolderOpen,
  Link2,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react'
import {
  CANVAS_PRESETS,
  type CanvasPresetId,
  type CanvasPresetMeta,
} from '../lib/rikaShaper'

export interface ReadyVideoShare {
  blob: Blob
  file: File
  filename: string
}

interface StageToolbarProps {
  toolbarRef: RefObject<HTMLDivElement | null>
  openToolbarMenu: 'preset' | 'share' | 'export' | null
  onToggleToolbarMenu: (menu: 'preset' | 'share' | 'export') => void
  onCloseToolbarMenu: () => void
  activeCanvasPreset: CanvasPresetMeta
  canvasPreset: CanvasPresetId
  onSelectCanvasPreset: (id: CanvasPresetId) => void
  shapedWidth: number
  shapedHeight: number
  shaperReady: boolean
  hasGlyphs: boolean
  videoProgress: number | null
  exportingFormat: string | null
  isSharing: boolean
  shareNotice: string | null
  readyVideoShare: ReadyVideoShare | null
  animSpeed: number
  onResetAtelier: () => void
  onOpenDesignFile: () => void
  onShareImage: () => void
  onShareVideo: () => void
  onShareDesignLink: () => void
  onExport: (fmt: 'png' | 'svg' | 'pdf') => void
  onExportVideo: () => void
  onShareReadyVideo: (target: ReadyVideoShare) => void
  onDownloadReadyVideo: (target: ReadyVideoShare) => void
  onDismissReadyVideo: () => void
}

function getPresetShapeClass(id: CanvasPresetId): string {
  switch (id) {
    case 'square-1x1':
      return 'w-3 h-3'
    case 'post-4x5':
    case 'pinterest-2x3':
      return 'w-2.5 h-3.5'
    case 'reels-9x16':
    case 'youtube-shorts':
      return 'w-2 h-3.5'
    case 'facebook-cover':
      return 'w-4 h-2'
    case 'facebook-post':
    case 'wide-16x9':
      return 'w-4 h-2.5'
    default:
      return 'w-3.5 h-2.5 border-dashed'
  }
}

/**
 * Levha boyutu seçici, sıfırlama, paylaşım ve dışa aktarma araç çubuğu.
 */
export function StageToolbar({
  toolbarRef,
  openToolbarMenu,
  onToggleToolbarMenu,
  onCloseToolbarMenu,
  activeCanvasPreset,
  canvasPreset,
  onSelectCanvasPreset,
  shapedWidth,
  shapedHeight,
  shaperReady,
  hasGlyphs,
  videoProgress,
  exportingFormat,
  isSharing,
  shareNotice,
  readyVideoShare,
  animSpeed,
  onResetAtelier,
  onOpenDesignFile,
  onShareImage,
  onShareVideo,
  onShareDesignLink,
  onExport,
  onExportVideo,
  onShareReadyVideo,
  onDownloadReadyVideo,
  onDismissReadyVideo,
}: StageToolbarProps) {
  const actionsDisabled =
    !shaperReady || !hasGlyphs || videoProgress !== null || exportingFormat !== null || isSharing

  return (
    <>
      <div
        ref={toolbarRef}
        className="relative z-20 rounded-2xl bg-[#1e1a15] border border-[#302820] px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2"
      >
        {/* Sol: Boyut Seçici Dropdown */}
        <div className="relative min-w-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={openToolbarMenu === 'preset'}
            onClick={() => onToggleToolbarMenu('preset')}
            data-tooltip={activeCanvasPreset.subtitle}
            className={`h-9 px-2.5 sm:px-3 rounded-xl border text-xs sm:text-sm inline-flex items-center gap-2 max-w-full cursor-pointer transition-colors ${
              openToolbarMenu === 'preset'
                ? 'bg-[#2a231b] border-[#c69c53] text-[#f7e5bd]'
                : 'bg-[#161310] border-[#2d261f] hover:border-[#493e33] text-[#ede2cf]'
            }`}
          >
            <span
              className={`inline-block rounded-xs border border-[#c69c53] shrink-0 ${getPresetShapeClass(activeCanvasPreset.id)}`}
            />
            <span className="font-medium truncate">{activeCanvasPreset.name}</span>
            <span className="hidden sm:inline text-[11px] px-1.5 py-0.5 rounded-md bg-[#262019] text-[#d6be8e] font-medium shrink-0">
              {activeCanvasPreset.shortRatio}
            </span>
            <span className="hidden sm:inline text-[11px] tabular-nums text-[#a89a85] shrink-0">
              {shapedWidth}×{shapedHeight}px
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#a89a85] shrink-0 transition-transform duration-150 ${
                openToolbarMenu === 'preset' ? 'rotate-180 text-[#c69c53]' : ''
              }`}
            />
          </button>

          {openToolbarMenu === 'preset' && (
            <div
              role="menu"
              aria-label="Levha boyutu seçimi"
              className="absolute left-0 top-full mt-2 w-[min(calc(100vw-2.5rem),350px)] max-h-[min(70vh,460px)] overflow-y-auto rounded-2xl bg-[#1b1713] border border-[#3a3026] shadow-2xl p-1.5 space-y-1"
            >
              {CANVAS_PRESETS.map((preset) => {
                const active = canvasPreset === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onSelectCanvasPreset(preset.id)
                      onCloseToolbarMenu()
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-start gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#c69c53]/18 text-[#f7e5bd]'
                        : 'hover:bg-[#262019] text-[#e8dac2]'
                    }`}
                  >
                    <span className="mt-1 w-4 flex items-center justify-center shrink-0">
                      <span
                        className={`inline-block rounded-xs border ${
                          active ? 'border-[#e6c37a]' : 'border-[#a89a85]'
                        } ${getPresetShapeClass(preset.id)}`}
                      />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{preset.name}</span>
                        <span className="text-[11px] tabular-nums text-[#c69c53] shrink-0">
                          {preset.fixedWidth && preset.fixedHeight
                            ? `${preset.fixedWidth}×${preset.fixedHeight}`
                            : preset.shortRatio}
                        </span>
                      </span>
                      <span className="block text-[11px] text-[#9b8d79] leading-snug mt-0.5">
                        {preset.subtitle}
                      </span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#c69c53] mt-0.5 shrink-0" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Sağ: Dosyadan Aç, Ayarları Sıfırla, Paylaş & Birleşik İndir Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenDesignFile}
            data-tooltip="rikapp.tr ile indirilen PNG, SVG, PDF veya MP4 levhasından tasarımı geri yükle"
            aria-label="Levha Dosyasından Tasarımı Aç"
            className="h-9 w-9 rounded-xl bg-[#161310] hover:bg-[#2a231b] border border-[#2d261f] hover:border-[#c69c53]/50 text-[#a89a85] hover:text-[#f3dfb4] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <FolderOpen className="w-4 h-4 text-[#c69c53]" />
          </button>

          <button
            type="button"
            onClick={onResetAtelier}
            data-tooltip="Boyut, istif, kağıt, mürekkep ve cetvel ayarlarını varsayılana döndür"
            aria-label="Ayarları Sıfırla"
            className="h-9 w-9 rounded-xl bg-[#161310] hover:bg-[#2a231b] border border-[#2d261f] hover:border-[#c69c53]/50 text-[#a89a85] hover:text-[#f3dfb4] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-[#c69c53]" />
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={openToolbarMenu === 'share'}
              onClick={() => onToggleToolbarMenu('share')}
              disabled={actionsDisabled}
              data-tooltip="Görsel, video veya düzenlenebilir tasarım bağlantısı paylaş"
              aria-label="Paylaş"
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-[#161310] hover:bg-[#2a231b] border border-[#2d261f] hover:border-[#c69c53]/50 disabled:opacity-50 text-[#ede2cf] hover:text-[#f7e5bd] font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {shareNotice ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="hidden sm:inline text-emerald-300">Tamam</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#c69c53] shrink-0" />
                  <span className="hidden sm:inline">
                    {isSharing ? 'Hazırlanıyor...' : 'Paylaş'}
                  </span>
                  <ChevronDown
                    className={`hidden sm:inline w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      openToolbarMenu === 'share' ? 'rotate-180' : ''
                    }`}
                  />
                </>
              )}
            </button>

            {openToolbarMenu === 'share' && (
              <div
                role="menu"
                aria-label="Paylaşım seçenekleri"
                className="absolute right-0 top-full mt-2 w-[min(calc(100vw-2.5rem),290px)] rounded-2xl bg-[#1b1713] border border-[#3a3026] shadow-2xl p-1.5 space-y-1 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={onShareImage}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#262019] text-[#ede2cf] flex items-start gap-2.5 cursor-pointer transition-colors"
                >
                  <FileImage className="w-4 h-4 text-[#c69c53] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Görseli Paylaş (PNG)</span>
                    <span className="block text-[11px] text-[#9b8d79] leading-snug mt-0.5">
                      Cihaz paylaşım menüsü veya panoya kopyala
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={onShareVideo}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#262019] text-[#ede2cf] flex items-start gap-2.5 cursor-pointer transition-colors"
                >
                  <Film className="w-4 h-4 text-[#c69c53] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Video Paylaş (MP4)</span>
                    <span className="block text-[11px] text-[#9b8d79] leading-snug mt-0.5">
                      Mobil ve Safari’de doğrudan paylaş, masaüstünde indir
                    </span>
                  </span>
                </button>

                <div className="my-1 border-t border-[#2e2720]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={onShareDesignLink}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#c69c53]/12 text-[#f3dfb4] flex items-start gap-2.5 cursor-pointer transition-colors"
                >
                  <Link2 className="w-4 h-4 text-[#dab368] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Tasarım Bağlantısını Kopyala</span>
                    <span className="block text-[11px] text-[#a89a85] leading-snug mt-0.5">
                      Metin, kâğıt, çerçeve ve mürekkep ayarlarını linkle gönder
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onCloseToolbarMenu()
                    onOpenDesignFile()
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#262019] text-[#ede2cf] flex items-start gap-2.5 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-4 h-4 text-[#c69c53] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Dosyadan Tasarımı Aç</span>
                    <span className="block text-[11px] text-[#9b8d79] leading-snug mt-0.5">
                      İndirilen PNG, SVG, PDF veya MP4’ten ayarları geri yükle
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={openToolbarMenu === 'export'}
              disabled={actionsDisabled}
              onClick={() => onToggleToolbarMenu('export')}
              data-tooltip="Levhayı PNG, SVG, PDF veya MP4 Video olarak indir"
              className="h-9 px-3 sm:px-3.5 rounded-xl bg-[#c69c53] hover:bg-[#d4ab63] disabled:opacity-50 text-[#181310] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-sm"
            >
              {videoProgress !== null ? (
                <>
                  <Film className="w-4 h-4 shrink-0 animate-pulse" />
                  <span className="tabular-nums">
                    Hazırlanıyor %{Math.round(videoProgress * 100)}
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{exportingFormat ? 'İndiriliyor...' : 'İndir'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      openToolbarMenu === 'export' ? 'rotate-180' : ''
                    }`}
                  />
                </>
              )}
            </button>

            {openToolbarMenu === 'export' && (
              <div
                role="menu"
                aria-label="İndirme seçenekleri"
                className="absolute right-0 top-full mt-2 w-[min(calc(100vw-2.5rem),290px)] rounded-2xl bg-[#1b1713] border border-[#3a3026] shadow-2xl p-1.5 space-y-1"
              >
                {(
                  [
                    {
                      id: 'png',
                      label: `PNG (${activeCanvasPreset.pngScale}x HD)`,
                      desc: `${shapedWidth * activeCanvasPreset.pngScale}×${shapedHeight * activeCanvasPreset.pngScale}px yüksek çözünürlük`,
                      icon: FileImage,
                    },
                    {
                      id: 'svg',
                      label: 'Vektör SVG',
                      desc: 'Illustrator ve Figma için gerçek vektör',
                      icon: FileType2,
                    },
                    {
                      id: 'pdf',
                      label: 'PDF Belgesi',
                      desc: 'Baskıya hazır sayfa çıktısı',
                      icon: FileText,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onCloseToolbarMenu()
                        onExport(item.id)
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#262019] text-[#ede2cf] flex items-start gap-2.5 cursor-pointer transition-colors"
                    >
                      <Icon className="w-4 h-4 text-[#c69c53] mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold">{item.label}</span>
                        <span className="block text-[11px] text-[#9b8d79] leading-snug mt-0.5">
                          {item.desc}
                        </span>
                      </span>
                    </button>
                  )
                })}

                <div className="my-1 border-t border-[#2e2720]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onCloseToolbarMenu()
                    onExportVideo()
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#c69c53]/12 text-[#f3dfb4] flex items-start gap-2.5 cursor-pointer transition-colors"
                >
                  <Film className="w-4 h-4 text-[#dab368] mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Video (MP4)</span>
                    <span className="block text-[11px] text-[#a89a85] leading-snug mt-0.5">
                      {shapedWidth}×{shapedHeight}px yazılış animasyonu ({animSpeed}x)
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {shareNotice && (
        <div className="rounded-xl bg-emerald-950/40 border border-emerald-700/50 px-3 py-1.5 text-xs text-emerald-200 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{shareNotice}</span>
        </div>
      )}

      {readyVideoShare && (
        <div className="rounded-xl bg-[#241e16] border border-[#c69c53]/50 px-3 py-2 text-xs text-[#f3e6cf] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-[#dab368] shrink-0" />
            <span>
              MP4 video hazır! Tarayıcı güvenlik kuralı nedeniyle paylaşım penceresini açmak için dokunun.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onShareReadyVideo(readyVideoShare)}
              className="px-2.5 py-1 rounded-lg bg-[#c69c53] hover:bg-[#d4ab63] text-[#181310] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Şimdi Paylaş</span>
            </button>
            <button
              type="button"
              onClick={() => onDownloadReadyVideo(readyVideoShare)}
              className="px-2.5 py-1 rounded-lg bg-[#161310] hover:bg-[#2c251d] border border-[#3d3328] text-[#e7d9c3] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#c69c53]" />
              <span>İndir</span>
            </button>
            <button
              type="button"
              onClick={onDismissReadyVideo}
              aria-label="Kapat"
              className="p-1 rounded-lg text-[#9b8d79] hover:text-[#f3ece1] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
