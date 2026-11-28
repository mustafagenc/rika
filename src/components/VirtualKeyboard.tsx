import React, { useState } from 'react'
import { Delete, CornerDownLeft, Space, SplitSquareHorizontal } from 'lucide-react'

interface KeyDef {
  char: string
  display?: string
  sub?: string
  hint: string
  highlight?: boolean
  wide?: boolean
}

// Osmanlı Türkçesine özgü harfler
const OTTOMAN_SPECIAL_KEYS: KeyDef[] = [
  { char: 'پ', sub: 'p', hint: 'Pe (p)', highlight: true },
  { char: 'چ', sub: 'ç', hint: 'Çim (ç)', highlight: true },
  { char: 'ژ', sub: 'j', hint: 'Je (j)', highlight: true },
  { char: 'گ', sub: 'g', hint: 'Gef / Kâf-ı Fârisî (ince g / ğ)', highlight: true },
  { char: 'ڭ', sub: 'ñ', hint: 'Kâf-ı Nûnî / Sağır Kef (ñ / geniz n)', highlight: true },
  { char: 'ی', sub: 'y/ı', hint: 'Osmanlı / Fars Ye\'si (sonda noktasız)', highlight: true },
  { char: 'ۀ', sub: 'he', hint: 'He-i Resmiye / Hemzeli He', highlight: true },
  { char: 'آ', sub: 'â', hint: 'Medli Elif (â / kelime başı a)', highlight: true },
]

const ARABIC_ROW_1: KeyDef[] = [
  { char: 'ا', sub: 'elif', hint: 'Elif' },
  { char: 'ب', sub: 'b', hint: 'Be' },
  { char: 'ت', sub: 't', hint: 'Te' },
  { char: 'ث', sub: 'peltek s', hint: 'Se (peltek)' },
  { char: 'ج', sub: 'c', hint: 'Cim' },
  { char: 'ح', sub: 'ḥ', hint: 'Ha (boğazdan)' },
  { char: 'خ', sub: 'ḫ', hint: 'Hı' },
  { char: 'د', sub: 'd', hint: 'Dal' },
  { char: 'ذ', sub: 'peltek z', hint: 'Zel' },
  { char: 'ر', sub: 'r', hint: 'Ra' },
  { char: 'ز', sub: 'z', hint: 'Ze' },
]

const ARABIC_ROW_2: KeyDef[] = [
  { char: 'س', sub: 's', hint: 'Sin (ince s)' },
  { char: 'ش', sub: 'ş', hint: 'Şın' },
  { char: 'ص', sub: 'ṣ', hint: 'Sad (kalın s)' },
  { char: 'ض', sub: 'ḍ/ż', hint: 'Dad' },
  { char: 'ط', sub: 'ṭ', hint: 'Tı (kalın t/d)' },
  { char: 'ظ', sub: 'ẓ', hint: 'Zı' },
  { char: 'ع', sub: '‘', hint: 'Ayın' },
  { char: 'غ', sub: 'ğ/ġ', hint: 'Gayın (kalın g/ğ)' },
  { char: 'ف', sub: 'f', hint: 'Fe' },
  { char: 'ق', sub: 'ḳ', hint: 'Kaf (kalın k)' },
  { char: 'ك', sub: 'k', hint: 'Kef (ince k)' },
]

const ARABIC_ROW_3: KeyDef[] = [
  { char: 'ل', sub: 'l', hint: 'Lam' },
  { char: 'م', sub: 'm', hint: 'Mim' },
  { char: 'ن', sub: 'n', hint: 'Nun' },
  { char: 'ه', sub: 'h/e', hint: 'Güzel He' },
  { char: 'ة', sub: 't/h', hint: 'Te-i Merbûta' },
  { char: 'و', sub: 'v/o/u', hint: 'Vav' },
  { char: 'ي', sub: 'î/y', hint: 'Arap Ye\'si (iki noktalı)' },
  { char: 'ى', sub: 'â', hint: 'Elif-i Maksûre' },
  { char: 'ء', sub: 'hemze', hint: 'Hemze' },
  { char: 'أ', sub: 'e/ü', hint: 'Üstten Hemzeli Elif' },
  { char: 'إ', sub: 'i', hint: 'Alttan Hemzeli Elif' },
  { char: 'ؤ', sub: 'ü/v', hint: 'Hemzeli Vav' },
  { char: 'ئ', sub: 'y/i', hint: 'Hemzeli Ye' },
]

const HARAKAT_KEYS: KeyDef[] = [
  { char: '\u064E', display: 'ـَ', sub: 'Üstün', hint: 'Üstün (Fetha)', wide: true },
  { char: '\u0650', display: 'ـِ', sub: 'Esre', hint: 'Esre (Kesra)', wide: true },
  { char: '\u064F', display: 'ـُ', sub: 'Ötre', hint: 'Ötre (Damme)', wide: true },
  { char: '\u0652', display: 'ـْ', sub: 'Cezim', hint: 'Cezim (Sükûn)', wide: true },
  { char: '\u0651', display: 'ـّ', sub: 'Şedde', hint: 'Şedde', wide: true },
  { char: '\u0670', display: 'ـٰ', sub: 'Çeker', hint: 'Çeker (Asâ / Dik Üstün)', wide: true },
]

const PUNCT_AND_DIGITS: KeyDef[] = [
  { char: '،', sub: ',', hint: 'Osmanlıca / Arapça Virgül' },
  { char: '؛', sub: ';', hint: 'Noktalı Virgül' },
  { char: '؟', sub: '?', hint: 'Soru İşareti' },
  { char: '٠', sub: '0', hint: 'Sıfır (0)' },
  { char: '١', sub: '1', hint: 'Bir (1)' },
  { char: '٢', sub: '2', hint: 'İki (2)' },
  { char: '٣', sub: '3', hint: 'Üç (3)' },
  { char: '٤', sub: '4', hint: 'Dört (4)' },
  { char: '٥', sub: '5', hint: 'Beş (5)' },
  { char: '٦', sub: '6', hint: 'Altı (6)' },
  { char: '٧', sub: '7', hint: 'Yedi (7)' },
  { char: '٨', sub: '8', hint: 'Sekiz (8)' },
  { char: '٩', sub: '9', hint: 'Dokuz (9)' },
]

interface VirtualKeyboardProps {
  onInsert: (text: string) => void
  onBackspace: () => void
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onInsert, onBackspace }) => {
  const [previewRikaOnKeys, setPreviewRikaOnKeys] = useState(false)

  const renderRow = (keys: KeyDef[], forceStandardFont = false) => (
    <div className="flex flex-wrap gap-1.5 justify-center" dir="rtl">
      {keys.map((k) => {
        const useRikaFont = previewRikaOnKeys && !forceStandardFont
        return (
          <button
            key={k.char + k.hint}
            type="button"
            title={k.hint}
            onClick={() => onInsert(k.char)}
            className={`group relative ${
              k.wide ? 'min-w-[3.4rem] px-2.5' : 'min-w-[2.55rem] px-2'
            } h-12 rounded-lg border transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-between py-1 ${
              k.highlight
                ? 'bg-[#c69c53]/15 border-[#c69c53]/45 text-[#f7e5be] hover:bg-[#c69c53]/28 hover:border-[#c69c53]'
                : 'bg-[#26211c] border-[#3a322a] text-[#f0e7d8] hover:bg-[#332c25] hover:border-[#5b4d3e]'
            }`}
          >
            <span
              className={`text-[19px] leading-snug select-none ${
                useRikaFont ? 'font-rika' : 'font-keyboard-arabic font-medium'
              }`}
            >
              {k.display ?? k.char}
            </span>
            {k.sub && (
              <span
                dir="ltr"
                className={`text-[9px] leading-none tracking-tight select-none ${
                  k.highlight ? 'text-[#dab776]' : 'text-[#968773] group-hover:text-[#bfb09b]'
                }`}
              >
                {k.sub}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="rounded-xl bg-[#1d1915] border border-[#342c24] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a89a85] px-1">
        <span className="font-medium text-[#d8c39e]">Sanal Osmanlıca &amp; Arapça Klavye</span>

        <div className="inline-flex rounded-md bg-[#14110e] p-0.5 border border-[#2d261f] text-[11px]">
          <button
            type="button"
            onClick={() => setPreviewRikaOnKeys(false)}
            className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
              !previewRikaOnKeys
                ? 'bg-[#c69c53] text-[#181310] font-semibold'
                : 'text-[#9e8f7b] hover:text-[#e4d6c0]'
            }`}
          >
            Okunaklı (Nesih)
          </button>
          <button
            type="button"
            onClick={() => setPreviewRikaOnKeys(true)}
            className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
              previewRikaOnKeys
                ? 'bg-[#c69c53] text-[#181310] font-semibold'
                : 'text-[#9e8f7b] hover:text-[#e4d6c0]'
            }`}
          >
            Rik&apos;a Harf
          </button>
        </div>
      </div>

      {/* Osmanlıca Özel Harfler */}
      <div className="pb-2 border-b border-[#2d261f]">
        <div className="text-[11px] text-[#c69c53] mb-1.5 text-center font-medium">
          Osmanlı Türkçesi Özel Harfleri
        </div>
        {renderRow(OTTOMAN_SPECIAL_KEYS)}
      </div>

      {/* Ana Harfler */}
      <div className="space-y-1.5">
        {renderRow(ARABIC_ROW_1)}
        {renderRow(ARABIC_ROW_2)}
        {renderRow(ARABIC_ROW_3)}
      </div>

      {/* Harekeler (Her zaman okunaklı Nesih taşıyıcı çizgi üzerinde gösterilir) */}
      <div className="pt-2 border-t border-[#2d261f] space-y-1.5">
        {renderRow(HARAKAT_KEYS, true)}
        {renderRow(PUNCT_AND_DIGITS)}
      </div>

      {/* Kontrol Tuşları */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onInsert('\u200C')}
          title="Bitişmeyi Kesici (ZWNJ) — ör. güzel he (ه) sonrası eki ayırmak için"
          className="h-8 px-3 rounded-lg bg-[#26211c] border border-[#3a322a] hover:border-[#c69c53]/50 text-xs text-[#d6c9b4] flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <SplitSquareHorizontal className="w-3.5 h-3.5 text-[#c69c53]" />
          <span>Bitişmeyi Kes (ZWNJ)</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert(' ')}
          className="h-8 px-8 rounded-lg bg-[#26211c] border border-[#3a322a] hover:bg-[#332c25] text-xs text-[#ede3d2] flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Space className="w-3.5 h-3.5 text-[#c69c53]" />
          <span>Boşluk</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('\n')}
          className="h-8 px-3 rounded-lg bg-[#26211c] border border-[#3a322a] hover:bg-[#332c25] text-xs text-[#d6c9b4] flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <CornerDownLeft className="w-3.5 h-3.5 text-[#c69c53]" />
          <span>Yeni Satır</span>
        </button>

        <button
          type="button"
          onClick={onBackspace}
          className="h-8 px-3 rounded-lg bg-[#3a2220] border border-[#5c322e] hover:bg-[#4c2b28] text-xs text-[#f2c6c2] flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Delete className="w-3.5 h-3.5" />
          <span>Sil</span>
        </button>
      </div>
    </div>
  )
}
