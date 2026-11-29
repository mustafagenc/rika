import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eraser,
  Feather,
  FileImage,
  FileText,
  FileType2,
  Frame,
  Keyboard,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sliders,
  Palette,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Eye,
} from 'lucide-react'
import {
  convertToRikaScript,
  detectScript,
  type InputLanguageMode,
} from './lib/ottomanEngine'
import {
  CANVAS_PRESETS,
  initRikaShaper,
  RIKA_FONTS,
  shapeRikaText,
  type CanvasPresetId,
  type RikaFontId,
  type TextAlignOption,
} from './lib/rikaShaper'
import {
  FRAME_COLOR_PRESETS,
  FRAME_STYLES,
  INK_PRESETS,
  PAPER_STYLES,
  preloadAllPaperTextures,
  renderFrameSwatchToCanvas,
  renderPaperToCanvas,
  subscribePaperTextures,
  type FrameStyleId,
  type PaperStyle,
  type PaperStyleId,
} from './lib/paperTextures'
import { type SamplePreset } from './lib/presets'
import { exportAsPdf, exportAsPng, exportAsSvg } from './lib/exporter'
import { CalligraphyStage } from './components/CalligraphyStage'
import { VirtualKeyboard } from './components/VirtualKeyboard'
import { PresetsModal } from './components/PresetsModal'
import { RikaLogo } from './components/RikaLogo'
import { trackEvent } from './lib/analytics'

function PaperSwatch({ paper }: { paper: PaperStyle }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    if (paper.isTransparent || !ref.current) return
    const paint = () => {
      const ctx = ref.current?.getContext('2d')
      if (!ctx) return
      renderPaperToCanvas(ctx, 72, 52, paper.id, false, undefined, 1)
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

export function App() {
  // Giriş & İmlâ Durumu
  const [isInputOpen, setIsInputOpen] = useState<boolean>(true)
  const [sourceText, setSourceText] = useState<string>(
    'Gönülden gönüle yol vardır,\nsana selam olsun dost.'
  )
  const [isPresetsOpen, setIsPresetsOpen] = useState<boolean>(false)
  const [langMode, setLangMode] = useState<InputLanguageMode>('auto')
  const [removeHarakat, setRemoveHarakat] = useState<boolean>(false)
  const [useEasternDigits, setUseEasternDigits] = useState<boolean>(true)

  // Kullanıcının sanal klavye veya elle müdahale ettiği Osmanlıca/Arapça metin
  const [manualOverrideText, setManualOverrideText] = useState<string | null>(null)
  const [isRikaEditorOpen, setIsRikaEditorOpen] = useState<boolean>(false)
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true)
  const [copied, setCopied] = useState<boolean>(false)

  // Hat & İstif Ayarları
  const [canvasPreset, setCanvasPreset] = useState<CanvasPresetId>('auto')
  const [isIstifOpen, setIsIstifOpen] = useState<boolean>(false)
  const [shaperReady, setShaperReady] = useState<boolean>(false)
  const [shaperError, setShaperError] = useState<string | null>(null)
  const [penNibMm, setPenNibMm] = useState<number>(2.5)
  const fontSize = Math.round(penNibMm * 32)
  const [lineHeight, setLineHeight] = useState<number>(1.72)
  const [wordSpacing, setWordSpacing] = useState<number>(0.15)
  const [fontId, setFontId] = useState<RikaFontId>('aref-regular')
  const [textAlign, setTextAlign] = useState<TextAlignOption>('center')
  const [autoWrap, setAutoWrap] = useState<boolean>(true)

  // Kağıt, Mürekkep & Tezhip Cetveli Ayarları
  const [isPaperOpen, setIsPaperOpen] = useState<boolean>(true)
  const [isInkOpen, setIsInkOpen] = useState<boolean>(true)
  const [isFrameOpen, setIsFrameOpen] = useState<boolean>(true)
  const [paperStyle, setPaperStyle] = useState<PaperStyleId>('aharli')
  const [textureIntensity, setTextureIntensity] = useState<number>(1)
  const [showFrame, setShowFrame] = useState<boolean>(true)
  const [frameStyle, setFrameStyle] = useState<FrameStyleId>('klasik')
  const [frameColor, setFrameColor] = useState<string>('#9a7432')
  const [inkColor, setInkColor] = useState<string>('#181310')

  // Kalem Yazılış Animasyonu Durumu
  const [isAnimating, setIsAnimating] = useState<boolean>(false)
  const [animProgress, setAnimProgress] = useState<number>(1)
  const [animSpeed, setAnimSpeed] = useState<number>(1)
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(false)
  const [exportingFormat, setExportingFormat] = useState<string | null>(null)
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null)

  const otaTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)

  // HarfBuzz WASM, Osmanlıca Rik'a fontlarını ve gerçek ebru dokularını yükle
  useEffect(() => {
    preloadAllPaperTextures()
    initRikaShaper()
      .then(() => setShaperReady(true))
      .catch((err) => {
        console.error(err)
        setShaperError(err instanceof Error ? err.message : 'Font motoru başlatılamadı')
      })
  }, [])

  // PWA Kurulum İstemini (beforeinstallprompt) yakala
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPromptEvent(e)
    }
    const onInstalled = () => setInstallPromptEvent(null)
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return
    installPromptEvent.prompt()
    await installPromptEvent.userChoice
    setInstallPromptEvent(null)
  }

  // Otomatik dönüştürülen Osmanlıca/Arapça metin
  const autoConvertedText = useMemo(() => {
    return convertToRikaScript(sourceText, {
      mode: langMode,
      removeHarakat,
      useEasternDigits,
    })
  }, [sourceText, langMode, removeHarakat, useEasternDigits])

  // Ekranda gösterilen ve Rik'a ile çizilen nihai metin
  const finalRikaText = manualOverrideText !== null ? manualOverrideText : autoConvertedText
  const detectedScript = useMemo(() => detectScript(sourceText), [sourceText])

  const activeCanvasPreset = useMemo(
    () => CANVAS_PRESETS.find((c) => c.id === canvasPreset) ?? CANVAS_PRESETS[0],
    [canvasPreset]
  )

  // HarfBuzz Vektör Rik'a Şekillendirme
  const shapedDoc = useMemo(() => {
    if (!shaperReady) {
      return {
        width: activeCanvasPreset.fixedWidth ?? activeCanvasPreset.minWidth,
        height: activeCanvasPreset.fixedHeight ?? activeCanvasPreset.minHeight,
        glyphs: [],
        totalWeight: 0,
        lineCount: 0,
      }
    }
    return shapeRikaText({
      text: finalRikaText,
      fontSize: Math.round(fontSize * activeCanvasPreset.fontMultiplier),
      lineHeight,
      wordSpacing,
      fontId,
      align: textAlign,
      autoWrap,
      maxLineWidth: activeCanvasPreset.maxLineWidth,
      paddingX: activeCanvasPreset.paddingX,
      paddingY: activeCanvasPreset.paddingY,
      minWidth: activeCanvasPreset.minWidth,
      minHeight: activeCanvasPreset.minHeight,
      fixedWidth: activeCanvasPreset.fixedWidth,
      fixedHeight: activeCanvasPreset.fixedHeight,
    })
  }, [
    shaperReady,
    finalRikaText,
    fontSize,
    lineHeight,
    wordSpacing,
    fontId,
    textAlign,
    autoWrap,
    activeCanvasPreset,
  ])

  const activeFontMeta = useMemo(
    () => RIKA_FONTS.find((f) => f.id === fontId) ?? RIKA_FONTS[0],
    [fontId]
  )

  const activePaperMeta = useMemo(
    () => PAPER_STYLES.find((p) => p.id === paperStyle) ?? PAPER_STYLES[0],
    [paperStyle]
  )

  const activeFrameMeta = useMemo(
    () => FRAME_STYLES.find((f) => f.id === frameStyle) ?? FRAME_STYLES[0],
    [frameStyle]
  )

  const activeInkMeta = useMemo(
    () => INK_PRESETS.find((i) => i.color.toLowerCase() === inkColor.toLowerCase()) ?? null,
    [inkColor]
  )

  // Kalem yazılış animasyonu döngüsü
  useEffect(() => {
    if (!isAnimating) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      lastFrameTimeRef.current = null
      return
    }

    const totalDurationSec = Math.max(1.6, shapedDoc.totalWeight * 0.16) / animSpeed

    const step = (timestamp: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp
      }
      const dtSec = (timestamp - lastFrameTimeRef.current) / 1000
      lastFrameTimeRef.current = timestamp

      setAnimProgress((prev) => {
        const next = prev + dtSec / totalDurationSec
        if (next >= 1) {
          setIsAnimating(false)
          return 1
        }
        return next
      })

      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isAnimating, shapedDoc.totalWeight, animSpeed])

  const handleStartAnimation = useCallback(() => {
    if (shapedDoc.glyphs.length === 0) return
    if (animProgress >= 0.99) {
      setAnimProgress(0)
    }
    lastFrameTimeRef.current = null
    setIsAnimating(true)
    trackEvent('play_animation', { speed: animSpeed })
  }, [animProgress, animSpeed, shapedDoc.glyphs.length])

  const handleReplayAnimation = useCallback(() => {
    if (shapedDoc.glyphs.length === 0) return
    setAnimProgress(0)
    lastFrameTimeRef.current = null
    setIsAnimating(true)
  }, [shapedDoc.glyphs.length])

  // Sanal klavyeden imleç konumuna karakter ekleme
  const handleKeyboardInsert = useCallback(
    (chars: string) => {
      const el = otaTextareaRef.current
      const current = finalRikaText
      if (!el) {
        setManualOverrideText(current + chars)
        return
      }
      const start = el.selectionStart ?? current.length
      const end = el.selectionEnd ?? current.length
      const updated = current.slice(0, start) + chars + current.slice(end)
      setManualOverrideText(updated)

      requestAnimationFrame(() => {
        el.focus()
        const pos = start + chars.length
        el.setSelectionRange(pos, pos)
      })
    },
    [finalRikaText]
  )

  const handleKeyboardBackspace = useCallback(() => {
    const el = otaTextareaRef.current
    const current = finalRikaText
    if (!current) return
    if (!el) {
      setManualOverrideText(current.slice(0, -1))
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    if (start !== end) {
      const updated = current.slice(0, start) + current.slice(end)
      setManualOverrideText(updated)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(start, start)
      })
    } else if (start > 0) {
      const updated = current.slice(0, start - 1) + current.slice(end)
      setManualOverrideText(updated)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(start - 1, start - 1)
      })
    }
  }, [finalRikaText])

  const handleSelectPaper = (styleId: PaperStyleId) => {
    setPaperStyle(styleId)
    const found = PAPER_STYLES.find((p) => p.id === styleId)
    if (found) {
      setTextureIntensity(found.defaultIntensity ?? 1)
      const darkInks = ['#181310', '#1b1612', '#1c140d', '#1a1715', '#1c1917', '#171310', '#17120e', '#161310', '#211310', '#18120e']
      const goldInks = ['#e5c16c', '#e7c675', '#d4af53']
      if (found.isDark && darkInks.includes(inkColor.toLowerCase())) {
        setInkColor(found.recommendedInk)
      } else if (!found.isDark && goldInks.includes(inkColor.toLowerCase())) {
        setInkColor(found.recommendedInk)
      }
      if (found.isDark && frameColor.toLowerCase() === '#9a7432') {
        setFrameColor('#dab65c')
      } else if (!found.isDark && frameColor.toLowerCase() === '#dab65c') {
        setFrameColor('#9a7432')
      }
    }
  }

  const handleSelectPreset = (preset: SamplePreset) => {
    setSourceText(preset.input)
    setLangMode('auto')
    setManualOverrideText(null)
    setIsAnimating(false)
    setAnimProgress(1)
    trackEvent('select_preset', { preset_id: preset.id, category: preset.category })
  }

  const handleCopyOttoman = async () => {
    if (!finalRikaText) return
    await navigator.clipboard.writeText(finalRikaText)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleExport = async (fmt: 'png' | 'svg' | 'pdf') => {
    if (shapedDoc.glyphs.length === 0) return
    // Animasyon yarıdaysa tam levhayı dışa aktar
    setExportingFormat(fmt)
    try {
      const config = {
        doc: shapedDoc,
        paperStyle,
        textureIntensity,
        showFrame,
        frameStyle,
        frameColor,
        inkColor,
        filenameBase:
          canvasPreset === 'auto'
            ? 'rika-hat-levhasi'
            : `rika-hat-levhasi-${activeCanvasPreset.fileSlug}`,
      }
      if (fmt === 'png') await exportAsPng(config, activeCanvasPreset.pngScale)
      else if (fmt === 'svg') await exportAsSvg(config)
      else await exportAsPdf(config)
      trackEvent('export_levha', { format: fmt, paper: paperStyle, preset: canvasPreset })
    } finally {
      setTimeout(() => setExportingFormat(null), 350)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#161310] text-[#f3ece1]">
      {/* Üst Başlık Çubuğu */}
      <header className="border-b border-[#2e2720] bg-[#1b1713]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1520px] mx-auto px-3 sm:px-6 min-h-14 sm:h-16 py-2 sm:py-0 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <RikaLogo className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_4px_12px_rgba(198,156,83,0.2)]" />
            <div className="min-w-0">
              <h1 className="font-display-serif text-lg sm:text-2xl font-semibold tracking-wide text-[#f7eedc] whitespace-nowrap truncate">
                Rik&apos;a Hat Atölyesi
              </h1>
              <p className="text-xs text-[#9f917d] hidden sm:block truncate">
                Türkçe (Osmanlıca İmlâ) &amp; Arapça Metinler İçin Vektörel Rik&apos;a Hattı
              </p>
            </div>
          </div>

          {/* İndirme Butonları */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleExport('png')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              title={`${shapedDoc.width * activeCanvasPreset.pngScale}×${shapedDoc.height * activeCanvasPreset.pngScale}px Yüksek Çözünürlüklü PNG İndir`}
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#c69c53] hover:bg-[#d4ab63] disabled:opacity-40 text-[#181310] font-semibold text-xs sm:text-sm inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-sm"
            >
              <FileImage className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>
                PNG<span className="hidden md:inline"> ({activeCanvasPreset.pngScale}x HD)</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('svg')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              title="Gerçek Vektör SVG İndir"
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] disabled:opacity-40 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileType2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c69c53] shrink-0" />
              <span>
                <span className="hidden md:inline">Vektör </span>SVG
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              title="Baskıya Uygun PDF İndir"
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] disabled:opacity-40 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c69c53] shrink-0" />
              <span>PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Ana Çalışma Alanı */}
      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SOL PANEL: Sabit (Sticky) Canlı Rik'a Levhası & Kamış Kalem Animasyonu */}
        <section className="lg:col-span-7 lg:sticky lg:top-22 space-y-2.5">
          {/* Levha Boyutu & Sosyal Medya Format Seçici */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
              {CANVAS_PRESETS.map((preset) => {
                const active = canvasPreset === preset.id
                const shapeClass =
                  preset.id === 'square-1x1'
                    ? 'w-3 h-3'
                    : preset.id === 'post-4x5'
                      ? 'w-2.5 h-3.5'
                      : preset.id === 'reels-9x16'
                        ? 'w-2 h-3.5'
                        : preset.id === 'wide-16x9'
                          ? 'w-4 h-2.5'
                          : 'w-3.5 h-2.5 border-dashed'
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCanvasPreset(preset.id)}
                    title={preset.subtitle}
                    className={`h-8 px-2.5 rounded-xl border text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      active
                        ? 'bg-[#c69c53]/20 border-[#c69c53] text-[#f7e5bd] font-semibold shadow-xs'
                        : 'bg-[#161310] border-[#2d261f] text-[#a89a85] hover:text-[#e8dac2] hover:border-[#493e33]'
                    }`}
                  >
                    <span
                      className={`inline-block rounded-[2px] border border-current shrink-0 ${shapeClass}`}
                    />
                    <span>{preset.name}</span>
                    {preset.id !== 'auto' && (
                      <span
                        className={`text-[10px] tabular-nums ${
                          active ? 'text-[#e3c27d]' : 'text-[#7f7260]'
                        }`}
                      >
                        {preset.shortRatio}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <span className="text-[11px] tabular-nums text-[#9c8d78] px-1.5 hidden xl:inline">
              {shapedDoc.width}×{shapedDoc.height}px
            </span>
          </div>

          {shaperError ? (
            <div className="rounded-2xl bg-red-950/40 border border-red-800/60 p-6 text-red-200 text-sm">
              Hat şekillendirme motoru yüklenirken hata oluştu: {shaperError}
            </div>
          ) : !shaperReady ? (
            <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] h-[420px] flex flex-col items-center justify-center gap-3 text-[#b5a58d]">
              <div className="w-8 h-8 rounded-full border-2 border-[#c69c53] border-t-transparent animate-spin" />
              <span className="text-sm">HarfBuzz OpenType Rik&apos;a Motoru Hazırlanıyor...</span>
            </div>
          ) : (
            <CalligraphyStage
              doc={shapedDoc}
              paperStyle={paperStyle}
              textureIntensity={textureIntensity}
              showFrame={showFrame}
              frameStyle={frameStyle}
              frameColor={frameColor}
              inkColor={inkColor}
              isAnimating={isAnimating}
              animProgress={animProgress}
              showGhostGuide={showGhostGuide}
            />
          )}

          {/* Kamış Kalem Yazılış Animasyonu Kontrol Çubuğu */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (isAnimating ? setIsAnimating(false) : handleStartAnimation())}
                disabled={!shaperReady || shapedDoc.glyphs.length === 0}
                className="h-9 px-4 rounded-xl bg-[#c69c53] hover:bg-[#d5ad64] disabled:opacity-40 text-[#181310] font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {isAnimating ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Duraklat</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Kalemle Yazdır</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplayAnimation}
                disabled={!shaperReady || shapedDoc.glyphs.length === 0}
                title="Baştan kamış kalemle çiz"
                className="h-9 px-3 rounded-xl bg-[#27221c] hover:bg-[#322b24] border border-[#3d342a] disabled:opacity-40 text-xs text-[#dfd2be] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#c69c53]" />
                <span>Baştan</span>
              </button>
            </div>

            {/* Zaman Çubuğu (Scrubber) */}
            <div className="flex-1 min-w-[160px] flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={1}
                step={0.002}
                value={animProgress}
                onChange={(e) => {
                  setIsAnimating(false)
                  setAnimProgress(parseFloat(e.target.value))
                }}
                className="w-full accent-[#c69c53] cursor-pointer"
              />
              <span className="text-xs tabular-nums text-[#a89a85] w-10 text-right">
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
                    onClick={() => setAnimSpeed(spd as number)}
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
                onClick={() => setShowGhostGuide((v) => !v)}
                title="Yazılırken altta soluk meşk kılavuz çizgisini göster"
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

          {/* Alt Bilgi & İndirme Özeti */}
          <div className="rounded-xl bg-[#1a1612] border border-[#2a231c] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#958672]">
            <div className="flex items-center gap-2">
              <Download className="w-3.5 h-3.5 text-[#c69c53]" />
              <span>
                Vektörel OpenType şekillendirme aktif ({shapedDoc.glyphs.length} kalem hareketi •{' '}
                {shapedDoc.width}×{shapedDoc.height}px taban boyutu)
              </span>
            </div>
            <span>
              Osmanlıca özel harfler:{' '}
              <span className="font-keyboard-arabic text-sm text-[#cbbba2]" dir="rtl">
                پ • چ • ژ • گ • ڭ • ی
              </span>
            </span>
          </div>
        </section>

        {/* SAĞ PANEL: Metin Girişi, Harf Müdahalesi, İstif & Kağıt/Mürekkep Ayarları */}
        <section className="lg:col-span-5 space-y-4">
          {/* Kaynak Metin (Türkçe veya Arapça) (Accordion - Varsayılan Açık) */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
            <button
              type="button"
              aria-expanded={isInputOpen}
              onClick={() => setIsInputOpen((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-[#c69c53] shrink-0" />
                <span className="text-sm font-semibold text-[#e8dac2] truncate">
                  Metin Girişi (Türkçe veya Arapça)
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[#9c8d78] hidden sm:inline">
                  {isInputOpen
                    ? 'Gizle'
                    : langMode === 'auto'
                      ? 'Otomatik'
                      : langMode === 'tr-to-ota'
                        ? 'Türkçe → Osmanlıca'
                        : 'Doğrudan Arapça'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isInputOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
                  }`}
                />
              </div>
            </button>

            {isInputOpen && (
              <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-3">
                {/* Dil Modu Seçici & Hazır Örnekler */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs">
                    {(
                      [
                        ['auto', 'Otomatik'],
                        ['tr-to-ota', 'Türkçe → Osmanlıca'],
                        ['direct-arabic', 'Doğrudan Arapça'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setLangMode(val)
                          setManualOverrideText(null)
                        }}
                        className={`px-2 py-1 rounded-md text-center truncate transition-colors cursor-pointer ${
                          langMode === val
                            ? 'bg-[#c69c53] text-[#181310] font-semibold'
                            : 'text-[#a89a85] hover:text-[#e8dac2]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsPresetsOpen(true)}
                    title="Hazır Meşk & Levha Örnekleri Kütüphanesini Aç"
                    className="h-8 px-3 rounded-lg bg-[#c69c53]/15 hover:bg-[#c69c53]/25 border border-[#c69c53]/45 hover:border-[#c69c53] text-xs font-medium text-[#f3dfb4] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ml-auto"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#dab368]" />
                    <span>Hazır Örnekler</span>
                  </button>
                </div>

                <textarea
                  id="source-input"
                  rows={3}
                  value={sourceText}
                  dir={detectedScript === 'arabic' ? 'rtl' : 'ltr'}
                  onChange={(e) => {
                    setSourceText(e.target.value)
                    setManualOverrideText(null)
                    if (isAnimating) {
                      setIsAnimating(false)
                      setAnimProgress(1)
                    }
                  }}
                  placeholder="Türkçe bir cümle (ör. 'Bu da geçer ya Hu') veya Arapça/Osmanlıca bir metin yazın..."
                  className="w-full rounded-xl bg-[#15120f] border border-[#332b22] focus:border-[#c69c53] focus:outline-none p-3.5 text-base text-[#f5ede0] placeholder:text-[#6f6353] resize-y"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a4957f]">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={removeHarakat}
                        onChange={(e) => {
                          setRemoveHarakat(e.target.checked)
                          setManualOverrideText(null)
                        }}
                        className="accent-[#c69c53] rounded"
                      />
                      <span>Harekeleri Gizle (Klasik Rik&apos;a)</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useEasternDigits}
                        onChange={(e) => {
                          setUseEasternDigits(e.target.checked)
                          setManualOverrideText(null)
                        }}
                        className="accent-[#c69c53] rounded"
                      />
                      <span>Doğu Rakamları (١٢٣)</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSourceText('')
                      setManualOverrideText(null)
                    }}
                    className="inline-flex items-center gap-1 text-[#9e8e78] hover:text-[#e5c99b] cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Temizle</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Osmanlıca / Arapça Harf Düzenleme Kutusu (Accordion) */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
            <button
              type="button"
              aria-expanded={isRikaEditorOpen}
              onClick={() => setIsRikaEditorOpen((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Feather className="w-4 h-4 text-[#c69c53] shrink-0" />
                <span className="text-sm font-semibold text-[#e8dac2] truncate">
                  Rik&apos;a Metni &amp; Harf Müdahalesi
                </span>
                {manualOverrideText !== null && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 shrink-0">
                    Elle düzenlendi
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-[#9c8d78] hidden sm:inline">
                  {isRikaEditorOpen ? 'Gizle' : 'İmlâ & Klavye'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isRikaEditorOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#a89a85]'
                  }`}
                />
              </div>
            </button>

            {isRikaEditorOpen && (
              <div className="px-4 pb-4 pt-3 border-t border-[#2c251d] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#9c8d78]">
                    Harflere ve imlâya doğrudan müdahale edin:
                  </span>

                  <div className="flex items-center gap-1.5 ml-auto">
                    {manualOverrideText !== null && (
                      <button
                        type="button"
                        onClick={() => setManualOverrideText(null)}
                        title="Otomatik imlâ dönüşümüne geri dön"
                        className="h-7 px-2.5 rounded-lg bg-[#28221c] border border-[#3d342a] text-xs text-[#d6c5ab] hover:border-[#c69c53] cursor-pointer"
                      >
                        Otomatiğe Sıfırla
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyOttoman}
                      className="h-7 px-2.5 rounded-lg bg-[#28221c] border border-[#3d342a] text-xs text-[#d6c5ab] hover:border-[#c69c53] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#c69c53]" />
                          <span>Metni Kopyala</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowKeyboard((v) => !v)}
                      className={`h-7 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        showKeyboard
                          ? 'bg-[#c69c53]/20 border-[#c69c53] text-[#f5dfb2]'
                          : 'bg-[#28221c] border-[#3d342a] text-[#d6c5ab]'
                      }`}
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      <span>Klavye</span>
                    </button>
                  </div>
                </div>

                <textarea
                  ref={otaTextareaRef}
                  rows={2}
                  dir="rtl"
                  value={finalRikaText}
                  onChange={(e) => {
                    setManualOverrideText(e.target.value)
                    if (isAnimating) {
                      setIsAnimating(false)
                      setAnimProgress(1)
                    }
                  }}
                  placeholder="Osmanlıca / Arapça harflere buradan doğrudan müdahale edebilirsiniz..."
                  style={{
                    fontFamily: activeFontMeta.cssFamily,
                    fontWeight: activeFontMeta.cssWeight,
                  }}
                  className="w-full rounded-xl bg-[#15120f] border border-[#332b22] focus:border-[#c69c53] focus:outline-none px-4 py-3 text-2xl leading-relaxed text-[#f7efe2] font-rika resize-y"
                />

                {showKeyboard && (
                  <VirtualKeyboard
                    onInsert={handleKeyboardInsert}
                    onBackspace={handleKeyboardBackspace}
                  />
                )}
              </div>
            )}
          </div>

          {/* Kalem Kalınlığı, Boyut ve İstif Kartı (Accordion) */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
            <button
              type="button"
              aria-expanded={isIstifOpen}
              onClick={() => setIsIstifOpen((v) => !v)}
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
                        onClick={() => setFontId(f.id)}
                        title={f.subtitle}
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
                          onClick={() => setPenNibMm(mm)}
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
                    onChange={(e) => setPenNibMm(Number(e.target.value))}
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
                    onChange={(e) => setLineHeight(Number(e.target.value))}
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
                    onChange={(e) => setWordSpacing(Number(e.target.value))}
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
                        onClick={() => setTextAlign(val)}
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
                      onChange={(e) => setAutoWrap(e.target.checked)}
                      className="accent-[#c69c53]"
                    />
                    <span>Uzun metinlerde otomatik satır kaydır</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Kağıt Dokusu Kartı (Accordion - Varsayılan Açık) */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
            <button
              type="button"
              aria-expanded={isPaperOpen}
              onClick={() => setIsPaperOpen((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Layers className="w-4 h-4 text-[#c69c53] shrink-0" />
                <span className="text-sm font-semibold text-[#e8dac2] truncate">
                  Kağıt Dokusu
                </span>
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[225px] overflow-y-auto pr-0.5">
                  {PAPER_STYLES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPaper(p.id)}
                      title={p.subtitle}
                      className={`px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        paperStyle === p.id
                          ? 'bg-[#c69c53]/15 border-[#c69c53] text-[#f7e5bd]'
                          : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                      }`}
                    >
                      <PaperSwatch paper={p} />
                      <span className="text-xs font-medium truncate">{p.name}</span>
                    </button>
                  ))}
                </div>

                {activePaperMeta.textureUrl && (
                  <div className="space-y-1 px-2.5 py-2 rounded-xl bg-[#161310] border border-[#2c251d]">
                    <div className="flex items-center justify-between text-[11px] text-[#b5a58d]">
                      <span>Ebru Doku Yoğunluğu (Okunabilirlik Ayarı)</span>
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
                      onChange={(e) => setTextureIntensity(Number(e.target.value))}
                      className="w-full accent-[#c69c53] cursor-pointer"
                    />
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
              onClick={() => setIsInkOpen((v) => !v)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#252019]/70 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 text-[#c69c53] shrink-0" />
                <span className="text-sm font-semibold text-[#e8dac2] truncate">
                  Mürekkep Rengi
                </span>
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
                      onClick={() => setInkColor(ink.color)}
                      title={ink.name}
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
                    title="Özel mürekkep rengi seç"
                    className="h-8 px-2.5 rounded-lg border border-[#383027] bg-[#25201a] text-xs text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
                  >
                    <input
                      type="color"
                      value={inkColor}
                      onChange={(e) => setInkColor(e.target.value)}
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
              onClick={() => setIsFrameOpen((v) => !v)}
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
                      onClick={() => setShowFrame(true)}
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
                      onClick={() => setShowFrame(false)}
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
                          onClick={() => {
                            setFrameStyle(fs.id)
                            if (!showFrame) setShowFrame(true)
                          }}
                          title={fs.subtitle}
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
                          onClick={() => {
                            setFrameColor(fc.color)
                            if (!showFrame) setShowFrame(true)
                          }}
                          title={fc.name}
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
                      title="Özel cetvel rengi seç"
                      className="h-8 px-2.5 rounded-lg border border-[#383027] bg-[#25201a] text-xs text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
                    >
                      <input
                        type="color"
                        value={frameColor}
                        onChange={(e) => {
                          setFrameColor(e.target.value)
                          if (!showFrame) setShowFrame(true)
                        }}
                        className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                      />
                      <span>Özel</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2a231c] bg-[#14110e]/80 py-4 px-4 sm:px-6">
        <div className="max-w-[1520px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8f806c]">
          <span>Rik&apos;a Hat Atölyesi — Osmanlıca &amp; Arapça Vektörel Hat Uygulaması</span>
          <div className="flex items-center gap-4">
            {installPromptEvent && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="px-2.5 py-1 rounded-lg bg-[#c69c53]/15 hover:bg-[#c69c53]/25 border border-[#c69c53]/40 text-[#ebd29d] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Uygulamayı Cihaza Yükle</span>
              </button>
            )}
            <span>
              Geliştiren:{' '}
              <a
                href="https://mustafagenc.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d9b878] hover:text-[#f2d8a0] font-medium underline underline-offset-4 decoration-[#c69c53]/40 hover:decoration-[#c69c53] transition-colors"
              >
                Mustafa Genç
              </a>
            </span>
          </div>
        </div>
      </footer>

      <PresetsModal
        isOpen={isPresetsOpen}
        activeInput={sourceText}
        onClose={() => setIsPresetsOpen(false)}
        onSelect={handleSelectPreset}
      />
    </div>
  )
}

export default App
