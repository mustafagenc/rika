import React from 'react'
import { Delete, CornerDownLeft, Space, SplitSquareHorizontal } from 'lucide-react'

interface KeyDef {
  char: string
  label?: string
  hint: string
  highlight?: boolean
}

// Osmanlı Türkçesine özgü harfler
const OTTOMAN_SPECIAL_KEYS: KeyDef[] = [
  { char: 'پ', hint: 'Pe (p)', highlight: true },
  { char: 'چ', hint: 'Çim (ç)', highlight: true },
  { char: 'ژ', hint: 'Je (j)', highlight: true },
  { char: 'گ', hint: 'Gef (ince g/ğ)', highlight: true },
  { char: 'ڭ', hint: 'Kâf-ı Nûnî / Sağır Kef (ñ/n)', highlight: true },
  { char: 'ی', hint: 'Osmanlı/Fars Ye\'si (sonda noktasız)', highlight: true },
  { char: 'ۀ', hint: 'He-i Resmiye / Hemzeli He', highlight: true },
  { char: 'آ', hint: 'Medli Elif (â / başlangıç a)', highlight: true },
]

const ARABIC_ROW_1: KeyDef[] = [
  { char: 'ا', hint: 'Elif' },
  { char: 'ب', hint: 'Be' },
  { char: 'ت', hint: 'Te' },
  { char: 'ث', hint: 'Se' },
  { char: 'ج', hint: 'Cim' },
  { char: 'ح', hint: 'Ha' },
  { char: 'خ', hint: 'Hı' },
  { char: 'د', hint: 'Dal' },
  { char: 'ذ', hint: 'Zel' },
  { char: 'ر', hint: 'Ra' },
  { char: 'ز', hint: 'Ze' },
]

const ARABIC_ROW_2: KeyDef[] = [
  { char: 'س', hint: 'Sin' },
  { char: 'ش', hint: 'Şın' },
  { char: 'ص', hint: 'Sad' },
  { char: 'ض', hint: 'Dad' },
  { char: 'ط', hint: 'Tı' },
  { char: 'ظ', hint: 'Zı' },
  { char: 'ع', hint: 'Ayın' },
  { char: 'غ', hint: 'Gayın' },
  { char: 'ف', hint: 'Fe' },
  { char: 'ق', hint: 'Kaf' },
  { char: 'ك', hint: 'Kef' },
]

const ARABIC_ROW_3: KeyDef[] = [
  { char: 'ل', hint: 'Lam' },
  { char: 'م', hint: 'Mim' },
  { char: 'ن', hint: 'Nun' },
  { char: 'ه', hint: 'He' },
  { char: 'ة', hint: 'Te-i Merbûta' },
  { char: 'و', hint: 'Vav' },
  { char: 'ي', hint: 'Arap Ye\'si (noktalı)' },
  { char: 'ى', hint: 'Elif-i Maksûre' },
  { char: 'ء', hint: 'Hemze' },
  { char: 'أ', hint: 'Hemzeli Elif' },
  { char: 'ؤ', hint: 'Hemzeli Vav' },
  { char: 'ئ', hint: 'Hemzeli Ye' },
]

const MARKS_AND_NUMS: KeyDef[] = [
  { char: '\u064E', label: '◌َ', hint: 'Üstün (Fetha)' },
  { char: '\u0650', label: '◌ِ', hint: 'Esre (Kesra)' },
  { char: '\u064F', label: '◌ُ', hint: 'Ötre (Damme)' },
  { char: '\u0652', label: '◌ْ', hint: 'Cezim (Sükûn)' },
  { char: '\u0651', label: '◌ّ', hint: 'Şedde' },
  { char: '\u0670', label: '◌ٰ', hint: 'Çeker (Asâ)' },
  { char: 'ـ', label: 'ـ', hint: 'Keşîde (Uzatma)' },
  { char: '،', hint: 'Virgül' },
  { char: '؟', hint: 'Soru İşareti' },
  { char: '٠', hint: '0' },
  { char: '١', hint: '1' },
  { char: '٢', hint: '2' },
  { char: '٣', hint: '3' },
  { char: '٤', hint: '4' },
  { char: '٥', hint: '5' },
  { char: '٦', hint: '6' },
  { char: '٧', hint: '7' },
  { char: '٨', hint: '8' },
  { char: '٩', hint: '9' },
]

interface VirtualKeyboardProps {
  onInsert: (text: string) => void
  onBackspace: () => void
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onInsert, onBackspace }) => {
  const renderRow = (keys: KeyDef[]) => (
    <div className="flex flex-wrap gap-1.5 justify-center" dir="rtl">
      {keys.map((k) => (
        <button
          key={k.char + k.hint}
          type="button"
          title={k.hint}
          onClick={() => onInsert(k.char)}
          className={`group relative min-w-[2.35rem] h-9 px-2 rounded-lg border text-lg leading-none transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
            k.highlight
              ? 'bg-[#c69c53]/15 border-[#c69c53]/45 text-[#f4dfb4] hover:bg-[#c69c53]/28 hover:border-[#c69c53]'
              : 'bg-[#26211c] border-[#3a322a] text-[#ede3d2] hover:bg-[#332c25] hover:border-[#5b4d3e]'
          }`}
          style={{ fontFamily: "'RikaOttoman', serif" }}
        >
          <span className="-mt-0.5">{k.label ?? k.char}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="rounded-xl bg-[#1d1915] border border-[#342c24] p-3 space-y-2.5">
      <div className="flex items-center justify-between text-xs text-[#a89a85] px-1">
        <span className="font-medium text-[#d8c39e]">Sanal Osmanlıca & Arapça Klavye</span>
        <span>Harfe tıklayarak imleç konumuna ekleyin (üzerinde bekleyince harf adı görünür)</span>
      </div>

      {/* Osmanlıca Özel Harfler */}
      <div className="pb-1.5 border-b border-[#2d261f]">
        <div className="text-[11px] text-[#c69c53] mb-1.5 text-center font-medium">
          Osmanlı Türkçesi Özel Harfleri (پ چ ژ گ ڭ ی)
        </div>
        {renderRow(OTTOMAN_SPECIAL_KEYS)}
      </div>

      {/* Ana Harfler */}
      <div className="space-y-1.5">
        {renderRow(ARABIC_ROW_1)}
        {renderRow(ARABIC_ROW_2)}
        {renderRow(ARABIC_ROW_3)}
      </div>

      {/* Harekeler ve Rakamlar */}
      <div className="pt-1.5 border-t border-[#2d261f]">
        {renderRow(MARKS_AND_NUMS)}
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
