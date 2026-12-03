/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  convertToRikaScript,
  detectScript,
  explainOttomanConversion,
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
  clearCustomPaperImage,
  ensurePaperTextureLoaded,
  FRAME_STYLES,
  getTurkishSubtitleSpec,
  hasCustomPaperImage,
  INK_PRESETS,
  isHexColorDark,
  PAPER_COLOR_PRESETS,
  PAPER_STYLES,
  setCustomPaperColor,
  setCustomPaperImageFile,
  TURKISH_SUBTITLE_SIZE_OPTIONS,
  type FrameStyleId,
  type PaperStyleId,
  type TurkishSubtitleSize,
} from './lib/paperTextures'
import { SAMPLE_PRESETS, type SamplePreset } from './lib/presets'
import {
  buildLevhaFilenameBase,
  exportAsPdf,
  exportAsPng,
  exportAsSvg,
  renderPngBlob,
  triggerDownload,
} from './lib/exporter'
import { buildShareableDesignUrl, parseDesignFromLocation } from './lib/shareLink'
import {
  buildHistoryTitle,
  computeSnapshotSignature,
  createLevhaThumbnail,
  loadLevhaHistory,
  saveLevhaHistory,
  upsertLevhaHistory,
  type LevhaHistoryItem,
  type LevhaSnapshot,
} from './lib/history'
import {
  DEFAULT_ATELIER_STATE,
  HEX_COLOR_RE,
  loadPersistedState,
  STORAGE_KEY,
  type PersistedAtelierState,
} from './lib/atelierState'
import { getAnimationDurationSec } from './lib/penMotion'
import { CalligraphyStage } from './components/CalligraphyStage'
import { AtelierHeader } from './components/AtelierHeader'
import { StageToolbar, type ReadyVideoShare } from './components/StageToolbar'
import { AnimationControls } from './components/AnimationControls'
import { HistoryStrip } from './components/HistoryStrip'
import { SourceTextCard } from './components/SourceTextCard'
import { TypographyCard } from './components/TypographyCard'
import { AppearanceCards } from './components/AppearanceCards'
import { AtelierFooter } from './components/AtelierFooter'
import { TooltipLayer } from './components/TooltipLayer'
import {
  filterPersistedPayload,
  loadAtelierSettings,
  saveAtelierSettings,
  type AtelierSettings,
} from './lib/atelierSettings'
import type { AboutModalView } from './components/AboutModal'
import { getWordCountBucket, trackDebouncedEvent, trackEvent } from './lib/analytics'
import type { AtelierWebMcpBridge } from './lib/webMcp'

const PresetsModal = lazy(() =>
  import('./components/PresetsModal').then((m) => ({ default: m.PresetsModal }))
)
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
)
const AboutModal = lazy(() =>
  import('./components/AboutModal').then((m) => ({ default: m.AboutModal }))
)

export function App() {
  const [{ state: initialState, hasUrlDesign }] = useState(loadPersistedState)
  const [urlPreset] = useState<SamplePreset | null>(() => {
    if (typeof window === 'undefined' || hasUrlDesign) return null
    const slug = new URLSearchParams(window.location.search).get('ornek')
    if (!slug) return null
    return SAMPLE_PRESETS.find((p) => p.id === slug) ?? null
  })

  // Giriş & İmlâ Durumu
  const [isInputOpen, setIsInputOpen] = useState<boolean>(initialState.isInputOpen)
  const [sourceText, setSourceText] = useState<string>(
    urlPreset ? urlPreset.input : initialState.sourceText
  )
  const [isPresetsOpen, setIsPresetsOpen] = useState<boolean>(false)
  const [aboutModalView, setAboutModalView] = useState<AboutModalView | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)
  const [atelierSettings, setAtelierSettings] = useState<AtelierSettings>(loadAtelierSettings)
  const updateAtelierSettings = useCallback((next: AtelierSettings) => {
    setAtelierSettings(next)
    saveAtelierSettings(next)
    trackEvent('change_settings', {
      history_enabled: next.historyEnabled,
      persisted_groups: Object.values(next.persistGroups).filter(Boolean).length,
    })
  }, [])
  const [langMode, setLangMode] = useState<InputLanguageMode>(
    urlPreset ? 'auto' : initialState.langMode
  )
  const [removeHarakat, setRemoveHarakat] = useState<boolean>(initialState.removeHarakat)
  const [showTurkishSubtitle, setShowTurkishSubtitle] = useState<boolean>(
    initialState.showTurkishSubtitle
  )
  const [turkishSubtitleColor, setTurkishSubtitleColor] = useState<string>(
    initialState.turkishSubtitleColor
  )
  const [turkishSubtitleSize, setTurkishSubtitleSize] = useState<TurkishSubtitleSize>(
    initialState.turkishSubtitleSize
  )
  const [turkishSubtitleSingleLine, setTurkishSubtitleSingleLine] = useState<boolean>(
    initialState.turkishSubtitleSingleLine
  )

  // Kullanıcının sanal klavye veya elle müdahale ettiği Osmanlıca/Arapça metin
  const [manualOverrideText, setManualOverrideText] = useState<string | null>(
    urlPreset ? null : initialState.manualOverrideText
  )
  const [isRikaEditorOpen, setIsRikaEditorOpen] = useState<boolean>(initialState.isRikaEditorOpen)
  const [isSpellingGuideOpen, setIsSpellingGuideOpen] = useState<boolean>(false)
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null)
  const [showKeyboard, setShowKeyboard] = useState<boolean>(initialState.showKeyboard)
  const [copied, setCopied] = useState<boolean>(false)

  // Hat & İstif Ayarları
  const [canvasPreset, setCanvasPreset] = useState<CanvasPresetId>(initialState.canvasPreset)
  const [isIstifOpen, setIsIstifOpen] = useState<boolean>(initialState.isIstifOpen)
  const [shaperReady, setShaperReady] = useState<boolean>(false)
  const [shaperError, setShaperError] = useState<string | null>(null)
  const [penNibMm, setPenNibMm] = useState<number>(initialState.penNibMm)
  const fontSize = Math.round(penNibMm * 32)
  const [lineHeight, setLineHeight] = useState<number>(initialState.lineHeight)
  const [wordSpacing, setWordSpacing] = useState<number>(initialState.wordSpacing)
  const [fontId, setFontId] = useState<RikaFontId>(initialState.fontId)
  const [textAlign, setTextAlign] = useState<TextAlignOption>(initialState.textAlign)
  const [autoWrap, setAutoWrap] = useState<boolean>(initialState.autoWrap)

  // Kağıt, Mürekkep & Tezhip Cetveli Ayarları
  const [isPaperOpen, setIsPaperOpen] = useState<boolean>(initialState.isPaperOpen)
  const [isInkOpen, setIsInkOpen] = useState<boolean>(initialState.isInkOpen)
  const [isFrameOpen, setIsFrameOpen] = useState<boolean>(initialState.isFrameOpen)
  const [paperStyle, setPaperStyle] = useState<PaperStyleId>(initialState.paperStyle)
  const [paperColor, setPaperColor] = useState<string>(initialState.paperColor)
  const [customImageName, setCustomImageName] = useState<string | null>(null)
  const [textureIntensity, setTextureIntensity] = useState<number>(initialState.textureIntensity)
  const [showFrame, setShowFrame] = useState<boolean>(initialState.showFrame)
  const [frameStyle, setFrameStyle] = useState<FrameStyleId>(initialState.frameStyle)
  const [frameColor, setFrameColor] = useState<string>(initialState.frameColor)
  const [inkColor, setInkColor] = useState<string>(initialState.inkColor)

  // Kalem Yazılış Animasyonu Durumu
  const [isAnimating, setIsAnimating] = useState<boolean>(false)
  const [animProgress, setAnimProgress] = useState<number>(1)
  const [animSpeed, setAnimSpeed] = useState<number>(initialState.animSpeed)
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(initialState.showGhostGuide)
  const [penSound, setPenSound] = useState<boolean>(initialState.penSound)
  /** Videoya eklenecek müzik; dosya olduğu için kalıcı ayarlara yazılmaz */
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [exportingFormat, setExportingFormat] = useState<string | null>(null)
  const [isSharing, setIsSharing] = useState<boolean>(false)
  const [shareNotice, setShareNotice] = useState<string | null>(null)
  const [readyVideoShare, setReadyVideoShare] = useState<ReadyVideoShare | null>(null)
  const [videoProgress, setVideoProgress] = useState<number | null>(null)
  const [videoError, setVideoError] = useState<string | null>(null)
  const [openToolbarMenu, setOpenToolbarMenu] = useState<'preset' | 'share' | 'export' | null>(null)
  const [historyItems, setHistoryItems] = useState<LevhaHistoryItem[]>(loadLevhaHistory)
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  )
  const [historyScrollState, setHistoryScrollState] = useState<{
    canScrollLeft: boolean
    canScrollRight: boolean
  }>({ canScrollLeft: false, canScrollRight: false })
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null)

  const toolbarRef = useRef<HTMLDivElement | null>(null)
  const historyStripRef = useRef<HTMLDivElement | null>(null)
  const customImageInputRef = useRef<HTMLInputElement | null>(null)
  const designFileInputRef = useRef<HTMLInputElement | null>(null)
  const otaTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)
  const lastRecordedSigRef = useRef<string | null>(null)

  // Açık boyut/indirme açılır menüsünü dışarı tıklama veya Esc ile kapat
  useEffect(() => {
    if (!openToolbarMenu) return
    const handlePointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenToolbarMenu(null)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenToolbarMenu(null)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openToolbarMenu])

  // Düz arka plan rengini tuval motoruyla senkronize tut
  useEffect(() => {
    setCustomPaperColor(paperColor)
  }, [paperColor])

  const updateHistoryScrollState = useCallback(() => {
    const el = historyStripRef.current
    if (!el) {
      setHistoryScrollState((prev) =>
        prev.canScrollLeft || prev.canScrollRight
          ? { canScrollLeft: false, canScrollRight: false }
          : prev
      )
      return
    }
    const canScrollLeft = el.scrollLeft > 4
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setHistoryScrollState((prev) =>
      prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    )
  }, [])

  const scrollHistoryStrip = useCallback((direction: -1 | 1) => {
    const el = historyStripRef.current
    if (!el) return
    const step = Math.max(220, Math.round(el.clientWidth * 0.68))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const rafId = window.requestAnimationFrame(updateHistoryScrollState)
    const el = historyStripRef.current
    let observer: ResizeObserver | null = null
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateHistoryScrollState)
      observer.observe(el)
    }
    window.addEventListener('resize', updateHistoryScrollState)
    return () => {
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener('resize', updateHistoryScrollState)
    }
  }, [isHistoryOpen, historyItems.length, updateHistoryScrollState])

  // HarfBuzz WASM, Osmanlıca Rik'a fontlarını ve yalnızca aktif kağıt dokusunu yükle
  useEffect(() => {
    void ensurePaperTextureLoaded(initialState.paperStyle)
    initRikaShaper()
      .then(() => setShaperReady(true))
      .catch((err) => {
        console.error(err)
        setShaperError(err instanceof Error ? err.message : 'Font motoru başlatılamadı')
      })
  }, [initialState.paperStyle])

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
    const choice = await installPromptEvent.userChoice
    trackEvent('install_pwa', { outcome: choice?.outcome ?? 'unknown' })
    setInstallPromptEvent(null)
  }

  // Kullanıcı tercihlerini localStorage'a kaydet
  useEffect(() => {
    try {
      const payload: PersistedAtelierState = {
        sourceText,
        manualOverrideText,
        langMode,
        removeHarakat,
        showTurkishSubtitle,
        turkishSubtitleColor,
        turkishSubtitleSize,
        turkishSubtitleSingleLine,
        canvasPreset,
        penNibMm,
        lineHeight,
        wordSpacing,
        fontId,
        textAlign,
        autoWrap,
        paperStyle,
        paperColor,
        textureIntensity,
        showFrame,
        frameStyle,
        frameColor,
        inkColor,
        animSpeed,
        showGhostGuide,
        penSound,
        isInputOpen,
        isRikaEditorOpen,
        isIstifOpen,
        isPaperOpen,
        isInkOpen,
        isFrameOpen,
        showKeyboard,
      }
      // Yalnızca Ayarlar'da "hatırla" işaretli grupları kaydet
      const filtered = filterPersistedPayload(payload, atelierSettings.persistGroups)
      if (filtered) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
      } else {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Gizli sekme veya kota sınırında sessizce devam et
    }
  }, [
    atelierSettings.persistGroups,
    sourceText,
    manualOverrideText,
    langMode,
    removeHarakat,
    showTurkishSubtitle,
    turkishSubtitleColor,
    turkishSubtitleSize,
    turkishSubtitleSingleLine,
    canvasPreset,
    penNibMm,
    lineHeight,
    wordSpacing,
    fontId,
    textAlign,
    autoWrap,
    paperStyle,
    paperColor,
    textureIntensity,
    showFrame,
    frameStyle,
    frameColor,
    inkColor,
    animSpeed,
    showGhostGuide,
    penSound,
    isInputOpen,
    isRikaEditorOpen,
    isIstifOpen,
    isPaperOpen,
    isInkOpen,
    isFrameOpen,
    showKeyboard,
  ])

  const handleResetAtelier = useCallback(() => {
    setLangMode(DEFAULT_ATELIER_STATE.langMode)
    setRemoveHarakat(DEFAULT_ATELIER_STATE.removeHarakat)
    setShowTurkishSubtitle(DEFAULT_ATELIER_STATE.showTurkishSubtitle)
    setTurkishSubtitleColor(DEFAULT_ATELIER_STATE.turkishSubtitleColor)
    setTurkishSubtitleSize(DEFAULT_ATELIER_STATE.turkishSubtitleSize)
    setTurkishSubtitleSingleLine(DEFAULT_ATELIER_STATE.turkishSubtitleSingleLine)
    setCanvasPreset(DEFAULT_ATELIER_STATE.canvasPreset)
    setPenNibMm(DEFAULT_ATELIER_STATE.penNibMm)
    setLineHeight(DEFAULT_ATELIER_STATE.lineHeight)
    setWordSpacing(DEFAULT_ATELIER_STATE.wordSpacing)
    setFontId(DEFAULT_ATELIER_STATE.fontId)
    setTextAlign(DEFAULT_ATELIER_STATE.textAlign)
    setAutoWrap(DEFAULT_ATELIER_STATE.autoWrap)
    setPaperStyle(DEFAULT_ATELIER_STATE.paperStyle)
    setPaperColor(DEFAULT_ATELIER_STATE.paperColor)
    setCustomPaperColor(DEFAULT_ATELIER_STATE.paperColor)
    clearCustomPaperImage()
    setCustomImageName(null)
    setTextureIntensity(DEFAULT_ATELIER_STATE.textureIntensity)
    setShowFrame(DEFAULT_ATELIER_STATE.showFrame)
    setFrameStyle(DEFAULT_ATELIER_STATE.frameStyle)
    setFrameColor(DEFAULT_ATELIER_STATE.frameColor)
    setInkColor(DEFAULT_ATELIER_STATE.inkColor)
    setAnimSpeed(DEFAULT_ATELIER_STATE.animSpeed)
    setShowGhostGuide(DEFAULT_ATELIER_STATE.showGhostGuide)
    setPenSound(DEFAULT_ATELIER_STATE.penSound)
    if (!sourceText.trim()) {
      setSourceText(DEFAULT_ATELIER_STATE.sourceText)
      setManualOverrideText(null)
    }
    trackEvent('reset_atelier')
  }, [sourceText])

  // Otomatik dönüştürülen Osmanlıca/Arapça metin
  const autoConvertedText = useMemo(() => {
    return convertToRikaScript(sourceText, {
      mode: langMode,
      removeHarakat,
    })
  }, [sourceText, langMode, removeHarakat])

  // Ekranda gösterilen ve Rik'a ile çizilen nihai metin
  const finalRikaText = manualOverrideText !== null ? manualOverrideText : autoConvertedText
  const detectedScript = useMemo(() => detectScript(sourceText), [sourceText])
  const hasLatinSourceText = useMemo(
    () => /[a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ]/.test(sourceText),
    [sourceText]
  )
  const wordExplanations = useMemo(() => {
    if (langMode === 'direct-arabic' || !hasLatinSourceText) return []
    return explainOttomanConversion(sourceText, {
      mode: langMode,
      removeHarakat,
    })
  }, [sourceText, langMode, removeHarakat, hasLatinSourceText])
  const activeExplanation =
    wordExplanations.find((w) => w.id === selectedWordId) ?? wordExplanations[0] ?? null

  const matchedPreset = useMemo(() => {
    const trimmed = sourceText.trim()
    if (!trimmed) return null
    return SAMPLE_PRESETS.find((p) => p.input.trim() === trimmed) ?? null
  }, [sourceText])
  const matchedArabicPresetReading =
    matchedPreset?.mode === 'direct-arabic' ? matchedPreset.reading.trim() : ''
  const isArabicPresetReadingMode = Boolean(matchedArabicPresetReading) && !hasLatinSourceText
  const canShowTurkishSubtitle =
    (langMode !== 'direct-arabic' && hasLatinSourceText) || Boolean(matchedArabicPresetReading)
  const activeTurkishSubtitle =
    canShowTurkishSubtitle && showTurkishSubtitle
      ? langMode !== 'direct-arabic' && hasLatinSourceText
        ? sourceText.trim()
        : matchedArabicPresetReading
      : ''

  const activeCanvasPreset = useMemo(
    () => CANVAS_PRESETS.find((c) => c.id === canvasPreset) ?? CANVAS_PRESETS[0],
    [canvasPreset]
  )

  const subtitleReservePx = useMemo(() => {
    if (!activeTurkishSubtitle) return 0
    const baseW = activeCanvasPreset.fixedWidth ?? activeCanvasPreset.minWidth
    const baseH = activeCanvasPreset.fixedHeight ?? activeCanvasPreset.minHeight
    return getTurkishSubtitleSpec(
      baseW,
      baseH,
      activeTurkishSubtitle,
      showFrame && paperStyle !== 'seffaf',
      turkishSubtitleSize,
      turkishSubtitleSingleLine
    ).totalReservePx
  }, [
    activeTurkishSubtitle,
    activeCanvasPreset,
    showFrame,
    paperStyle,
    turkishSubtitleSize,
    turkishSubtitleSingleLine,
  ])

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
      bottomReserve: subtitleReservePx,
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
    subtitleReservePx,
  ])

  const activeFontMeta = useMemo(
    () => RIKA_FONTS.find((f) => f.id === fontId) ?? RIKA_FONTS[0],
    [fontId]
  )
  const activePaperMeta = useMemo(
    () => PAPER_STYLES.find((p) => p.id === paperStyle) ?? PAPER_STYLES[0],
    [paperStyle]
  )
  const activePaperColorMeta = useMemo(
    () => PAPER_COLOR_PRESETS.find((c) => c.color.toLowerCase() === paperColor.toLowerCase()) ?? null,
    [paperColor]
  )
  const activeFrameMeta = useMemo(
    () => FRAME_STYLES.find((f) => f.id === frameStyle) ?? FRAME_STYLES[0],
    [frameStyle]
  )
  const activeInkMeta = useMemo(
    () => INK_PRESETS.find((i) => i.color.toLowerCase() === inkColor.toLowerCase()) ?? null,
    [inkColor]
  )

  const currentSnapshot = useMemo<LevhaSnapshot>(
    () => ({
      sourceText,
      manualOverrideText,
      langMode,
      removeHarakat,
      showTurkishSubtitle,
      turkishSubtitleColor,
      turkishSubtitleSize,
      turkishSubtitleSingleLine,
      canvasPreset,
      penNibMm,
      lineHeight,
      wordSpacing,
      fontId,
      textAlign,
      autoWrap,
      paperStyle,
      paperColor,
      textureIntensity,
      showFrame,
      frameStyle,
      frameColor,
      inkColor,
    }),
    [
      sourceText,
      manualOverrideText,
      langMode,
      removeHarakat,
      showTurkishSubtitle,
      turkishSubtitleColor,
      turkishSubtitleSize,
      turkishSubtitleSingleLine,
      canvasPreset,
      penNibMm,
      lineHeight,
      wordSpacing,
      fontId,
      textAlign,
      autoWrap,
      paperStyle,
      paperColor,
      textureIntensity,
      showFrame,
      frameStyle,
      frameColor,
      inkColor,
    ]
  )

  const currentSnapshotSignature = useMemo(
    () => computeSnapshotSignature(currentSnapshot),
    [currentSnapshot]
  )

  useEffect(() => {
    saveLevhaHistory(historyItems)
  }, [historyItems])

  const recordCurrentToHistory = useCallback(
    (coalesceSameText = true) => {
      if (!atelierSettings.historyEnabled) return
      if (!shaperReady || shapedDoc.glyphs.length === 0) return
      const thumbnail = createLevhaThumbnail({
        doc: shapedDoc,
        paperStyle,
        textureIntensity,
        showFrame,
        frameStyle,
        frameColor,
        inkColor,
        subtitleText: activeTurkishSubtitle || undefined,
        subtitleColor: turkishSubtitleColor,
        subtitleSize: turkishSubtitleSize,
        subtitleSingleLine: turkishSubtitleSingleLine,
      })
      const title = buildHistoryTitle(sourceText, finalRikaText)
      lastRecordedSigRef.current = currentSnapshotSignature
      setHistoryItems((prev) =>
        upsertLevhaHistory(prev, currentSnapshot, title, thumbnail, { coalesceSameText })
      )
    },
    [
      atelierSettings.historyEnabled,
      shaperReady,
      shapedDoc,
      paperStyle,
      textureIntensity,
      showFrame,
      frameStyle,
      frameColor,
      inkColor,
      activeTurkishSubtitle,
      turkishSubtitleColor,
      turkishSubtitleSize,
      turkishSubtitleSingleLine,
      sourceText,
      finalRikaText,
      currentSnapshotSignature,
      currentSnapshot,
    ]
  )

  // Düzenleme durduktan 2.4 saniye sonra levhayı otomatik olarak geçmişe ekle
  useEffect(() => {
    if (!shaperReady || shapedDoc.glyphs.length === 0) return
    if (lastRecordedSigRef.current === null) {
      lastRecordedSigRef.current = currentSnapshotSignature
      return
    }
    if (lastRecordedSigRef.current === currentSnapshotSignature) return

    const timer = window.setTimeout(() => {
      recordCurrentToHistory()
    }, 2400)
    return () => window.clearTimeout(timer)
  }, [shaperReady, shapedDoc.glyphs.length, currentSnapshotSignature, recordCurrentToHistory])

  const applySnapshot = useCallback((snap: LevhaSnapshot) => {
    const restoredPaper: PaperStyleId =
      snap.paperStyle === 'ozel-gorsel' && !hasCustomPaperImage() ? 'aharli' : snap.paperStyle
    const restoredSnapshot: LevhaSnapshot = { ...snap, paperStyle: restoredPaper }

    lastRecordedSigRef.current = computeSnapshotSignature(restoredSnapshot)
    setSourceText(snap.sourceText)
    setManualOverrideText(snap.manualOverrideText)
    setLangMode(snap.langMode)
    setRemoveHarakat(snap.removeHarakat)
    setShowTurkishSubtitle(Boolean(snap.showTurkishSubtitle))
    setTurkishSubtitleColor(
      snap.turkishSubtitleColor && HEX_COLOR_RE.test(snap.turkishSubtitleColor)
        ? snap.turkishSubtitleColor
        : DEFAULT_ATELIER_STATE.turkishSubtitleColor
    )
    setTurkishSubtitleSize(
      TURKISH_SUBTITLE_SIZE_OPTIONS.some((s) => s.id === snap.turkishSubtitleSize)
        ? (snap.turkishSubtitleSize as TurkishSubtitleSize)
        : DEFAULT_ATELIER_STATE.turkishSubtitleSize
    )
    setTurkishSubtitleSingleLine(Boolean(snap.turkishSubtitleSingleLine))
    setCanvasPreset(snap.canvasPreset)
    setPenNibMm(snap.penNibMm)
    setLineHeight(snap.lineHeight)
    setWordSpacing(snap.wordSpacing)
    setFontId(snap.fontId)
    setTextAlign(snap.textAlign)
    setAutoWrap(snap.autoWrap)
    setPaperStyle(restoredPaper)
    setPaperColor(snap.paperColor)
    setCustomPaperColor(snap.paperColor)
    setTextureIntensity(snap.textureIntensity)
    setShowFrame(snap.showFrame)
    setFrameStyle(snap.frameStyle)
    setFrameColor(snap.frameColor)
    setInkColor(snap.inkColor)
    setIsAnimating(false)
    setAnimProgress(1)
  }, [])

  // Aynı sekmede yeni bir `#tasarim=...` bağlantısı açılırsa tasarımı uygula
  useEffect(() => {
    const onHashChange = () => {
      const urlDesign = parseDesignFromLocation(window.location, DEFAULT_ATELIER_STATE)
      if (urlDesign) applySnapshot(urlDesign)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [applySnapshot])

  // Kalem yazılış animasyonu döngüsü
  useEffect(() => {
    if (!isAnimating) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      lastFrameTimeRef.current = null
      return
    }

    const totalDurationSec = getAnimationDurationSec(shapedDoc) / animSpeed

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
  }, [isAnimating, shapedDoc, animSpeed])

  const handleStartAnimation = useCallback(() => {
    if (shapedDoc.glyphs.length === 0) return
    recordCurrentToHistory()
    if (animProgress >= 0.99) setAnimProgress(0)
    lastFrameTimeRef.current = null
    setIsAnimating(true)
    trackEvent('play_animation', { speed: animSpeed })
  }, [animProgress, animSpeed, shapedDoc.glyphs.length, recordCurrentToHistory])

  const handleReplayAnimation = useCallback(() => {
    if (shapedDoc.glyphs.length === 0) return
    setAnimProgress(0)
    lastFrameTimeRef.current = null
    setIsAnimating(true)
    trackEvent('replay_animation', { speed: animSpeed })
  }, [animSpeed, shapedDoc.glyphs.length])

  const handleKeyboardInsert = useCallback(
    (chars: string) => {
      const el = otaTextareaRef.current
      const current = finalRikaText
      trackDebouncedEvent('virtual_kb', 'edit_manual_rika', { source: 'virtual_keyboard' }, 1200)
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

  const applyContrastForBackground = (isDark: boolean, recommendedInk: string) => {
    const darkInks = ['#181310', '#1b1612', '#1c140d', '#1a1715', '#1c1917', '#171310', '#17120e', '#161310', '#211310', '#18120e']
    const goldInks = ['#e5c16c', '#e7c675', '#d4af53']
    if (isDark && darkInks.includes(inkColor.toLowerCase())) {
      setInkColor(recommendedInk)
    } else if (!isDark && goldInks.includes(inkColor.toLowerCase())) {
      setInkColor(recommendedInk)
    }
    if (isDark && frameColor.toLowerCase() === '#9a7432') {
      setFrameColor('#dab65c')
    } else if (!isDark && frameColor.toLowerCase() === '#dab65c') {
      setFrameColor('#9a7432')
    }
    const darkSubtitleColors = ['#4a3a28', '#181310', '#7c1d1d', '#183059']
    const lightSubtitleColors = ['#e9dcc4', '#d4af53']
    if (isDark && darkSubtitleColors.includes(turkishSubtitleColor.toLowerCase())) {
      setTurkishSubtitleColor('#e9dcc4')
    } else if (!isDark && lightSubtitleColors.includes(turkishSubtitleColor.toLowerCase())) {
      setTurkishSubtitleColor('#4a3a28')
    }
  }

  const handleSelectPaper = (styleId: PaperStyleId, fromUi = false) => {
    if (styleId === 'ozel-gorsel' && !customImageName) {
      customImageInputRef.current?.click()
      return
    }
    setPaperStyle(styleId)
    if (fromUi) {
      trackEvent('select_paper_style', { paper: styleId })
    }
    if (styleId === 'duz-renk') {
      setCustomPaperColor(paperColor)
      setTextureIntensity(1)
      const isDark = isHexColorDark(paperColor)
      applyContrastForBackground(isDark, isDark ? '#e7c675' : '#181310')
      return
    }
    const found = PAPER_STYLES.find((p) => p.id === styleId)
    if (found) {
      setTextureIntensity(found.defaultIntensity ?? 1)
      applyContrastForBackground(Boolean(found.isDark), found.recommendedInk)
    }
  }

  const handleSelectPaperColor = (hex: string) => {
    setPaperColor(hex)
    setCustomPaperColor(hex)
    if (paperStyle !== 'duz-renk') setPaperStyle('duz-renk')
    const isDark = isHexColorDark(hex)
    applyContrastForBackground(isDark, isDark ? '#e7c675' : '#181310')
    trackDebouncedEvent('paper_color', 'select_paper_color', { is_dark: isDark }, 800)
  }

  const handleCustomImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const res = await setCustomPaperImageFile(file)
    if (!res) return
    setCustomImageName(file.name)
    setPaperStyle('ozel-gorsel')
    setTextureIntensity(0.85)
    applyContrastForBackground(res.isDark, res.isDark ? '#e7c675' : '#181310')
    trackEvent('select_custom_paper', { is_dark: res.isDark })
  }

  const handleRemoveCustomImage = () => {
    clearCustomPaperImage()
    setCustomImageName(null)
    if (paperStyle === 'ozel-gorsel') handleSelectPaper('aharli')
  }

  const handleSelectPreset = (preset: SamplePreset) => {
    if (lastRecordedSigRef.current !== currentSnapshotSignature) {
      recordCurrentToHistory()
    }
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
    trackEvent('copy_ottoman_text', { script: detectedScript })
    setTimeout(() => setCopied(false), 1800)
  }

  const buildExportConfig = (isVideo = false) => ({
    doc: shapedDoc,
    paperStyle,
    paperColor,
    textureIntensity,
    showFrame,
    frameStyle,
    frameColor,
    inkColor,
    subtitleText: activeTurkishSubtitle || undefined,
    subtitleColor: turkishSubtitleColor,
    subtitleSize: turkishSubtitleSize,
    subtitleSingleLine: turkishSubtitleSingleLine,
    sourceText,
    rikaText: finalRikaText,
    snapshot: currentSnapshot,
    preset: matchedPreset,
    filenameBase: buildLevhaFilenameBase({
      sourceText,
      fallbackText: finalRikaText,
      paperStyle,
      paperColor,
      presetSlug: canvasPreset === 'auto' ? undefined : activeCanvasPreset.fileSlug,
      isVideo,
    }),
  })

  const showShareFeedback = (message: string) => {
    setShareNotice(message)
    window.setTimeout(() => {
      setShareNotice((prev) => (prev === message ? null : prev))
    }, 2600)
  }

  const handleImportDesignFile = useCallback(
    async (file: File) => {
      try {
        const { extractDesignSnapshotFromFile } = await import('./lib/levhaMetadata')
        const snap = await extractDesignSnapshotFromFile(file, DEFAULT_ATELIER_STATE)
        if (!snap) {
          showShareFeedback(
            'Bu dosyada gömülü rikapp.tr tasarım künyesi bulunamadı (PNG, SVG, PDF, MP4 veya WebP deneyin)'
          )
          return
        }
        applySnapshot(snap)
        showShareFeedback('Levha tasarımı dosyadan geri yüklendi')
        trackEvent('restore_design_from_file', {
          paper: snap.paperStyle,
          preset: snap.canvasPreset,
        })
      } catch (err) {
        console.error(err)
        showShareFeedback('Dosya okunamadı')
      }
    },
    [applySnapshot]
  )

  const handleExport = async (fmt: 'png' | 'svg' | 'pdf') => {
    if (shapedDoc.glyphs.length === 0) return
    recordCurrentToHistory()
    setExportingFormat(fmt)
    try {
      const config = buildExportConfig(false)
      if (fmt === 'png') await exportAsPng(config, activeCanvasPreset.pngScale)
      else if (fmt === 'svg') await exportAsSvg(config)
      else await exportAsPdf(config)
      trackEvent('export_levha', { format: fmt, paper: paperStyle, preset: canvasPreset })
    } finally {
      setTimeout(() => setExportingFormat(null), 350)
    }
  }

  const handleShareImage = async () => {
    if (shapedDoc.glyphs.length === 0 || isSharing) return
    recordCurrentToHistory()
    setIsSharing(true)
    setOpenToolbarMenu(null)
    try {
      const config = buildExportConfig(false)
      const blob = await renderPngBlob(config, activeCanvasPreset.pngScale)
      if (!blob) return

      const filename = `${config.filenameBase}.png`
      const file = new File([blob], filename, { type: 'image/png' })
      const shareTitle = "Rik'a Hat Atölyesi"
      const shareText = "Rik'a Hat Atölyesi ile hazırlandı — https://rikapp.tr"

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: shareTitle, text: shareText })
          trackEvent('share_levha', {
            method: 'web_share_file',
            paper: paperStyle,
            preset: canvasPreset,
          })
          return
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === 'AbortError') return
          if (!(shareErr instanceof DOMException && shareErr.name === 'NotAllowedError')) {
            throw shareErr
          }
        }
      }

      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          showShareFeedback('Görsel panoya kopyalandı')
          trackEvent('share_levha', {
            method: 'clipboard_image',
            paper: paperStyle,
            preset: canvasPreset,
          })
          return
        } catch {
          // Pano görsel izni yoksa URL paylaşımına düş
        }
      }

      const designUrl = buildShareableDesignUrl(currentSnapshot, DEFAULT_ATELIER_STATE)
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: designUrl })
        trackEvent('share_levha', {
          method: 'web_share_url',
          paper: paperStyle,
          preset: canvasPreset,
        })
        return
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(designUrl)
        showShareFeedback('Tasarım bağlantısı panoya kopyalandı')
        trackEvent('share_levha', {
          method: 'clipboard_url',
          paper: paperStyle,
          preset: canvasPreset,
        })
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error(err)
    } finally {
      setIsSharing(false)
    }
  }

  const handleShareDesignLink = async () => {
    if (shapedDoc.glyphs.length === 0 || isSharing) return
    recordCurrentToHistory()
    setOpenToolbarMenu(null)
    const shareUrl = buildShareableDesignUrl(currentSnapshot, DEFAULT_ATELIER_STATE)
    const noticeMsg =
      paperStyle === 'ozel-gorsel'
        ? 'Tasarım bağlantısı kopyalandı (özel görsel yerine klasik kâğıt kullanıldı)'
        : 'Tasarım bağlantısı panoya kopyalandı'

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        showShareFeedback(noticeMsg)
        trackEvent('share_levha', {
          method: 'design_link_clipboard',
          paper: paperStyle,
          preset: canvasPreset,
        })
        return
      }

      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: "Rik'a Hat Tasarımım",
          text: "Rik'a Hat Atölyesi tasarımımı incele veya düzenle:",
          url: shareUrl,
        })
        trackEvent('share_levha', {
          method: 'design_link_share',
          paper: paperStyle,
          preset: canvasPreset,
        })
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error(err)
    }
  }

  // Tasarım veya animasyon ayarları değişirse bekleyen hazır video paylaşımını temizle
  useEffect(() => {
    setReadyVideoShare(null)
  }, [currentSnapshotSignature, animSpeed, showGhostGuide, penSound, musicFile])

  const shareVideoTarget = async (target: ReadyVideoShare) => {
    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [target.file] })) {
      await navigator.share({
        files: [target.file],
        title: "Rik'a Hat Atölyesi",
        text: "Rik'a Hat Atölyesi kamış kalem animasyonu — https://rikapp.tr",
      })
      setReadyVideoShare(null)
      trackEvent('share_levha', {
        method: 'web_share_video',
        paper: paperStyle,
        preset: canvasPreset,
      })
      return
    }

    triggerDownload(target.blob, target.filename)
    setReadyVideoShare(null)
    showShareFeedback(
      'MP4 video indirildi — tarayıcı doğrudan video paylaşımını desteklemediği için dosya kaydedildi'
    )
    trackEvent('share_levha', {
      method: 'video_download_fallback',
      paper: paperStyle,
      preset: canvasPreset,
    })
  }

  const handleShareVideo = async () => {
    if (shapedDoc.glyphs.length === 0 || videoProgress !== null || isSharing) return
    recordCurrentToHistory()
    setOpenToolbarMenu(null)
    setIsAnimating(false)
    setVideoError(null)

    if (readyVideoShare) {
      setIsSharing(true)
      try {
        await shareVideoTarget(readyVideoShare)
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          console.error(err)
          setVideoError(err instanceof Error ? err.message : 'Video paylaşılamadı.')
        }
      } finally {
        setIsSharing(false)
      }
      return
    }

    setIsSharing(true)
    setVideoProgress(0)

    try {
      const config = buildExportConfig(true)
      const { renderMp4Blob } = await import('./lib/videoExporter')
      const blob = await renderMp4Blob(config, {
        speed: animSpeed,
        showGhostGuide,
        penSound,
        music: musicFile,
        onProgress: setVideoProgress,
        filenameBase: config.filenameBase,
      })

      const filename = `${config.filenameBase || 'rika-hat-levhasi'}.mp4`
      const file = new File([blob], filename, { type: 'video/mp4' })
      const target: ReadyVideoShare = { blob, file, filename }

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        try {
          await shareVideoTarget(target)
          return
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === 'AbortError') return
          if (shareErr instanceof DOMException && shareErr.name === 'NotAllowedError') {
            setReadyVideoShare(target)
            return
          }
          throw shareErr
        }
      }

      await shareVideoTarget(target)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.error(err)
      setVideoError(err instanceof Error ? err.message : 'Video paylaşılamadı.')
    } finally {
      setVideoProgress(null)
      setIsSharing(false)
    }
  }

  const handleExportVideo = async () => {
    if (shapedDoc.glyphs.length === 0 || videoProgress !== null) return
    recordCurrentToHistory()
    setIsAnimating(false)
    setVideoError(null)
    setVideoProgress(0)
    try {
      const config = buildExportConfig(true)
      const { exportAsMp4 } = await import('./lib/videoExporter')
      await exportAsMp4(config, {
        speed: animSpeed,
        showGhostGuide,
        penSound,
        music: musicFile,
        onProgress: setVideoProgress,
        filenameBase: config.filenameBase,
      })
      trackEvent('export_video', {
        paper: paperStyle,
        preset: canvasPreset,
        speed: animSpeed,
        pen_sound: penSound,
        music: Boolean(musicFile),
      })
    } catch (err) {
      console.error(err)
      setVideoError(err instanceof Error ? err.message : 'Video oluşturulamadı.')
    } finally {
      setVideoProgress(null)
    }
  }

  const webMcpBridgeRef = useRef<AtelierWebMcpBridge | null>(null)
  webMcpBridgeRef.current = {
    getState: () => ({
      sourceText,
      finalRikaText,
      langMode,
      removeHarakat,
      canvasPreset,
      paperStyle,
      inkColor,
      showFrame,
      frameStyle,
      frameColor,
      textAlign,
      showTurkishSubtitle,
      turkishSubtitleColor,
      turkishSubtitleSize,
      turkishSubtitleSingleLine,
      width: shapedDoc.width,
      height: shapedDoc.height,
      glyphCount: shapedDoc.glyphs.length,
      lineCount: shapedDoc.lineCount,
    }),
    selectPreset: handleSelectPreset,
    configureStage: (patch) => {
      if (patch.sourceText !== undefined) {
        setSourceText(patch.sourceText)
        setManualOverrideText(null)
      }
      if (patch.langMode !== undefined) {
        setLangMode(patch.langMode)
        setManualOverrideText(null)
      }
      if (patch.removeHarakat !== undefined) {
        setRemoveHarakat(patch.removeHarakat)
        setManualOverrideText(null)
      }
      if (patch.canvasPreset !== undefined) setCanvasPreset(patch.canvasPreset)
      if (patch.paperStyle !== undefined) handleSelectPaper(patch.paperStyle)
      if (patch.inkColor !== undefined) setInkColor(patch.inkColor)
      if (patch.showFrame !== undefined) setShowFrame(patch.showFrame)
      if (patch.frameStyle !== undefined) setFrameStyle(patch.frameStyle)
      if (patch.frameColor !== undefined) setFrameColor(patch.frameColor)
      if (patch.textAlign !== undefined) setTextAlign(patch.textAlign)
      if (patch.showTurkishSubtitle !== undefined) setShowTurkishSubtitle(patch.showTurkishSubtitle)
      if (patch.turkishSubtitleColor !== undefined) {
        setTurkishSubtitleColor(patch.turkishSubtitleColor)
      }
      if (patch.turkishSubtitleSize !== undefined) {
        setTurkishSubtitleSize(patch.turkishSubtitleSize)
      }
      if (patch.turkishSubtitleSingleLine !== undefined) {
        setTurkishSubtitleSingleLine(patch.turkishSubtitleSingleLine)
      }
      setIsAnimating(false)
      setAnimProgress(1)
    },
    exportDocument: handleExport,
  }

  // WebMCP destekleyen tarayıcılarda ajan araçlarını kaydet
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hasModelContext = 'modelContext' in navigator || 'modelContext' in document
    if (!hasModelContext) return

    let disposed = false
    let cleanup: (() => void) | undefined

    void import('./lib/webMcp')
      .then(({ registerAtelierWebMcp }) => {
        if (disposed) return
        cleanup = registerAtelierWebMcp(() => webMcpBridgeRef.current!)
      })
      .catch(() => {})

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-[#161310] text-[#f3ece1]">
      <AtelierHeader
        hasInstallPrompt={Boolean(installPromptEvent)}
        onInstallPwa={handleInstallPwa}
        onOpenAbout={() => {
          setAboutModalView('about')
          trackEvent('open_about_modal', { location: 'header' })
        }}
      />

      {/* Ana Çalışma Alanı */}
      <main className="flex-1 max-w-380 w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SOL PANEL: Sabit (Sticky) Canlı Rik'a Levhası & Kamış Kalem Animasyonu */}
        <section className="lg:col-span-7 lg:sticky lg:top-22 space-y-2.5">
          <input
            ref={designFileInputRef}
            type="file"
            accept=".png,.svg,.pdf,.mp4,.webp,image/png,image/svg+xml,application/pdf,video/mp4,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void handleImportDesignFile(file)
            }}
          />

          <StageToolbar
            toolbarRef={toolbarRef}
            openToolbarMenu={openToolbarMenu}
            onToggleToolbarMenu={(menu) =>
              setOpenToolbarMenu((prev) => (prev === menu ? null : menu))
            }
            onCloseToolbarMenu={() => setOpenToolbarMenu(null)}
            activeCanvasPreset={activeCanvasPreset}
            canvasPreset={canvasPreset}
            onSelectCanvasPreset={(preset) => {
              setCanvasPreset(preset)
              trackEvent('select_canvas_preset', { preset })
            }}
            shapedWidth={shapedDoc.width}
            shapedHeight={shapedDoc.height}
            shaperReady={shaperReady}
            hasGlyphs={shapedDoc.glyphs.length > 0}
            videoProgress={videoProgress}
            exportingFormat={exportingFormat}
            isSharing={isSharing}
            shareNotice={shareNotice}
            readyVideoShare={readyVideoShare}
            animSpeed={animSpeed}
            onOpenSettings={() => {
              setIsSettingsOpen(true)
              trackEvent('open_settings')
            }}
            onOpenDesignFile={() => designFileInputRef.current?.click()}
            onShareImage={handleShareImage}
            onShareVideo={handleShareVideo}
            onShareDesignLink={handleShareDesignLink}
            onExport={handleExport}
            onExportVideo={handleExportVideo}
            onShareReadyVideo={(target) => {
              void shareVideoTarget(target).catch((err) => {
                if (err instanceof DOMException && err.name === 'AbortError') return
                console.error(err)
                setVideoError(err instanceof Error ? err.message : 'Video paylaşılamadı.')
              })
            }}
            onDownloadReadyVideo={(target) => {
              triggerDownload(target.blob, target.filename)
              setReadyVideoShare(null)
            }}
            onDismissReadyVideo={() => setReadyVideoShare(null)}
          />

          {shaperError ? (
            <div className="rounded-2xl bg-red-950/40 border border-red-800/60 p-6 text-red-200 text-sm">
              Hat şekillendirme motoru yüklenirken hata oluştu: {shaperError}
            </div>
          ) : !shaperReady ? (
            <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl border border-[#3a3127] bg-[#171310] flex items-center justify-center">
              <div
                className="relative mx-auto w-full flex flex-col items-center justify-center gap-3 text-[#b5a58d] px-4 text-center"
                style={{
                  aspectRatio: `${activeCanvasPreset.fixedWidth ?? activeCanvasPreset.minWidth} / ${activeCanvasPreset.fixedHeight ?? activeCanvasPreset.minHeight}`,
                  maxHeight: 'max(300px, calc(100dvh - 18rem))',
                  maxWidth: `calc(max(300px, calc(100dvh - 18rem)) * ${((activeCanvasPreset.fixedWidth ?? activeCanvasPreset.minWidth) / Math.max(1, activeCanvasPreset.fixedHeight ?? activeCanvasPreset.minHeight)).toFixed(5)})`,
                }}
              >
                <div className="w-8 h-8 rounded-full border-2 border-[#c69c53] border-t-transparent animate-spin" />
                <span className="text-sm">HarfBuzz OpenType Rik&apos;a Motoru Hazırlanıyor...</span>
              </div>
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
              subtitleText={activeTurkishSubtitle || undefined}
              subtitleColor={turkishSubtitleColor}
              subtitleSize={turkishSubtitleSize}
              subtitleSingleLine={turkishSubtitleSingleLine}
              isAnimating={isAnimating}
              animProgress={animProgress}
              showGhostGuide={showGhostGuide}
              onDropDesignFile={(file) => void handleImportDesignFile(file)}
            />
          )}

          <AnimationControls
            shaperReady={shaperReady}
            hasGlyphs={shapedDoc.glyphs.length > 0}
            isAnimating={isAnimating}
            animProgress={animProgress}
            animSpeed={animSpeed}
            showGhostGuide={showGhostGuide}
            penSound={penSound}
            musicName={musicFile?.name ?? null}
            videoError={videoError}
            onTogglePlay={() => (isAnimating ? setIsAnimating(false) : handleStartAnimation())}
            onReplay={handleReplayAnimation}
            onScrub={(value) => {
              setIsAnimating(false)
              setAnimProgress(value)
            }}
            onChangeSpeed={(speed) => {
              setAnimSpeed(speed)
              trackEvent('change_animation_speed', { speed })
            }}
            onToggleGhostGuide={() =>
              setShowGhostGuide((v) => {
                const next = !v
                trackEvent('toggle_ghost_guide', { enabled: next })
                return next
              })
            }
            onTogglePenSound={() =>
              setPenSound((v) => {
                const next = !v
                trackEvent('toggle_pen_sound', { enabled: next })
                return next
              })
            }
            onSelectMusic={(file) => {
              setVideoError(null)
              setMusicFile(file)
              if (file) trackEvent('select_video_music', { type: file.type || 'unknown' })
            }}
            onMusicError={setVideoError}
          />

          {atelierSettings.historyEnabled && (
            <HistoryStrip
              isOpen={isHistoryOpen}
              onToggleOpen={() =>
                setIsHistoryOpen((v) => {
                  const next = !v
                  trackEvent('toggle_panel', { panel: 'history', open: next })
                  return next
                })
              }
              historyItems={historyItems}
              currentSnapshotSignature={currentSnapshotSignature}
              shaperReady={shaperReady}
              hasGlyphs={shapedDoc.glyphs.length > 0}
              historyStripRef={historyStripRef}
              historyScrollState={historyScrollState}
              onUpdateScrollState={updateHistoryScrollState}
              onScrollStrip={scrollHistoryStrip}
              onSaveNow={() => {
                recordCurrentToHistory(false)
                trackEvent('save_history_item')
              }}
              onClearHistory={() => setHistoryItems([])}
              onRestoreItem={(item) => {
                applySnapshot(item.snapshot)
                trackEvent('restore_history_item', { paper: item.snapshot.paperStyle })
              }}
              onDeleteItem={(id) => setHistoryItems((prev) => prev.filter((it) => it.id !== id))}
            />
          )}
        </section>

        {/* SAĞ PANEL: Metin Girişi, Harf Müdahalesi, İstif & Kağıt/Mürekkep Ayarları */}
        <section className="lg:col-span-5 space-y-4">
          <SourceTextCard
            isInputOpen={isInputOpen}
            onToggleOpen={() =>
              setIsInputOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'input', open: next })
                return next
              })
            }
            langMode={langMode}
            onSelectLangMode={(mode) => {
              setLangMode(mode)
              setManualOverrideText(null)
              trackEvent('change_lang_mode', { mode })
            }}
            sourceText={sourceText}
            detectedScript={detectedScript}
            onChangeSourceText={(value) => {
              setSourceText(value)
              setManualOverrideText(null)
              if (isAnimating) {
                setIsAnimating(false)
                setAnimProgress(1)
              }
              if (value.trim()) {
                const lines = value.split(/\r?\n/).filter((l) => l.trim().length > 0).length
                trackDebouncedEvent(
                  'custom_text',
                  'write_custom_text',
                  {
                    script: detectScript(value),
                    word_bucket: getWordCountBucket(value),
                    line_count: lines,
                  },
                  2000
                )
              }
            }}
            onClearSourceText={() => {
              setSourceText('')
              setManualOverrideText(null)
            }}
            removeHarakat={removeHarakat}
            onToggleRemoveHarakat={(checked) => {
              setRemoveHarakat(checked)
              setManualOverrideText(null)
              trackEvent('toggle_remove_harakat', { enabled: checked })
            }}
            canShowTurkishSubtitle={canShowTurkishSubtitle}
            showTurkishSubtitle={showTurkishSubtitle}
            onToggleTurkishSubtitle={(checked) => {
              setShowTurkishSubtitle(checked)
              trackEvent('toggle_turkish_subtitle', { enabled: checked })
            }}
            isArabicPresetReadingMode={isArabicPresetReadingMode}
            turkishSubtitleColor={turkishSubtitleColor}
            onChangeTurkishSubtitleColor={(color) => {
              setTurkishSubtitleColor(color)
              trackDebouncedEvent('subtitle_color', 'customize_subtitle', { property: 'color' }, 800)
            }}
            turkishSubtitleSize={turkishSubtitleSize}
            onChangeTurkishSubtitleSize={(size) => {
              setTurkishSubtitleSize(size)
              trackEvent('customize_subtitle', { property: 'size', size })
            }}
            turkishSubtitleSingleLine={turkishSubtitleSingleLine}
            onToggleTurkishSubtitleSingleLine={(checked) => {
              setTurkishSubtitleSingleLine(checked)
              trackEvent('customize_subtitle', { property: 'single_line', enabled: checked })
            }}
            wordExplanations={wordExplanations}
            isSpellingGuideOpen={isSpellingGuideOpen}
            onToggleSpellingGuide={() =>
              setIsSpellingGuideOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'spelling_guide', open: next })
                return next
              })
            }
            activeExplanation={activeExplanation}
            onSelectWordId={(id) => {
              setSelectedWordId(id)
              trackEvent('inspect_word_spelling')
            }}
            isRikaEditorOpen={isRikaEditorOpen}
            onToggleRikaEditor={() =>
              setIsRikaEditorOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'rika_editor', open: next })
                return next
              })
            }
            manualOverrideText={manualOverrideText}
            onResetOverride={() => {
              setManualOverrideText(null)
              trackEvent('edit_manual_rika', { source: 'reset' })
            }}
            finalRikaText={finalRikaText}
            onChangeManualOverride={(value) => {
              setManualOverrideText(value)
              if (isAnimating) {
                setIsAnimating(false)
                setAnimProgress(1)
              }
              trackDebouncedEvent('manual_rika', 'edit_manual_rika', { source: 'textarea' }, 1500)
            }}
            copied={copied}
            onCopyOttoman={handleCopyOttoman}
            showKeyboard={showKeyboard}
            onToggleKeyboard={() =>
              setShowKeyboard((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'virtual_keyboard', open: next })
                return next
              })
            }
            otaTextareaRef={otaTextareaRef}
            activeFontMeta={activeFontMeta}
            onKeyboardInsert={handleKeyboardInsert}
            onKeyboardBackspace={handleKeyboardBackspace}
            onOpenPresets={() => {
              setIsPresetsOpen(true)
              trackEvent('open_presets_modal')
            }}
          />

          <TypographyCard
            isIstifOpen={isIstifOpen}
            onToggleOpen={() =>
              setIsIstifOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'istif', open: next })
                return next
              })
            }
            activeFontMeta={activeFontMeta}
            fontId={fontId}
            onChangeFontId={(id) => {
              setFontId(id)
              trackEvent('change_font', { font_id: id })
            }}
            penNibMm={penNibMm}
            onChangePenNibMm={(val) => {
              setPenNibMm(val)
              trackDebouncedEvent('typo_nib', 'adjust_typography', { control: 'pen_nib', value: val }, 1000)
            }}
            lineHeight={lineHeight}
            onChangeLineHeight={(val) => {
              setLineHeight(val)
              trackDebouncedEvent('typo_lh', 'adjust_typography', { control: 'line_height', value: val }, 1000)
            }}
            wordSpacing={wordSpacing}
            onChangeWordSpacing={(val) => {
              setWordSpacing(val)
              trackDebouncedEvent('typo_ws', 'adjust_typography', { control: 'word_spacing', value: val }, 1000)
            }}
            textAlign={textAlign}
            onChangeTextAlign={(align) => {
              setTextAlign(align)
              trackEvent('change_text_align', { align })
            }}
            autoWrap={autoWrap}
            onToggleAutoWrap={(checked) => {
              setAutoWrap(checked)
              trackEvent('toggle_auto_wrap', { enabled: checked })
            }}
          />

          <AppearanceCards
            isPaperOpen={isPaperOpen}
            onTogglePaperOpen={() =>
              setIsPaperOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'paper', open: next })
                return next
              })
            }
            paperStyle={paperStyle}
            activePaperMeta={activePaperMeta}
            paperColor={paperColor}
            activePaperColorMeta={activePaperColorMeta}
            customImageName={customImageName}
            customImageInputRef={customImageInputRef}
            onCustomImageChange={handleCustomImageChange}
            onSelectPaper={(id) => handleSelectPaper(id, true)}
            onRemoveCustomImage={handleRemoveCustomImage}
            onSelectPaperColor={handleSelectPaperColor}
            textureIntensity={textureIntensity}
            onChangeTextureIntensity={(val) => {
              setTextureIntensity(val)
              trackDebouncedEvent(
                'paper_intensity',
                'adjust_texture_intensity',
                { paper: paperStyle, intensity: Number(val.toFixed(2)) },
                1000
              )
            }}
            isInkOpen={isInkOpen}
            onToggleInkOpen={() =>
              setIsInkOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'ink', open: next })
                return next
              })
            }
            inkColor={inkColor}
            activeInkMeta={activeInkMeta}
            onChangeInkColor={(color) => {
              setInkColor(color)
              trackDebouncedEvent('ink_color', 'select_ink_color', { color }, 800)
            }}
            isFrameOpen={isFrameOpen}
            onToggleFrameOpen={() =>
              setIsFrameOpen((v) => {
                const next = !v
                trackEvent('toggle_panel', { panel: 'frame', open: next })
                return next
              })
            }
            showFrame={showFrame}
            onToggleShowFrame={(checked) => {
              setShowFrame(checked)
              trackEvent('toggle_frame', { enabled: checked })
            }}
            frameStyle={frameStyle}
            activeFrameMeta={activeFrameMeta}
            onSelectFrameStyle={(id) => {
              setFrameStyle(id)
              if (!showFrame) setShowFrame(true)
              trackEvent('select_frame_style', { frame_style: id })
            }}
            frameColor={frameColor}
            onSelectFrameColor={(color) => {
              setFrameColor(color)
              if (!showFrame) setShowFrame(true)
              trackDebouncedEvent('frame_color', 'select_frame_color', { color }, 800)
            }}
          />
        </section>
      </main>

      <TooltipLayer />

      <AtelierFooter
        onOpenOpenSource={() => {
          setAboutModalView('opensource')
          trackEvent('open_opensource_credits', { location: 'footer' })
        }}
      />

      <Suspense fallback={null}>
        {isPresetsOpen && (
          <PresetsModal
            isOpen={isPresetsOpen}
            activeInput={sourceText}
            onClose={() => setIsPresetsOpen(false)}
            onSelect={handleSelectPreset}
          />
        )}

        {isSettingsOpen && (
          <SettingsModal
            settings={atelierSettings}
            onChangeSettings={updateAtelierSettings}
            onReset={() => {
              handleResetAtelier()
              setIsSettingsOpen(false)
            }}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}

        {aboutModalView !== null && (
          <AboutModal
            isOpen
            initialView={aboutModalView}
            onClose={() => setAboutModalView(null)}
          />
        )}
      </Suspense>
    </div>
  )
}

export default App
