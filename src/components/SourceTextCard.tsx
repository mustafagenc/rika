/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { RefObject } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Eraser,
  Feather,
  Info,
  Keyboard,
  Sparkles,
} from 'lucide-react'
import type { InputLanguageMode, OttomanWordExplanation } from '../lib/ottomanEngine'
import {
  TURKISH_SUBTITLE_COLOR_PRESETS,
  TURKISH_SUBTITLE_SIZE_OPTIONS,
  type TurkishSubtitleSize,
} from '../lib/paperTextures'
import type { RikaFontMeta } from '../lib/rikaShaper'
import { VirtualKeyboard } from './VirtualKeyboard'

interface SourceTextCardProps {
  isInputOpen: boolean
  onToggleOpen: () => void
  langMode: InputLanguageMode
  onSelectLangMode: (mode: InputLanguageMode) => void
  sourceText: string
  detectedScript: 'arabic' | 'latin' | 'mixed'
  onChangeSourceText: (value: string) => void
  onClearSourceText: () => void
  removeHarakat: boolean
  onToggleRemoveHarakat: (checked: boolean) => void
  canShowTurkishSubtitle: boolean
  showTurkishSubtitle: boolean
  onToggleTurkishSubtitle: (checked: boolean) => void
  isArabicPresetReadingMode: boolean
  turkishSubtitleColor: string
  onChangeTurkishSubtitleColor: (color: string) => void
  turkishSubtitleSize: TurkishSubtitleSize
  onChangeTurkishSubtitleSize: (size: TurkishSubtitleSize) => void
  turkishSubtitleSingleLine: boolean
  onToggleTurkishSubtitleSingleLine: (checked: boolean) => void
  wordExplanations: OttomanWordExplanation[]
  isSpellingGuideOpen: boolean
  onToggleSpellingGuide: () => void
  activeExplanation: OttomanWordExplanation | null
  onSelectWordId: (id: string) => void
  isRikaEditorOpen: boolean
  onToggleRikaEditor: () => void
  manualOverrideText: string | null
  onResetOverride: () => void
  finalRikaText: string
  onChangeManualOverride: (value: string) => void
  copied: boolean
  onCopyOttoman: () => void
  showKeyboard: boolean
  onToggleKeyboard: () => void
  otaTextareaRef: RefObject<HTMLTextAreaElement | null>
  activeFontMeta: RikaFontMeta
  onKeyboardInsert: (char: string) => void
  onKeyboardBackspace: () => void
  onOpenPresets: () => void
}

/**
 * Kaynak metin girişi, dil modu, Türkçe alt yazı, imlâ rehberi ve harf müdahalesi accordion kartı.
 */
export function SourceTextCard({
  isInputOpen,
  onToggleOpen,
  langMode,
  onSelectLangMode,
  sourceText,
  detectedScript,
  onChangeSourceText,
  onClearSourceText,
  removeHarakat,
  onToggleRemoveHarakat,
  canShowTurkishSubtitle,
  showTurkishSubtitle,
  onToggleTurkishSubtitle,
  isArabicPresetReadingMode,
  turkishSubtitleColor,
  onChangeTurkishSubtitleColor,
  turkishSubtitleSize,
  onChangeTurkishSubtitleSize,
  turkishSubtitleSingleLine,
  onToggleTurkishSubtitleSingleLine,
  wordExplanations,
  isSpellingGuideOpen,
  onToggleSpellingGuide,
  activeExplanation,
  onSelectWordId,
  isRikaEditorOpen,
  onToggleRikaEditor,
  manualOverrideText,
  onResetOverride,
  finalRikaText,
  onChangeManualOverride,
  copied,
  onCopyOttoman,
  showKeyboard,
  onToggleKeyboard,
  otaTextareaRef,
  activeFontMeta,
  onKeyboardInsert,
  onKeyboardBackspace,
  onOpenPresets,
}: SourceTextCardProps) {
  return (
    <div className="rounded-2xl bg-[#1e1a15] border border-[#302820] overflow-hidden">
      <button
        type="button"
        aria-expanded={isInputOpen}
        onClick={onToggleOpen}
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
                  onClick={() => onSelectLangMode(val)}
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
              onClick={onOpenPresets}
              data-tooltip="Hazır Meşk & Levha Örnekleri Kütüphanesini Aç"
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
            onChange={(e) => onChangeSourceText(e.target.value)}
            placeholder="Türkçe bir cümle (ör. 'Bu da geçer ya Hu') veya Arapça/Osmanlıca bir metin yazın..."
            className="w-full rounded-xl bg-[#15120f] border border-[#332b22] focus:border-[#c69c53] focus:outline-none p-3.5 text-base text-[#f5ede0] placeholder:text-[#6f6353] resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a4957f]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={removeHarakat}
                  onChange={(e) => onToggleRemoveHarakat(e.target.checked)}
                  className="accent-[#c69c53] rounded"
                />
                <span>Harekeleri Gizle (Klasik Rik&apos;a)</span>
              </label>

              {(langMode !== 'direct-arabic' || isArabicPresetReadingMode) && (
                <label
                  className={`inline-flex items-center gap-1.5 select-none ${
                    canShowTurkishSubtitle
                      ? 'cursor-pointer text-[#d6c5ab]'
                      : 'cursor-not-allowed opacity-50'
                  }`}
                  data-tooltip={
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
                    onChange={(e) => onToggleTurkishSubtitle(e.target.checked)}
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
              onClick={onClearSourceText}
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
                        data-tooltip={preset.name}
                        aria-label={`Türkçe yazı rengi: ${preset.name}`}
                        onClick={() => onChangeTurkishSubtitleColor(preset.color)}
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
                    data-tooltip="Özel Türkçe yazı rengi seç"
                    className="inline-flex items-center gap-1 px-2 h-6 rounded-full bg-[#241f19] border border-[#3a3127] hover:border-[#c69c53]/70 text-[11px] text-[#cbbba2] cursor-pointer select-none"
                  >
                    <input
                      type="color"
                      value={turkishSubtitleColor}
                      onChange={(e) => onChangeTurkishSubtitleColor(e.target.value)}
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
                data-tooltip={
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
                    const active = !turkishSubtitleSingleLine && turkishSubtitleSize === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={turkishSubtitleSingleLine}
                        onClick={() => onChangeTurkishSubtitleSize(opt.id)}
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
                    onChange={(e) => onToggleTurkishSubtitleSingleLine(e.target.checked)}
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
                onClick={onToggleSpellingGuide}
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
                          onClick={() => onSelectWordId(item.id)}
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
                onClick={onToggleRikaEditor}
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
                    onClick={onResetOverride}
                    data-tooltip="Otomatik imlâ dönüşümüne geri dön"
                    className="h-7 px-2.5 rounded-lg bg-[#28221c] border border-[#3d342a] text-xs text-[#d6c5ab] hover:border-[#c69c53] cursor-pointer"
                  >
                    Otomatiğe Sıfırla
                  </button>
                )}

                <button
                  type="button"
                  onClick={onCopyOttoman}
                  data-tooltip="Dönüştürülen Osmanlıca/Arapça metni kopyala"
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
                    onClick={onToggleKeyboard}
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
                  onChange={(e) => onChangeManualOverride(e.target.value)}
                  placeholder="Osmanlıca / Arapça harflere buradan doğrudan müdahale edebilirsiniz..."
                  style={{
                    fontFamily: activeFontMeta.cssFamily,
                    fontWeight: activeFontMeta.cssWeight,
                  }}
                  className="w-full rounded-xl bg-[#15120f] border border-[#332b22] focus:border-[#c69c53] focus:outline-none px-4 py-3 text-2xl leading-relaxed text-[#f7efe2] font-rika resize-y"
                />

                {showKeyboard && (
                  <VirtualKeyboard
                    onInsert={onKeyboardInsert}
                    onBackspace={onKeyboardBackspace}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
