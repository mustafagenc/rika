import React, { useState } from 'react'
import { Delete, CornerDownLeft, Space, SplitSquareHorizontal } from 'lucide-react'

interface KeyDef {
  char: string
  display?: string
  sub?: string
  mobileSub?: string
  hint: string
  highlight?: boolean
  wide?: boolean
}

// Osmanlı Türkçesine özgü harfler (8 tuş — mobilde tam 1 satır grid-cols-8)
const OTTOMAN_SPECIAL_KEYS: KeyDef[] = [
  { char: 'پ', sub: 'p', hint: 'Pe (p)', highlight: true },
  { char: 'چ', sub: 'ç', hint: 'Çim (ç)', highlight: true },
  { char: 'ژ', sub: 'j', hint: 'Je (j)', highlight: true },
  { char: 'گ', sub: 'g', hint: 'Gef / Kâf-ı Fârisî (ince g / ğ)', highlight: true },
  { char: 'ڭ', sub: 'ñ', hint: 'Kâf-ı Nûnî / Sağır Kef (ñ / geniz n)', highlight: true },
  { char: 'ی', sub: 'y/ı', mobileSub: 'y', hint: 'Osmanlı / Fars Ye\'si (sonda noktasız)', highlight: true },
  { char: 'ۀ', sub: 'he', hint: 'He-i Resmiye / Hemzeli He', highlight: true },
  { char: 'آ', sub: 'â', hint: 'Medli Elif (â / kelime başı a)', highlight: true },
]

const ARABIC_ROW_1: KeyDef[] = [
  { char: 'ا', sub: 'elif', mobileSub: 'a', hint: 'Elif' },
  { char: 'ب', sub: 'b', hint: 'Be' },
  { char: 'ت', sub: 't', hint: 'Te' },
  { char: 'ث', sub: 'peltek s', mobileSub: 's̱', hint: 'Se (peltek)' },
  { char: 'ج', sub: 'c', hint: 'Cim' },
  { char: 'ح', sub: 'ḥ', hint: 'Ha (boğazdan)' },
  { char: 'خ', sub: 'ḫ', hint: 'Hı' },
  { char: 'د', sub: 'd', hint: 'Dal' },
  { char: 'ذ', sub: 'peltek z', mobileSub: 'ẕ', hint: 'Zel' },
  { char: 'ر', sub: 'r', hint: 'Ra' },
  { char: 'ز', sub: 'z', hint: 'Ze' },
]

const ARABIC_ROW_2: KeyDef[] = [
  { char: 'س', sub: 's', hint: 'Sin (ince s)' },
  { char: 'ش', sub: 'ş', hint: 'Şın' },
  { char: 'ص', sub: 'ṣ', hint: 'Sad (kalın s)' },
  { char: 'ض', sub: 'ḍ/ż', mobileSub: 'ḍ', hint: 'Dad' },
  { char: 'ط', sub: 'ṭ', hint: 'Tı (kalın t/d)' },
  { char: 'ظ', sub: 'ẓ', hint: 'Zı' },
  { char: 'ع', sub: '‘', hint: 'Ayın' },
  { char: 'غ', sub: 'ğ/ġ', mobileSub: 'ğ', hint: 'Gayın (kalın g/ğ)' },
  { char: 'ف', sub: 'f', hint: 'Fe' },
  { char: 'ق', sub: 'ḳ', hint: 'Kaf (kalın k)' },
  { char: 'ك', sub: 'k', hint: 'Kef (ince k)' },
]

const ARABIC_ROW_3: KeyDef[] = [
  { char: 'ل', sub: 'l', hint: 'Lam' },
  { char: 'م', sub: 'm', hint: 'Mim' },
  { char: 'ن', sub: 'n', hint: 'Nun' },
  { char: 'ه', sub: 'h/e', mobileSub: 'h', hint: 'Güzel He' },
  { char: 'ة', sub: 't/h', mobileSub: 't', hint: 'Te-i Merbûta' },
  { char: 'و', sub: 'v/o/u', mobileSub: 'v', hint: 'Vav' },
  { char: 'ي', sub: 'î/y', mobileSub: 'î', hint: 'Arap Ye\'si (iki noktalı)' },
  { char: 'ى', sub: 'â', hint: 'Elif-i Maksûre' },
  { char: 'ء', sub: 'hemze', mobileSub: 'ʼ', hint: 'Hemze' },
  { char: 'أ', sub: 'e/ü', mobileSub: 'أ', hint: 'Üstten Hemzeli Elif' },
  { char: 'إ', sub: 'i', hint: 'Alttan Hemzeli Elif' },
  { char: 'ؤ', sub: 'ü/v', mobileSub: 'ؤ', hint: 'Hemzeli Vav' },
  { char: 'ئ', sub: 'y/i', mobileSub: 'ئ', hint: 'Hemzeli Ye' },
]

const ALL_ARABIC_LETTERS: KeyDef[] = [...ARABIC_ROW_1, ...ARABIC_ROW_2, ...ARABIC_ROW_3]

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
  const [mobileTab, setMobileTab] = useState<'letters' | 'marks'>('letters')

  const renderKeyButton = (k: KeyDef, forceStandardFont = false, isCompactGrid = false) => {
    const useRikaFont = previewRikaOnKeys && !forceStandardFont
    return (
      <button
        key={k.char + k.hint}
        type="button"
        title={k.hint}
        onClick={() => onInsert(k.char)}
        className={`group relative touch-manipulation select-none ${
          isCompactGrid
            ? 'w-full min-w-0 px-0.5 h-11'
            : `${k.wide ? 'min-w-[3.4rem] px-2.5' : 'min-w-[2.55rem] px-2'} h-12`
        } rounded-lg border transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-between py-1 ${
          k.highlight
            ? 'bg-[#c69c53]/15 border-[#c69c53]/45 text-[#f7e5be] hover:bg-[#c69c53]/28 hover:border-[#c69c53]'
            : 'bg-[#26211c] border-[#3a322a] text-[#f0e7d8] hover:bg-[#332c25] hover:border-[#5b4d3e]'
        }`}
      >
        <span
          className={`${
            isCompactGrid ? 'text-[17px]' : 'text-[19px]'
          } leading-snug select-none ${
            useRikaFont ? 'font-rika' : 'font-keyboard-arabic font-medium'
          }`}
        >
          {k.display ?? k.char}
        </span>
        {k.sub && (
          <span
            dir="ltr"
            className={`text-[9px] leading-none tracking-tight select-none truncate max-w-full ${
              k.highlight ? 'text-[#dab776]' : 'text-[#968773] group-hover:text-[#bfb09b]'
            }`}
          >
            {isCompactGrid ? (k.mobileSub ?? k.sub) : k.sub}
          </span>
        )}
      </button>
    )
  }

  const renderDesktopRow = (keys: KeyDef[], forceStandardFont = false) => (
    <div className="flex flex-wrap gap-1.5 justify-center" dir="rtl">
      {keys.map((k) => renderKeyButton(k, forceStandardFont, false))}
    </div>
  )

  return (
    <div className="rounded-xl bg-[#1d1915] border border-[#342c24] p-2.5 sm:p-3 space-y-2 sm:space-y-2.5">
      {/* Klavye Üst Çubuğu */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#a89a85] px-0.5">
        <span className="font-medium text-[#d8c39e] truncate">
          <span className="hidden sm:inline">Sanal Osmanlıca &amp; Arapça Klavye</span>
          <span className="sm:hidden">Sanal Klavye</span>
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Mobil Katman Seçici (Harfler / Hareke & ١٢٣) */}
          <div className="inline-flex sm:hidden rounded-md bg-[#14110e] p-0.5 border border-[#2d261f] text-[11px]">
            <button
              type="button"
              onClick={() => setMobileTab('letters')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors touch-manipulation ${
                mobileTab === 'letters'
                  ? 'bg-[#362e25] text-[#f5ead7] font-semibold'
                  : 'text-[#9e8f7b]'
              }`}
            >
              Harfler
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('marks')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors touch-manipulation ${
                mobileTab === 'marks'
                  ? 'bg-[#362e25] text-[#f5ead7] font-semibold'
                  : 'text-[#9e8f7b]'
              }`}
            >
              Hareke &amp; ١٢٣
            </button>
          </div>

          <div className="inline-flex rounded-md bg-[#14110e] p-0.5 border border-[#2d261f] text-[11px]">
            <button
              type="button"
              onClick={() => setPreviewRikaOnKeys(false)}
              className={`px-2 sm:px-2.5 py-0.5 rounded cursor-pointer transition-colors touch-manipulation ${
                !previewRikaOnKeys
                  ? 'bg-[#c69c53] text-[#181310] font-semibold'
                  : 'text-[#9e8f7b] hover:text-[#e4d6c0]'
              }`}
            >
              Nesih
            </button>
            <button
              type="button"
              onClick={() => setPreviewRikaOnKeys(true)}
              className={`px-2 sm:px-2.5 py-0.5 rounded cursor-pointer transition-colors touch-manipulation ${
                previewRikaOnKeys
                  ? 'bg-[#c69c53] text-[#181310] font-semibold'
                  : 'text-[#9e8f7b] hover:text-[#e4d6c0]'
              }`}
            >
              Rik&apos;a
            </button>
          </div>
        </div>
      </div>

      {/* MOBİL DÜZEN (< sm): Düzenli Izgara + Sekmeli Katmanlar */}
      <div className="sm:hidden space-y-2">
        {mobileTab === 'letters' ? (
          <>
            <div className="pb-1.5 border-b border-[#2d261f]">
              <div className="grid grid-cols-8 gap-1" dir="rtl">
                {OTTOMAN_SPECIAL_KEYS.map((k) => renderKeyButton(k, false, true))}
              </div>
            </div>
            <div className="grid grid-cols-9 gap-1" dir="rtl">
              {ALL_ARABIC_LETTERS.map((k) => renderKeyButton(k, false, true))}
            </div>
          </>
        ) : (
          <div className="space-y-2 py-0.5">
            <div>
              <div className="text-[10px] text-[#c69c53] mb-1 text-center font-medium">
                Harekeler
              </div>
              <div className="grid grid-cols-6 gap-1" dir="rtl">
                {HARAKAT_KEYS.map((k) => renderKeyButton(k, true, true))}
              </div>
            </div>
            <div className="pt-1.5 border-t border-[#2d261f]">
              <div className="text-[10px] text-[#a89a85] mb-1 text-center">
                Rakamlar &amp; Noktalama
              </div>
              <div className="grid grid-cols-7 gap-1" dir="rtl">
                {PUNCT_AND_DIGITS.map((k) => renderKeyButton(k, false, true))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MASAÜSTÜ DÜZEN (sm+): Tüm Satırlar Açık */}
      <div className="hidden sm:block space-y-2.5">
        <div className="pb-2 border-b border-[#2d261f]">
          <div className="text-[11px] text-[#c69c53] mb-1.5 text-center font-medium">
            Osmanlı Türkçesi Özel Harfleri
          </div>
          {renderDesktopRow(OTTOMAN_SPECIAL_KEYS)}
        </div>

        <div className="space-y-1.5">
          {renderDesktopRow(ARABIC_ROW_1)}
          {renderDesktopRow(ARABIC_ROW_2)}
          {renderDesktopRow(ARABIC_ROW_3)}
        </div>

        <div className="pt-2 border-t border-[#2d261f] space-y-1.5">
          {renderDesktopRow(HARAKAT_KEYS, true)}
          {renderDesktopRow(PUNCT_AND_DIGITS)}
        </div>
      </div>

      {/* Alt Kontrol Çubuğu (Mobilde gerçek telefon klavyesi gibi tek satır) */}
      <div className="flex items-center gap-1.5 sm:gap-2 pt-1">
        <button
          type="button"
          onClick={() => onInsert('\u200C')}
          title="Bitişmeyi Kesici (ZWNJ) — ör. güzel he (ه) sonrası eki ayırmak için"
          className="h-9 sm:h-8 px-2.5 sm:px-3 rounded-lg bg-[#26211c] border border-[#3a322a] hover:border-[#c69c53]/50 text-xs text-[#d6c9b4] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors touch-manipulation shrink-0"
        >
          <SplitSquareHorizontal className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
          <span className="hidden sm:inline">Bitişmeyi Kes (ZWNJ)</span>
          <span className="sm:hidden">Kes</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert(' ')}
          className="h-9 sm:h-8 flex-1 sm:flex-initial sm:px-10 rounded-lg bg-[#26211c] border border-[#3a322a] hover:bg-[#332c25] text-xs text-[#ede3d2] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors touch-manipulation"
        >
          <Space className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
          <span>Boşluk</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('\n')}
          title="Yeni Satır"
          className="h-9 sm:h-8 px-2.5 sm:px-3 rounded-lg bg-[#26211c] border border-[#3a322a] hover:bg-[#332c25] text-xs text-[#d6c9b4] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors touch-manipulation shrink-0"
        >
          <CornerDownLeft className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
          <span className="hidden sm:inline">Yeni Satır</span>
        </button>

        <button
          type="button"
          onClick={onBackspace}
          title="Sil"
          className="h-9 sm:h-8 px-3 rounded-lg bg-[#3a2220] border border-[#5c322e] hover:bg-[#4c2b28] text-xs text-[#f2c6c2] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors touch-manipulation shrink-0"
        >
          <Delete className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xs:inline sm:inline">Sil</span>
        </button>
      </div>
    </div>
  )
}
