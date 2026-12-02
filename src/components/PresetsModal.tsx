/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, Check, Search, X } from 'lucide-react'
import {
  PRESET_CATEGORIES,
  SAMPLE_PRESETS,
  type PresetCategory,
  type SamplePreset,
} from '../lib/presets'
import { convertToRikaScript } from '../lib/ottomanEngine'
import { trackDebouncedEvent, trackEvent } from '../lib/analytics'

interface PresetsModalProps {
  isOpen: boolean
  activeInput: string
  onClose: () => void
  onSelect: (preset: SamplePreset) => void
}

export const PresetsModal: React.FC<PresetsModalProps> = ({
  isOpen,
  activeInput,
  onClose,
  onSelect,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | PresetCategory>('Tümü')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  const enrichedPresets = useMemo(() => {
    return SAMPLE_PRESETS.map((p) => ({
      ...p,
      rikaPreview: convertToRikaScript(p.input, {
        mode: p.mode,
        removeHarakat: false,
      }),
    }))
  }, [])

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase()
    return enrichedPresets.filter((p) => {
      if (selectedCategory !== 'Tümü' && p.category !== selectedCategory) {
        return false
      }
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        p.input.toLowerCase().includes(q) ||
        p.reading.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q) ||
        (p.source && p.source.toLowerCase().includes(q)) ||
        (p.tags && p.tags.some((t) => t.toLowerCase().includes(q))) ||
        p.rikaPreview.includes(q)
      )
    })
  }, [enrichedPresets, selectedCategory, query])

  useEffect(() => {
    if (!isOpen) return
    const trimmed = query.trim().toLowerCase()
    if (trimmed.length < 2) return
    // E-posta veya uzun numara gibi olası kişisel verileri GA4'e göndermekten kaçın
    const safeTerm =
      trimmed.includes('@') || /\d{4,}/.test(trimmed) ? '[redacted]' : trimmed.slice(0, 40)
    trackDebouncedEvent(
      'preset_search',
      'search_presets',
      {
        search_term: safeTerm,
        category: selectedCategory,
        results_count: filteredPresets.length,
        has_results: filteredPresets.length > 0,
      },
      1000
    )
  }, [isOpen, query, selectedCategory, filteredPresets.length])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl bg-[#1c1814] border border-[#3a3127] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst Başlık */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#2e261e] bg-[#211c17]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#c69c53]/15 border border-[#c69c53]/40 flex items-center justify-center text-[#e3be7a]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#f5ecde]">
                Hazır Meşk &amp; Levha Örnekleri
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#2a241d] hover:bg-[#383027] border border-[#3e352b] flex items-center justify-center text-[#cbbba2] cursor-pointer transition-colors"
            data-tooltip="Kapat (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Arama ve Kategori Sekmeleri */}
        <div className="px-5 py-3.5 border-b border-[#2c251d] space-y-3 bg-[#191512]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8c7d69] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Başlık, metin, şair veya anlam ara (ör. Salavat, Yunus Emre, Edeb, İnşirah)..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#13100d] border border-[#322a22] focus:border-[#c69c53] focus:outline-none text-sm text-[#f3eadb] placeholder:text-[#6f6252]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9a8b76] hover:text-[#e8dac2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['Tümü', ...PRESET_CATEGORIES] as const).map((cat) => {
              const count =
                cat === 'Tümü'
                  ? SAMPLE_PRESETS.length
                  : SAMPLE_PRESETS.filter((p) => p.category === cat).length
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    if (selectedCategory !== cat) {
                      setSelectedCategory(cat)
                      trackEvent('filter_preset_category', { category: cat })
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#c69c53] border-[#c69c53] text-[#181310] font-semibold'
                      : 'bg-[#241f19] border-[#352d24] text-[#cbbca6] hover:border-[#574a3b]'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-black/20 text-[#181310]' : 'bg-[#171310] text-[#9b8c77]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Örnek Kartları Listesi */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredPresets.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-[#8f806c]">
              Aramanızla eşleşen bir örnek bulunamadı.
            </div>
          ) : (
            filteredPresets.map((preset) => {
              const isSelected = activeInput === preset.input
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onSelect(preset)
                    onClose()
                  }}
                  className={`group text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-[#c69c53]/15 border-[#c69c53] shadow-md'
                      : 'bg-[#231e18] border-[#342c23] hover:bg-[#2a241d] hover:border-[#5e4f3e]'
                  }`}
                >
                  <div className="w-full space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm text-[#f4ead9] group-hover:text-[#fae8c6]">
                        {preset.title}
                      </div>
                      <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-md bg-[#171410] border border-[#312920] text-[#b8a78f]">
                        {preset.category}
                      </span>
                    </div>

                    {/* Canlı Rik'a Önizleme */}
                    <div
                      dir="rtl"
                      className="w-full rounded-lg bg-[#161310] border border-[#2b241c] px-3.5 py-2.5 text-2xl leading-relaxed text-[#f2e5ce] font-rika whitespace-pre-line"
                    >
                      {preset.rikaPreview}
                    </div>
                  </div>

                  <div className="w-full flex items-end justify-between gap-2 pt-1">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-medium text-[#e6d3b1] leading-relaxed">
                        {preset.reading}
                      </div>
                      <div className="text-xs text-[#9c8d78] leading-relaxed">
                        {preset.note}
                      </div>
                      {preset.source && (
                        <div className="text-[11px] text-[#b89b67]/90 leading-snug pt-0.5">
                          Kaynak: {preset.source}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <span className="shrink-0 inline-flex items-center gap-1 text-[11px] text-[#e5c27e] font-medium">
                        <Check className="w-3.5 h-3.5" />
                        Seçili
                      </span>
                    )}
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Sorumluluk Reddi */}
        <div className="px-5 py-3 border-t border-[#2f271f] bg-[#16130f] text-center text-[11px] text-[#857764] leading-relaxed">
          Sorumluluk reddi: Otomatik Osmanlıca imlâ çevirisi, hat dizgisi ve hazır örnek meâllerinde sehven hata bulunabilir; dinî, resmî veya akademik kullanım öncesinde metinlerin doğruluğunu kontrol etmeniz önerilir.
        </div>
      </div>
    </div>
  )
}
