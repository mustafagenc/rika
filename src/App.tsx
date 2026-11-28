import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Eraser,
  Feather,
  FileImage,
  FileText,
  FileType2,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sliders,
  Palette,
  AlignCenter,
  AlignRight,
  Eye,
} from 'lucide-react'
import {
  convertToRikaScript,
  detectScript,
  type InputLanguageMode,
} from './lib/ottomanEngine'
import {
  initRikaShaper,
  RIKA_FONTS,
  shapeRikaText,
  type RikaFontId,
  type TextAlignOption,
} from './lib/rikaShaper'
import {
  INK_PRESETS,
  PAPER_STYLES,
  type PaperStyleId,
} from './lib/paperTextures'
import { SAMPLE_PRESETS } from './lib/presets'
import { exportAsPdf, exportAsPng, exportAsSvg } from './lib/exporter'
import { CalligraphyStage } from './components/CalligraphyStage'
import { VirtualKeyboard } from './components/VirtualKeyboard'

export function App() {
  // Giriş & İmlâ Durumu
  const [sourceText, setSourceText] = useState<string>(
    'Gönülden gönüle yol vardır,\nsana selam olsun dost.'
  )
  const [langMode, setLangMode] = useState<InputLanguageMode>('auto')
  const [removeHarakat, setRemoveHarakat] = useState<boolean>(false)
  const [useEasternDigits, setUseEasternDigits] = useState<boolean>(true)

  // Kullanıcının sanal klavye veya elle müdahale ettiği Osmanlıca/Arapça metin
  const [manualOverrideText, setManualOverrideText] = useState<string | null>(null)
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true)
  const [copied, setCopied] = useState<boolean>(false)

  // Hat & İstif Ayarları
  const [shaperReady, setShaperReady] = useState<boolean>(false)
  const [shaperError, setShaperError] = useState<string | null>(null)
  const [fontSize, setFontSize] = useState<number>(78)
  const [lineHeight, setLineHeight] = useState<number>(1.65)
  const [wordSpacing, setWordSpacing] = useState<number>(0.1)
  const [fontId, setFontId] = useState<RikaFontId>('rakkas')
  const [textAlign, setTextAlign] = useState<TextAlignOption>('center')
  const [autoWrap, setAutoWrap] = useState<boolean>(true)

  // Kağıt & Mürekkep Ayarları
  const [paperStyle, setPaperStyle] = useState<PaperStyleId>('aharli')
  const [showFrame, setShowFrame] = useState<boolean>(true)
  const [inkColor, setInkColor] = useState<string>('#181310')

  // Kalem Yazılış Animasyonu Durumu
  const [isAnimating, setIsAnimating] = useState<boolean>(false)
  const [animProgress, setAnimProgress] = useState<number>(1)
  const [animSpeed, setAnimSpeed] = useState<number>(1)
  const [showGhostGuide, setShowGhostGuide] = useState<boolean>(true)
  const [exportingFormat, setExportingFormat] = useState<string | null>(null)

  const otaTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)

  // HarfBuzz WASM ve Osmanlıca Rik'a fontlarını yükle
  useEffect(() => {
    initRikaShaper()
      .then(() => setShaperReady(true))
      .catch((err) => {
        console.error(err)
        setShaperError(err instanceof Error ? err.message : 'Font motoru başlatılamadı')
      })
  }, [])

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

  // HarfBuzz Vektör Rik'a Şekillendirme
  const shapedDoc = useMemo(() => {
    if (!shaperReady) {
      return {
        width: 900,
        height: 480,
        glyphs: [],
        totalWeight: 0,
        lineCount: 0,
      }
    }
    return shapeRikaText({
      text: finalRikaText,
      fontSize,
      lineHeight,
      wordSpacing,
      fontId,
      align: textAlign,
      autoWrap,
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
  ])

  const activeFontMeta = useMemo(
    () => RIKA_FONTS.find((f) => f.id === fontId) ?? RIKA_FONTS[0],
    [fontId]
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
  }, [animProgress, shapedDoc.glyphs.length])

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
      // Gece zeminine geçildiğinde koyu mürekkep kalmışsa altın varağa, açık zemine geçildiğinde altın kalmışsa is mürekkebine uyarla
      if (styleId === 'ebru-gece' && (inkColor === '#181310' || inkColor === '#1b1612')) {
        setInkColor(found.recommendedInk)
      } else if (styleId !== 'ebru-gece' && (inkColor === '#e5c16c' || inkColor === '#d4af53')) {
        setInkColor(found.recommendedInk)
      }
    }
  }

  const handleSelectPreset = (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setSourceText(preset.input)
    setLangMode('auto')
    setManualOverrideText(null)
    setIsAnimating(false)
    setAnimProgress(1)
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
        showFrame,
        inkColor,
        filenameBase: 'rika-hat-levhasi',
      }
      if (fmt === 'png') await exportAsPng(config, 3)
      else if (fmt === 'svg') exportAsSvg(config)
      else exportAsPdf(config)
    } finally {
      setTimeout(() => setExportingFormat(null), 350)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#161310] text-[#f3ece1]">
      {/* Üst Başlık Çubuğu */}
      <header className="border-b border-[#2e2720] bg-[#1b1713]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#d3ac63] to-[#8f6728] flex items-center justify-center shadow-lg shadow-[#c69c53]/15 text-[#181310]">
              <Feather className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display-serif text-2xl font-semibold tracking-wide text-[#f7eedc]">
                  Meşk
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#c69c53]/15 border border-[#c69c53]/35 text-[#e2c285] font-medium">
                  Rik&apos;a Hat Atölyesi
                </span>
              </div>
              <p className="text-xs text-[#9f917d] hidden sm:block">
                Türkçe (Osmanlıca İmlâ) &amp; Arapça Metinler İçin Vektörel Rik&apos;a Hattı
              </p>
            </div>
          </div>

          {/* Hızlı Örnek Seçici ve İndirme Butonları */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => handleExport('png')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              className="h-9 px-3 sm:px-3.5 rounded-lg bg-[#c69c53] hover:bg-[#d4ab63] disabled:opacity-40 text-[#181310] font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <FileImage className="w-4 h-4" />
              <span>PNG (3x HD)</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('svg')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              className="h-9 px-3 sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] disabled:opacity-40 text-[#ede2cf] font-medium text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileType2 className="w-4 h-4 text-[#c69c53]" />
              <span>Vektör SVG</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={!shaperReady || shapedDoc.glyphs.length === 0 || exportingFormat !== null}
              className="h-9 px-3 sm:px-3.5 rounded-lg bg-[#27221c] hover:bg-[#332c24] border border-[#42382e] disabled:opacity-40 text-[#ede2cf] font-medium text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#c69c53]" />
              <span>PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Ana Çalışma Alanı */}
      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SOL PANEL: Metin Girişi, Osmanlıca İmlâ Düzenleyici & Sanal Klavye */}
        <section className="lg:col-span-5 space-y-4">
          {/* Örnek İbareler */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#e8dac2]">
                <BookOpen className="w-4 h-4 text-[#c69c53]" />
                <span>Hazır Meşk &amp; Levha Örnekleri</span>
              </div>
              <span className="text-[11px] text-[#968773]">Tek tıkla yükle</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  title={preset.note}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                    sourceText === preset.input
                      ? 'bg-[#c69c53]/20 border-[#c69c53] text-[#f6e3ba]'
                      : 'bg-[#26211b] border-[#383027] text-[#cfc2ae] hover:border-[#594b3c] hover:text-[#f1e7d6]'
                  }`}
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>

          {/* Kaynak Metin (Türkçe veya Arapça) */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#c69c53]" />
                <label htmlFor="source-input" className="text-sm font-semibold text-[#e8dac2]">
                  1. Metin Girişi (Türkçe veya Arapça)
                </label>
              </div>

              {/* Dil Modu Seçici */}
              <div className="inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs">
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
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      langMode === val
                        ? 'bg-[#c69c53] text-[#181310] font-semibold'
                        : 'text-[#a89a85] hover:text-[#e8dac2]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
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

          {/* Osmanlıca / Arapça Harf Düzenleme Kutusu */}
          <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#e8dac2]">
                  2. Rik&apos;a Metni &amp; Harf Müdahalesi
                </span>
                {manualOverrideText !== null && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    Elle düzenlendi
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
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
        </section>

        {/* SAĞ PANEL: Canlı Rik'a Levhası, Kalem Animasyonu & Kağıt/Mürekkep Ayarları */}
        <section className="lg:col-span-7 space-y-4">
          {/* Canlı Rik'a Levha Önizleme */}
          <div className="space-y-3">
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
                showFrame={showFrame}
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
          </div>

          {/* Kağıt Dokusu, Mürekkep ve İstif Ayarları */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kağıt & Mürekkep Kartı */}
            <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#e8dac2]">
                  <Palette className="w-4 h-4 text-[#c69c53]" />
                  <span>Kağıt Dokusu &amp; Mürekkep</span>
                </div>

                {paperStyle !== 'seffaf' && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#b5a58d] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showFrame}
                      onChange={(e) => setShowFrame(e.target.checked)}
                      className="accent-[#c69c53]"
                    />
                    <span>Tezhip Cetveli</span>
                  </label>
                )}
              </div>

              {/* Kağıt Seçenekleri */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PAPER_STYLES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPaper(p.id)}
                    title={p.subtitle}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                      paperStyle === p.id
                        ? 'bg-[#c69c53]/15 border-[#c69c53] text-[#f7e5bd]'
                        : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md shrink-0 border border-black/25 ${
                        p.isTransparent ? 'checkerboard-bg' : ''
                      }`}
                      style={
                        p.isTransparent
                          ? undefined
                          : {
                              background: `linear-gradient(135deg, ${p.baseColor}, ${p.secondaryColor})`,
                            }
                      }
                    />
                    <span className="text-xs font-medium truncate">{p.name}</span>
                  </button>
                ))}
              </div>

              {/* Mürekkep Seçenekleri */}
              <div className="space-y-2 pt-1 border-t border-[#2c251d]">
                <div className="flex items-center justify-between text-xs text-[#a89a85]">
                  <span>Mürekkep Rengi</span>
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
            </div>

            {/* Kalem Kalınlığı, Boyut ve İstif Kartı */}
            <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#e8dac2]">
                  <Sliders className="w-4 h-4 text-[#c69c53]" />
                  <span>Rik&apos;a Yazı Tipi &amp; İstif Ayarları</span>
                </div>
              </div>

              {/* 4 Farklı Rik'a / Levha Yazı Tipi Seçici */}
              <div className="grid grid-cols-2 gap-1.5">
                {RIKA_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFontId(f.id)}
                    title={f.subtitle}
                    className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      fontId === f.id
                        ? 'bg-[#c69c53]/20 border-[#c69c53] text-[#f7e5be]'
                        : 'bg-[#25201a] border-[#362e25] text-[#cfc2ae] hover:border-[#544739]'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{f.name}</div>
                    <div className="text-[10px] text-[#9b8c76] truncate">{f.subtitle}</div>
                  </button>
                ))}
              </div>

              {/* Kalem Boyutu */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-[#b5a58d]">
                  <span>Kalem Boyutu (Punto)</span>
                  <span className="tabular-nums text-[#e6d5b8]">{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={38}
                  max={136}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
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
              <div className="flex items-center justify-between pt-1 border-t border-[#2c251d]">
                <div className="inline-flex rounded-lg bg-[#15120f] p-0.5 border border-[#2d261f] text-xs">
                  <button
                    type="button"
                    onClick={() => setTextAlign('center')}
                    className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                      textAlign === 'center'
                        ? 'bg-[#c69c53]/25 text-[#f5dfb2] font-medium'
                        : 'text-[#9e8f7a]'
                    }`}
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                    <span>Ortalı Levha</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextAlign('right')}
                    className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                      textAlign === 'right'
                        ? 'bg-[#c69c53]/25 text-[#f5dfb2] font-medium'
                        : 'text-[#9e8f7a]'
                    }`}
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                    <span>Sağa Yaslı</span>
                  </button>
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs text-[#b5a58d] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoWrap}
                    onChange={(e) => setAutoWrap(e.target.checked)}
                    className="accent-[#c69c53]"
                  />
                  <span>Otomatik Satır Kaydır</span>
                </label>
              </div>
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
      </main>
    </div>
  )
}

export default App
