/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  Feather,
  FileImage,
  FileText,
  FileType2,
  Film,
  Frame,
  History,
  ImagePlus,
  Info,
  Keyboard,
  Layers,
  Link2,
  Mail,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Sliders,
  Trash2,
  Palette,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Eye,
  X,
} from 'lucide-react'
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
  FRAME_COLOR_PRESETS,
  FRAME_STYLES,
  getTurkishSubtitleSpec,
  hasCustomPaperImage,
  INK_PRESETS,
  isHexColorDark,
  PAPER_COLOR_PRESETS,
  PAPER_STYLES,
  renderFrameSwatchToCanvas,
  renderPaperToCanvas,
  setCustomPaperColor,
  setCustomPaperImageFile,
  subscribePaperTextures,
  TURKISH_SUBTITLE_COLOR_PRESETS,
  TURKISH_SUBTITLE_SIZE_OPTIONS,
  type FrameStyleId,
  type PaperStyle,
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
import {
  buildShareableDesignUrl,
  parseDesignFromLocation,
  sanitizeLevhaSnapshot,
} from './lib/shareLink'
import {
  buildHistoryTitle,
  computeSnapshotSignature,
  createLevhaThumbnail,
  loadLevhaHistory,
  MAX_HISTORY_ITEMS,
  saveLevhaHistory,
  upsertLevhaHistory,
  type LevhaHistoryItem,
  type LevhaSnapshot,
} from './lib/history'
import { getAnimationDurationSec } from './lib/penMotion'
import { CalligraphyStage } from './components/CalligraphyStage'
import { VirtualKeyboard } from './components/VirtualKeyboard'
import { RikaBrand } from './components/RikaLogo'
import { trackEvent } from './lib/analytics'
import type { AtelierWebMcpBridge } from './lib/webMcp'

const PresetsModal = lazy(() =>
  import('./components/PresetsModal').then((m) => ({ default: m.PresetsModal }))
)
const AboutModal = lazy(() =>
  import('./components/AboutModal').then((m) => ({ default: m.AboutModal }))
)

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

function getPresetShapeClass(id: CanvasPresetId): string {
  switch (id) {
    case 'square-1x1':
      return 'w-3 h-3'
    case 'post-4x5':
    case 'pinterest-2x3':
      return 'w-2.5 h-3.5'
    case 'reels-9x16':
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

const STORAGE_KEY = 'rika_atelier_state_v1'
const DEFAULT_SOURCE_TEXT = 'Gönülden gönüle yol vardır,\nsana selam olsun dost.'
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

interface PersistedAtelierState {
  sourceText: string
  manualOverrideText: string | null
  langMode: InputLanguageMode
  removeHarakat: boolean
  showTurkishSubtitle: boolean
  turkishSubtitleColor: string
  turkishSubtitleSize: TurkishSubtitleSize
  turkishSubtitleSingleLine: boolean
  canvasPreset: CanvasPresetId
  penNibMm: number
  lineHeight: number
  wordSpacing: number
  fontId: RikaFontId
  textAlign: TextAlignOption
  autoWrap: boolean
  paperStyle: PaperStyleId
  paperColor: string
  textureIntensity: number
  showFrame: boolean
  frameStyle: FrameStyleId
  frameColor: string
  inkColor: string
  animSpeed: number
  showGhostGuide: boolean
  isInputOpen: boolean
  isRikaEditorOpen: boolean
  isIstifOpen: boolean
  isPaperOpen: boolean
  isInkOpen: boolean
  isFrameOpen: boolean
  showKeyboard: boolean
}

const DEFAULT_ATELIER_STATE: PersistedAtelierState = {
  sourceText: DEFAULT_SOURCE_TEXT,
  manualOverrideText: null,
  langMode: 'auto',
  removeHarakat: false,
  showTurkishSubtitle: false,
  turkishSubtitleColor: '#4a3a28',
  turkishSubtitleSize: 'medium',
  turkishSubtitleSingleLine: false,
  canvasPreset: 'auto',
  penNibMm: 2.5,
  lineHeight: 1.72,
  wordSpacing: 0.15,
  fontId: 'aref-regular',
  textAlign: 'center',
  autoWrap: true,
  paperStyle: 'aharli',
  paperColor: '#f7f1e3',
  textureIntensity: 1,
  showFrame: true,
  frameStyle: 'klasik',
  frameColor: '#9a7432',
  inkColor: '#181310',
  animSpeed: 1,
  showGhostGuide: false,
  isInputOpen: true,
  isRikaEditorOpen: false,
  isIstifOpen: false,
  isPaperOpen: true,
  isInkOpen: true,
  isFrameOpen: true,
  showKeyboard: true,
}

function loadPersistedState(): { state: PersistedAtelierState; hasUrlDesign: boolean } {
  if (typeof window === 'undefined') return { state: DEFAULT_ATELIER_STATE, hasUrlDesign: false }
  let persisted: PersistedAtelierState = DEFAULT_ATELIER_STATE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAtelierState>
      if (parsed && typeof parsed === 'object') {
        const sanitizedSnapshot = sanitizeLevhaSnapshot(parsed, DEFAULT_ATELIER_STATE)
        const validSpeeds = [0.5, 1, 2]
        persisted = {
          ...DEFAULT_ATELIER_STATE,
          ...sanitizedSnapshot,
          animSpeed: validSpeeds.includes(parsed.animSpeed as number)
            ? (parsed.animSpeed as number)
            : DEFAULT_ATELIER_STATE.animSpeed,
          showGhostGuide:
            typeof parsed.showGhostGuide === 'boolean'
              ? parsed.showGhostGuide
              : DEFAULT_ATELIER_STATE.showGhostGuide,
          isInputOpen:
            typeof parsed.isInputOpen === 'boolean'
              ? parsed.isInputOpen
              : DEFAULT_ATELIER_STATE.isInputOpen,
          isRikaEditorOpen:
            typeof parsed.isRikaEditorOpen === 'boolean'
              ? parsed.isRikaEditorOpen
              : DEFAULT_ATELIER_STATE.isRikaEditorOpen,
          isIstifOpen:
            typeof parsed.isIstifOpen === 'boolean'
              ? parsed.isIstifOpen
              : DEFAULT_ATELIER_STATE.isIstifOpen,
          isPaperOpen:
            typeof parsed.isPaperOpen === 'boolean'
              ? parsed.isPaperOpen
              : DEFAULT_ATELIER_STATE.isPaperOpen,
          isInkOpen:
            typeof parsed.isInkOpen === 'boolean' ? parsed.isInkOpen : DEFAULT_ATELIER_STATE.isInkOpen,
          isFrameOpen:
            typeof parsed.isFrameOpen === 'boolean'
              ? parsed.isFrameOpen
              : DEFAULT_ATELIER_STATE.isFrameOpen,
          showKeyboard:
            typeof parsed.showKeyboard === 'boolean'
              ? parsed.showKeyboard
              : DEFAULT_ATELIER_STATE.showKeyboard,
        }
      }
    }
  } catch {
    persisted = DEFAULT_ATELIER_STATE
  }

  const urlDesign = parseDesignFromLocation(window.location, DEFAULT_ATELIER_STATE)
  if (urlDesign) {
    return { state: { ...persisted, ...urlDesign }, hasUrlDesign: true }
  }

  return { state: persisted, hasUrlDesign: false }
}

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
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false)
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
  const [exportingFormat, setExportingFormat] = useState<string | null>(null)
  const [isSharing, setIsSharing] = useState<boolean>(false)
  const [shareNotice, setShareNotice] = useState<string | null>(null)
  const [readyVideoShare, setReadyVideoShare] = useState<{
    blob: Blob
    file: File
    filename: string
  } | null>(null)
  const [videoProgress, setVideoProgress] = useState<number | null>(null)
  const [videoError, setVideoError] = useState<string | null>(null)
  const [openToolbarMenu, setOpenToolbarMenu] = useState<'preset' | 'share' | 'export' | null>(null)
  const [historyItems, setHistoryItems] = useState<LevhaHistoryItem[]>(loadLevhaHistory)
  const [historyScrollState, setHistoryScrollState] = useState<{
    canScrollLeft: boolean
    canScrollRight: boolean
  }>({ canScrollLeft: false, canScrollRight: false })
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null)

  const toolbarRef = useRef<HTMLDivElement | null>(null)
  const historyStripRef = useRef<HTMLDivElement | null>(null)
  const customImageInputRef = useRef<HTMLInputElement | null>(null)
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
  }, [historyItems.length, updateHistoryScrollState])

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
    await installPromptEvent.userChoice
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
        isInputOpen,
        isRikaEditorOpen,
        isIstifOpen,
        isPaperOpen,
        isInkOpen,
        isFrameOpen,
        showKeyboard,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Gizli sekme veya kota sınırında sessizce devam et
    }
  }, [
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
    if (!sourceText.trim()) {
      setSourceText(DEFAULT_ATELIER_STATE.sourceText)
      setManualOverrideText(null)
    }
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

  // Geçmişi yerel tarayıcı deposuna kaydet
  useEffect(() => {
    saveLevhaHistory(historyItems)
  }, [historyItems])

  const recordCurrentToHistory = useCallback(
    (coalesceSameText = true) => {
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
      // İlk yüklemedeki başlangıç durumunu otomatik kaydetme; ilk değişiklikte kaydet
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

  const handleRestoreHistoryItem = (item: LevhaHistoryItem) => {
    applySnapshot(item.snapshot)
  }

  const handleDeleteHistoryItem = (id: string) => {
    setHistoryItems((prev) => prev.filter((it) => it.id !== id))
  }

  const handleClearHistory = () => {
    setHistoryItems([])
  }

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
    if (animProgress >= 0.99) {
      setAnimProgress(0)
    }
    lastFrameTimeRef.current = null
    setIsAnimating(true)
    trackEvent('play_animation', { speed: animSpeed })
  }, [animProgress, animSpeed, shapedDoc.glyphs.length, recordCurrentToHistory])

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

  const handleSelectPaper = (styleId: PaperStyleId) => {
    if (styleId === 'ozel-gorsel' && !customImageName) {
      customImageInputRef.current?.click()
      return
    }
    setPaperStyle(styleId)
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
    if (paperStyle !== 'duz-renk') {
      setPaperStyle('duz-renk')
    }
    const isDark = isHexColorDark(hex)
    applyContrastForBackground(isDark, isDark ? '#e7c675' : '#181310')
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
    if (paperStyle === 'ozel-gorsel') {
      handleSelectPaper('aharli')
    }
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

  const handleExport = async (fmt: 'png' | 'svg' | 'pdf') => {
    if (shapedDoc.glyphs.length === 0) return
    recordCurrentToHistory()
    // Animasyon yarıdaysa tam levhayı dışa aktar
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
          await navigator.share({
            files: [file],
            title: shareTitle,
            text: shareText,
          })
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
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: designUrl,
        })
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
  }, [currentSnapshotSignature, animSpeed, showGhostGuide])

  const shareVideoTarget = async (target: { blob: Blob; file: File; filename: string }) => {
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
        onProgress: setVideoProgress,
        filenameBase: config.filenameBase,
      })

      const filename = `${config.filenameBase || 'rika-hat-levhasi'}.mp4`
      const file = new File([blob], filename, { type: 'video/mp4' })
      const target = { blob, file, filename }

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        try {
          await shareVideoTarget(target)
          return
        } catch (shareErr) {
          if (shareErr instanceof DOMException && shareErr.name === 'AbortError') return
          // Video üretimi sırasında tarayıcı user-gesture süresi dolduysa hazır paylaşım çubuğu aç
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
        onProgress: setVideoProgress,
        filenameBase: config.filenameBase,
      })
      trackEvent('export_video', { paper: paperStyle, preset: canvasPreset, speed: animSpeed })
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
      if (patch.showTurkishSubtitle !== undefined) {
        setShowTurkishSubtitle(patch.showTurkishSubtitle)
      }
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

  // WebMCP destekleyen tarayıcılarda (navigator.modelContext / document.modelContext) ajan araçlarını kaydet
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
      .catch(() => {
        // Desteklemeyen ortamlarda sessizce geç
      })

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-[#161310] text-[#f3ece1]">
      {/* Üst Başlık Çubuğu */}
      <header className="border-b border-[#2e2720] bg-[#1b1713]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1520px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <RikaBrand asHeading />

          {/* Örnekler, Yükleme & Destek Butonları */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="/ornekler"
              title="Hazır örnek levhalar galerisini aç"
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <FileImage className="w-4 h-4 text-[#c69c53] shrink-0" />
              <span>Örnekler</span>
            </a>
            {installPromptEvent && (
              <button
                type="button"
                onClick={handleInstallPwa}
                title="Uygulamayı Cihaza Yükle"
                aria-label="Uygulamayı Cihaza Yükle"
                className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] hover:border-[#c69c53]/50 text-[#ede2cf] font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4 text-[#c69c53] shrink-0" />
                <span className="hidden sm:inline">Uygulamayı Cihaza Yükle</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              title="Uygulama hakkında ve destek"
              className="inline-flex h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#c69c53]/12 hover:bg-[#c69c53]/22 border border-[#c69c53]/45 hover:border-[#c69c53] text-[#f3dfb4] font-medium text-xs sm:text-sm items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Info className="w-4 h-4 text-[#dfa950] shrink-0" />
              <span>Hakkında</span>
            </button>
          </div>
        </div>
      </header>

      {/* Ana Çalışma Alanı */}
      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SOL PANEL: Sabit (Sticky) Canlı Rik'a Levhası & Kamış Kalem Animasyonu */}
        <section className="lg:col-span-7 lg:sticky lg:top-22 space-y-2.5">
          {/* Levha Boyutu & Dışa Aktarma Araç Çubuğu */}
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
                onClick={() =>
                  setOpenToolbarMenu((prev) => (prev === 'preset' ? null : 'preset'))
                }
                title={activeCanvasPreset.subtitle}
                className={`h-9 px-2.5 sm:px-3 rounded-xl border text-xs sm:text-sm inline-flex items-center gap-2 max-w-full cursor-pointer transition-colors ${
                  openToolbarMenu === 'preset'
                    ? 'bg-[#2a231b] border-[#c69c53] text-[#f7e5bd]'
                    : 'bg-[#161310] border-[#2d261f] hover:border-[#493e33] text-[#ede2cf]'
                }`}
              >
                <span
                  className={`inline-block rounded-[2px] border border-[#c69c53] shrink-0 ${getPresetShapeClass(activeCanvasPreset.id)}`}
                />
                <span className="font-medium truncate">{activeCanvasPreset.name}</span>
                <span className="hidden sm:inline text-[11px] px-1.5 py-0.5 rounded-md bg-[#262019] text-[#d6be8e] font-medium shrink-0">
                  {activeCanvasPreset.shortRatio}
                </span>
                <span className="hidden sm:inline text-[11px] tabular-nums text-[#a89a85] shrink-0">
                  {shapedDoc.width}×{shapedDoc.height}px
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
                          setCanvasPreset(preset.id)
                          setOpenToolbarMenu(null)
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-start gap-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#c69c53]/18 text-[#f7e5bd]'
                            : 'hover:bg-[#262019] text-[#e8dac2]'
                        }`}
                      >
                        <span className="mt-1 w-4 flex items-center justify-center shrink-0">
                          <span
                            className={`inline-block rounded-[2px] border ${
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

            {/* Sağ: Ayarları Sıfırla, Paylaş & Birleşik İndir Dropdown */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetAtelier}
                title="Boyut, istif, kağıt, mürekkep ve cetvel ayarlarını varsayılana döndür"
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
                  onClick={() =>
                    setOpenToolbarMenu((prev) => (prev === 'share' ? null : 'share'))
                  }
                  disabled={
                    !shaperReady ||
                    shapedDoc.glyphs.length === 0 ||
                    videoProgress !== null ||
                    exportingFormat !== null ||
                    isSharing
                  }
                  title="Görsel, video veya düzenlenebilir tasarım bağlantısı paylaş"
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
                      onClick={handleShareImage}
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
                      onClick={handleShareVideo}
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
                      onClick={handleShareDesignLink}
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
                  </div>
                )}
              </div>

              <div className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openToolbarMenu === 'export'}
                disabled={
                  !shaperReady ||
                  shapedDoc.glyphs.length === 0 ||
                  videoProgress !== null ||
                  exportingFormat !== null ||
                  isSharing
                }
                onClick={() =>
                  setOpenToolbarMenu((prev) => (prev === 'export' ? null : 'export'))
                }
                title="Levhayı PNG, SVG, PDF veya MP4 Video olarak indir"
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
                        desc: `${shapedDoc.width * activeCanvasPreset.pngScale}×${shapedDoc.height * activeCanvasPreset.pngScale}px yüksek çözünürlük`,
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
                          setOpenToolbarMenu(null)
                          handleExport(item.id)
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
                      setOpenToolbarMenu(null)
                      handleExportVideo()
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#c69c53]/12 text-[#f3dfb4] flex items-start gap-2.5 cursor-pointer transition-colors"
                  >
                    <Film className="w-4 h-4 text-[#dab368] mt-0.5 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">Video (MP4)</span>
                      <span className="block text-[11px] text-[#a89a85] leading-snug mt-0.5">
                        {shapedDoc.width}×{shapedDoc.height}px yazılış animasyonu ({animSpeed}x)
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
                  onClick={() => {
                    void shareVideoTarget(readyVideoShare).catch((err) => {
                      if (err instanceof DOMException && err.name === 'AbortError') return
                      console.error(err)
                      setVideoError(err instanceof Error ? err.message : 'Video paylaşılamadı.')
                    })
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#c69c53] hover:bg-[#d4ab63] text-[#181310] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Şimdi Paylaş</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerDownload(readyVideoShare.blob, readyVideoShare.filename)
                    setReadyVideoShare(null)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#161310] hover:bg-[#2c251d] border border-[#3d3328] text-[#e7d9c3] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#c69c53]" />
                  <span>İndir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadyVideoShare(null)}
                  aria-label="Kapat"
                  className="p-1 rounded-lg text-[#9b8d79] hover:text-[#f3ece1] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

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
                aria-label="Yazılış animasyonu ilerlemesi"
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

          {videoError && (
            <p className="text-[11px] text-red-300 bg-red-950/40 border border-red-800/50 rounded-xl px-3 py-2">
              {videoError}
            </p>
          )}

          {/* Son Levhalar (Yerel Geçmiş - Maksimum 10 Levha) */}
          <div className="rounded-2xl bg-[#1a1612] border border-[#2d261f] px-3 sm:px-3.5 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#cbbba2] min-w-0">
                <History className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
                <span className="font-semibold truncate">Son Levhalar</span>
                <span className="text-[11px] tabular-nums text-[#8f806c]">
                  ({historyItems.length}/{MAX_HISTORY_ITEMS})
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => recordCurrentToHistory(false)}
                  disabled={!shaperReady || shapedDoc.glyphs.length === 0}
                  title="Mevcut levhayı şimdi geçmişe kaydet"
                  className="h-7 px-2 rounded-lg bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/50 disabled:opacity-40 text-[11px] text-[#e5d8c3] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3 h-3 text-[#c69c53]" />
                  <span>Kaydet</span>
                </button>

                {historyItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    title="Tüm geçmişi temizle"
                    aria-label="Tüm geçmişi temizle"
                    className="h-7 px-2 rounded-lg bg-[#241f19] hover:bg-red-950/40 border border-[#382f26] hover:border-red-800/50 text-[11px] text-[#a89a85] hover:text-red-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Temizle</span>
                  </button>
                )}
              </div>
            </div>

            {historyItems.length === 0 ? (
              <p className="text-[11px] text-[#a69781]">
                Düzenlediğiniz, yazdırdığınız veya indirdiğiniz son {MAX_HISTORY_ITEMS} levha yalnızca bu cihazda saklanır.
              </p>
            ) : (
              <div className="flex items-stretch gap-1.5">
                {(historyScrollState.canScrollLeft || historyScrollState.canScrollRight) && (
                  <button
                    type="button"
                    onClick={() => scrollHistoryStrip(-1)}
                    disabled={!historyScrollState.canScrollLeft}
                    title="Önceki levhalar"
                    aria-label="Önceki levhalar"
                    className="w-7 self-stretch rounded-xl bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/60 disabled:opacity-25 disabled:pointer-events-none text-[#e5d8c3] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#c69c53]" />
                  </button>
                )}

                <div
                  ref={historyStripRef}
                  onScroll={updateHistoryScrollState}
                  className="flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto scroll-smooth no-scrollbar"
                >
                  {historyItems.map((item) => {
                    const isActive = item.signature === currentSnapshotSignature
                    const timeStr = new Date(item.updatedAt).toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                    return (
                      <div
                        key={item.id}
                        className={`group relative w-[144px] shrink-0 rounded-xl border transition-all overflow-hidden ${
                          isActive
                            ? 'border-[#c69c53] bg-[#c69c53]/12'
                            : 'border-[#322a22] bg-[#14110e] hover:border-[#57493a]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleRestoreHistoryItem(item)}
                          title={`${item.title} (${timeStr}) — geri yüklemek için tıklayın`}
                          className="w-full text-left cursor-pointer block"
                        >
                          <div className="h-14 w-full bg-[#100e0c] flex items-center justify-center overflow-hidden border-b border-[#262019]">
                            {item.thumbnail ? (
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] text-[#a69781]">Önizleme</span>
                            )}
                          </div>
                          <div className="px-2 py-1.5">
                            <span className="block text-[11px] font-medium text-[#ede2cf] truncate">
                              {item.title}
                            </span>
                            <span className="block text-[10px] tabular-nums text-[#8f806c] mt-0.5">
                              {timeStr}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteHistoryItem(item.id)}
                          title="Bu levhayı geçmişten sil"
                          aria-label="Bu levhayı geçmişten sil"
                          className="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/65 hover:bg-red-950/90 border border-white/10 text-[#d8cbb6] hover:text-red-200 flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )
                  })}
                </div>

                {(historyScrollState.canScrollLeft || historyScrollState.canScrollRight) && (
                  <button
                    type="button"
                    onClick={() => scrollHistoryStrip(1)}
                    disabled={!historyScrollState.canScrollRight}
                    title="Sonraki levhalar"
                    aria-label="Sonraki levhalar"
                    className="w-7 self-stretch rounded-xl bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/60 disabled:opacity-25 disabled:pointer-events-none text-[#e5d8c3] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 text-[#c69c53]" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* SAĞ PANEL: Metin Girişi, Harf Müdahalesi, İstif & Kağıt/Mürekkep Ayarları */}
        <section className="lg:col-span-5 space-y-4">
          {/* Kaynak Metin & Harf Müdahalesi (Birleşik Accordion Kartı - Varsayılan Açık) */}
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
                  Metin Girişi &amp; Harf Müdahalesi
                </span>
                {manualOverrideText !== null && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 shrink-0">
                    Elle düzenlendi
                  </span>
                )}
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
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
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

                    {(langMode !== 'direct-arabic' || Boolean(matchedArabicPresetReading)) && (
                      <label
                        className={`inline-flex items-center gap-1.5 select-none ${
                          canShowTurkishSubtitle ? 'cursor-pointer text-[#d6c5ab]' : 'cursor-not-allowed opacity-50'
                        }`}
                        title={
                          isArabicPresetReadingMode
                            ? 'Seçili Arapça örneğin Türkçe yazılışını / okunuşunu hat levhasının altına ekle'
                            : canShowTurkishSubtitle
                              ? 'Türkçe kaynak metni hat levhasının altına ekle'
                              : 'Bu seçenek Türkçe metin veya hazır Arapça örnek seçildiğinde etkinleşir'
                        }
                      >
                        <input
                          type="checkbox"
                          checked={showTurkishSubtitle}
                          disabled={!canShowTurkishSubtitle}
                          onChange={(e) => setShowTurkishSubtitle(e.target.checked)}
                          className="accent-[#c69c53] rounded"
                        />
                        <span>Altına Türkçesini Ekle</span>
                        {isArabicPresetReadingMode && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#c69c53]/15 text-[#e4c686] border border-[#c69c53]/30 leading-none">
                            Okunuş
                          </span>
                        )}
                      </label>
                    )}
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

                {canShowTurkishSubtitle && showTurkishSubtitle && (
                  <div className="rounded-xl bg-[#16130f] border border-[#2c251d] px-3 py-2.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-medium text-[#d6c5ab]">
                          Türkçe Yazı Rengi
                        </span>
                        <span className="text-[11px] text-[#8f806c] truncate">
                          {TURKISH_SUBTITLE_COLOR_PRESETS.find(
                            (c) => c.color.toLowerCase() === turkishSubtitleColor.toLowerCase()
                          )?.name ?? turkishSubtitleColor.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {TURKISH_SUBTITLE_COLOR_PRESETS.map((preset) => {
                          const active =
                            turkishSubtitleColor.toLowerCase() === preset.color.toLowerCase()
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              title={preset.name}
                              aria-label={`Türkçe yazı rengi: ${preset.name}`}
                              onClick={() => setTurkishSubtitleColor(preset.color)}
                              className={`w-6 h-6 rounded-full border transition-all cursor-pointer ${
                                active
                                  ? 'border-[#e5c99b] ring-2 ring-[#c69c53]/40 scale-110'
                                  : 'border-[#4a3e31] hover:border-[#c69c53]/70'
                              }`}
                              style={{ backgroundColor: preset.color }}
                            />
                          )
                        })}

                        <label
                          title="Özel Türkçe yazı rengi seç"
                          className="inline-flex items-center gap-1 px-2 h-6 rounded-full bg-[#241f19] border border-[#3a3127] hover:border-[#c69c53]/70 text-[11px] text-[#cbbba2] cursor-pointer select-none"
                        >
                          <input
                            type="color"
                            value={turkishSubtitleColor}
                            onChange={(e) => setTurkishSubtitleColor(e.target.value)}
                            aria-label="Özel Türkçe yazı rengi seç"
                            className="w-3.5 h-3.5 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                          />
                          <span>Özel</span>
                        </label>
                      </div>
                    </div>

                    <div
                      className={`pt-2 border-t border-[#241f19] flex flex-wrap items-center justify-between gap-2 transition-opacity ${
                        turkishSubtitleSingleLine ? 'opacity-50' : ''
                      }`}
                      title={
                        turkishSubtitleSingleLine
                          ? 'Ekrana / tek satıra sığdır işaretliyken boyut otomatik ayarlanır'
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-medium text-[#d6c5ab]">
                          Türkçe Yazı Boyutu
                        </span>
                        {turkishSubtitleSingleLine && (
                          <span className="text-[10px] text-[#8f806c]">Otomatik</span>
                        )}
                      </div>
                      <div className="inline-flex items-center rounded-lg bg-[#201b16] border border-[#322a22] p-0.5 gap-0.5">
                        {TURKISH_SUBTITLE_SIZE_OPTIONS.map((opt) => {
                          const active =
                            !turkishSubtitleSingleLine && turkishSubtitleSize === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={turkishSubtitleSingleLine}
                              onClick={() => setTurkishSubtitleSize(opt.id)}
                              aria-pressed={active}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                turkishSubtitleSingleLine
                                  ? 'cursor-not-allowed text-[#7f705d]'
                                  : active
                                    ? 'bg-[#c69c53] text-[#181310] cursor-pointer'
                                    : 'text-[#cbbba2] hover:text-[#f2dfc0] cursor-pointer'
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#241f19] flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-[11px] text-[#cbbba2] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={turkishSubtitleSingleLine}
                          onChange={(e) => setTurkishSubtitleSingleLine(e.target.checked)}
                          className="accent-[#c69c53] rounded"
                        />
                        <span>Ekrana / tek satıra sığdır</span>
                      </label>
                      <span className="text-[10px] text-[#7f705d] hidden sm:inline">
                        Satırları birleştirir
                      </span>
                    </div>
                  </div>
                )}

                {/* Osmanlıca İmlâ Rehberi (Neden Böyle Yazıldı?) */}
                {wordExplanations.length > 0 && (
                  <div className="pt-3 border-t border-[#2c251d] space-y-2.5">
                    <button
                      type="button"
                      aria-expanded={isSpellingGuideOpen}
                      onClick={() => setIsSpellingGuideOpen((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 text-left text-xs font-medium text-[#d6c5ab] hover:text-[#f3dfb4] transition-colors cursor-pointer select-none"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Info className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
                        <span className="truncate">Neden Böyle Yazıldı? (İmlâ Rehberi)</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#272018] border border-[#3a3025] text-[#c8b69b] shrink-0">
                          {wordExplanations.length} kelime
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                          isSpellingGuideOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#8f806c]'
                        }`}
                      />
                    </button>

                    {isSpellingGuideOpen && activeExplanation && (
                      <div className="rounded-xl bg-[#15120f] border border-[#2d261f] p-3 space-y-2.5">
                        {manualOverrideText !== null && (
                          <p className="text-[11px] text-amber-300/90">
                            Not: El ile düzenleme açık; çözümleme otomatik Osmanlıca imlâ çıktısı içindir.
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {wordExplanations.map((item) => {
                            const selected = item.id === activeExplanation.id
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedWordId(item.id)}
                                className={`px-2 py-1 rounded-lg border text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#c69c53]/20 border-[#c69c53] text-[#f7e7c4]'
                                    : 'bg-[#1c1713] border-[#302820] text-[#cbbba2] hover:border-[#63513a]'
                                }`}
                              >
                                <span className="font-medium">{item.source}</span>
                                <span className="text-[#7e6f5c]">→</span>
                                <span
                                  dir="rtl"
                                  className="font-rika text-base leading-none text-[#e9c983]"
                                >
                                  {item.ottoman}
                                </span>
                              </button>
                            )
                          })}
                        </div>

                        <div className="pt-2 border-t border-[#26201a] space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-semibold text-[#f3e6cf]">
                                {activeExplanation.source}
                              </span>
                              <span className="text-[#8f806c]">→</span>
                              <span
                                dir="rtl"
                                className="text-xl leading-normal font-rika text-[#e9c983]"
                              >
                                {activeExplanation.ottoman}
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#c69c53]/15 border border-[#c69c53]/35 text-[#e9c983]">
                              {activeExplanation.methodLabel}
                            </span>
                          </div>

                          {activeExplanation.breakdown && (
                            <p className="text-[11px] text-[#cbbba2] bg-[#1b1713] border border-[#2a231c] rounded-lg px-2.5 py-1.5">
                              Kök &amp; Ek:{' '}
                              <span className="text-[#f3e6cf] font-medium">
                                {activeExplanation.breakdown.stemSource}
                              </span>{' '}
                              (
                              <span dir="rtl" className="font-rika text-sm text-[#e9c983]">
                                {activeExplanation.breakdown.stemOttoman}
                              </span>
                              ) +{' '}
                              <span className="text-[#f3e6cf] font-medium">
                                {activeExplanation.breakdown.suffixSource}
                              </span>{' '}
                              (
                              <span dir="rtl" className="font-rika text-sm text-[#e9c983]">
                                {activeExplanation.breakdown.suffixOttoman}
                              </span>
                              )
                            </p>
                          )}

                          <ul className="space-y-1 pl-4 list-disc text-[11px] text-[#b4a58f]">
                            {activeExplanation.rules.map((rule, idx) => (
                              <li key={idx}>{rule}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Kart İçi Harf Müdahalesi & Sanal Klavye Toggle Bölümü */}
                <div className="pt-3 border-t border-[#2c251d] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-expanded={isRikaEditorOpen}
                      onClick={() => setIsRikaEditorOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d6c5ab] hover:text-[#f3dfb4] transition-colors cursor-pointer select-none"
                    >
                      <Feather className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
                      <span>Harf Müdahalesi &amp; Klavye</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isRikaEditorOpen ? 'rotate-180 text-[#c69c53]' : 'text-[#8f806c]'
                        }`}
                      />
                    </button>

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
                        title="Dönüştürülen Osmanlıca/Arapça metni kopyala"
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
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>

                      {isRikaEditorOpen && (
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
                      )}
                    </div>
                  </div>

                  {isRikaEditorOpen && (
                    <div className="space-y-3">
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
                    aria-label="Kalem ağzı kalınlığı"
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
                    aria-label="Satır aralığı"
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
                    aria-label="Kelime aralığı"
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
                <input
                  ref={customImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomImageChange}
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
                            onClick={() => handleSelectPaper(p.id)}
                            title={p.subtitle}
                            className="flex-1 min-w-0 px-2 py-1.5 text-left cursor-pointer flex items-center gap-2"
                          >
                            <PaperSwatch paper={p} />
                            <span className="text-xs font-medium truncate">{p.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveCustomImage}
                            title="Görseli kaldır"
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
                        onClick={() => handleSelectPaper(p.id)}
                        onMouseEnter={() => {
                          if (p.textureUrl) void ensurePaperTextureLoaded(p.id)
                        }}
                        onFocus={() => {
                          if (p.textureUrl) void ensurePaperTextureLoaded(p.id)
                        }}
                        title={p.subtitle}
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
                      <span>{activePaperColorMeta ? activePaperColorMeta.name : 'Özel Arka Plan Rengi'}</span>
                      <span className="font-mono text-[11px] uppercase">{paperColor}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {PAPER_COLOR_PRESETS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleSelectPaperColor(c.color)}
                          title={c.name}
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
                        title="Özel arka plan rengi seç"
                        className="h-7 px-2 rounded-lg border border-[#383027] bg-[#25201a] text-[11px] text-[#cbbca6] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#c69c53]"
                      >
                        <input
                          type="color"
                          value={paperColor}
                          onChange={(e) => handleSelectPaperColor(e.target.value)}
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
                        onChange={(e) => setTextureIntensity(Number(e.target.value))}
                        className="w-full accent-[#c69c53] cursor-pointer"
                      />
                    </div>

                    {paperStyle === 'ozel-gorsel' && customImageName && (
                      <div className="pt-1.5 border-t border-[#262019] flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#9e8e78] truncate" title={customImageName}>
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

      <footer className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 pb-5">
        <div className="border-t border-[#2a231c] pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#a69781]">
          <div className="flex items-center gap-1.5">
            <a
              href="https://www.instagram.com/rikapp.tr"
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram — @rikapp.tr"
              aria-label="Instagram"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com/rikapp.tr/"
              target="_blank"
              rel="noopener noreferrer"
              title="Facebook — rikapp.tr"
              aria-label="Facebook"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <a
              href="https://pinterest.com/rikaapptr/"
              target="_blank"
              rel="noopener noreferrer"
              title="Pinterest — rikaapptr"
              aria-label="Pinterest"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9.5" />
                <path d="M8.5 20.5 11 11" />
                <path d="M10.5 14.5c.8.9 2.1 1.4 3.4 1.1 2.2-.5 3.4-2.8 3.1-5.1-.4-2.7-2.8-4.5-5.6-4.2-3 .3-5 2.7-4.5 5.4.2 1 .8 1.9 1.6 2.3" />
              </svg>
            </a>
            <a
              href="https://mustafagenc.com/iletisim"
              target="_blank"
              rel="noopener noreferrer"
              title="İletişim"
              aria-label="İletişim"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#b7a58d] hover:text-[#f2d8a0] hover:bg-[#262019] transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <span>
              © 2026{' '}
              <a
                href="https://mustafagenc.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#cbbba2] hover:text-[#f2d8a0] underline underline-offset-2 decoration-[#c69c53]/40 hover:decoration-[#c69c53] transition-colors"
              >
                Mustafa Genç
              </a>{' '}
              · Tüm hakları saklıdır ·{' '}
              <a
                href="/LICENSE.txt"
                target="_blank"
                rel="noopener noreferrer"
                title="PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir"
                className="underline underline-offset-2 decoration-[#7a6d5b]/50 hover:text-[#cbbba2] transition-colors"
              >
                Lisans
              </a>
            </span>
          </div>
        </div>
      </footer>

      <Suspense fallback={null}>
        {isPresetsOpen && (
          <PresetsModal
            isOpen={isPresetsOpen}
            activeInput={sourceText}
            onClose={() => setIsPresetsOpen(false)}
            onSelect={handleSelectPreset}
          />
        )}

        {isAboutOpen && (
          <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
        )}
      </Suspense>
    </div>
  )
}

export default App
