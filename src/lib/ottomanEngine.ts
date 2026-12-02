/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { OTTOMAN_DICTIONARY, OTTOMAN_PHRASES, OTTOMAN_VERB_ROOTS } from './ottomanDictionary'

export type InputLanguageMode = 'auto' | 'tr-to-ota' | 'direct-arabic'

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const LATIN_LETTER_RE = /[a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ]/
const HARAKAT_RE = /[\u064B-\u0652\u0656-\u065F\u0670\u06D6-\u06ED]/g

const BACK_VOWELS = new Set(['a', 'ı', 'o', 'u', 'â', 'û'])
const FRONT_VOWELS = new Set(['e', 'i', 'ö', 'ü', 'î'])
const ALL_VOWELS = new Set([...BACK_VOWELS, ...FRONT_VOWELS])

/**
 * Türkçe küçük harf dönüşümü (İ -> i, I -> ı)
 */
export function toTurkishLower(str: string): string {
  return str
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/Ç/g, 'ç')
    .replace(/Ğ/g, 'ğ')
    .replace(/Ö/g, 'ö')
    .replace(/Ş/g, 'ş')
    .replace(/Ü/g, 'ü')
    .replace(/Â/g, 'â')
    .replace(/Î/g, 'î')
    .replace(/Û/g, 'û')
    .toLowerCase()
}

export function stripHarakat(text: string): string {
  return text.replace(HARAKAT_RE, '')
}

function toEasternDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) => DIGIT_MAP[d] ?? d)
}

export function detectScript(text: string): 'arabic' | 'latin' | 'mixed' {
  const hasArabic = ARABIC_SCRIPT_RE.test(text)
  const hasLatin = LATIN_LETTER_RE.test(text)
  if (hasArabic && hasLatin) return 'mixed'
  if (hasArabic) return 'arabic'
  return 'latin'
}

function isBackWord(word: string): boolean {
  // Son ünlüye bakarak kalın/ince uyumu belirle
  for (let i = word.length - 1; i >= 0; i--) {
    const ch = word[i]
    if (BACK_VOWELS.has(ch)) return true
    if (FRONT_VOWELS.has(ch)) return false
  }
  return true
}

function isVowel(ch: string | undefined): boolean {
  return !!ch && ALL_VOWELS.has(ch)
}

interface SuffixRule {
  endings: string[]
  render: (isBack: boolean) => string
}

// Klasik Osmanlı Türkçesi kalıplaşmış çekim ve yapım ekleri (uzundan kısaya sıralı)
const NOMINAL_SUFFIX_RULES: SuffixRule[] = [
  { endings: ['larımızdan', 'lerimizden'], render: () => 'لرمزدن' },
  { endings: ['larınızdan', 'lerinizden'], render: () => 'لرڭزدن' },
  { endings: ['larımızda', 'lerimizde'], render: () => 'لرمزه' },
  { endings: ['larımızı', 'lerimizi'], render: () => 'لرمزى' },
  { endings: ['larımızın', 'lerimizin'], render: () => 'لرمزڭ' },
  { endings: ['larından', 'lerinden'], render: () => 'لرندن' },
  { endings: ['larında', 'lerinde'], render: () => 'لرنده' },
  { endings: ['larına', 'lerine'], render: () => 'لرينه' },
  { endings: ['larını', 'lerini'], render: () => 'لرينى' },
  { endings: ['larının', 'lerinin'], render: () => 'لرينڭ' },
  { endings: ['larımız', 'lerimiz'], render: () => 'لرمز' },
  { endings: ['larınız', 'leriniz'], render: () => 'لرڭز' },
  { endings: ['lardan', 'lerden', 'tardan', 'terden'], render: () => 'لردن' },
  { endings: ['larda', 'lerde'], render: () => 'لرده' },
  { endings: ['lara', 'lere'], render: () => 'لره' },
  { endings: ['ları', 'leri'], render: () => 'لرى' },
  { endings: ['ların', 'lerin'], render: () => 'لرڭ' },
  { endings: ['mızdan', 'mizden', 'muzdan', 'müzden', 'ımızdan', 'imizden', 'umuzdan', 'ümüzden'], render: () => 'مزدن' },
  { endings: ['nızdan', 'nizden', 'nuzdan', 'nüzden', 'ınızdan', 'inizden', 'unuzdan', 'ünüzden'], render: () => 'ڭزدن' },
  { endings: ['mızda', 'mizde', 'muzda', 'müzde', 'ımızda', 'imizde', 'umuzda', 'ümüzde'], render: () => 'مزده' },
  { endings: ['mıza', 'mize', 'muza', 'müze', 'ımıza', 'imize', 'umuza', 'ümüze'], render: () => 'مزه' },
  { endings: ['mızı', 'mizi', 'muzu', 'müzü', 'ımızı', 'imizi', 'umuzu', 'ümüzü'], render: () => 'مزى' },
  { endings: ['mızın', 'mizin', 'muzun', 'müzün', 'ımızın', 'imizin', 'umuzun', 'ümüzün'], render: () => 'مزڭ' },
  { endings: ['ndan', 'nden'], render: () => 'ندن' },
  { endings: ['nda', 'nde'], render: () => 'نده' },
  { endings: ['mız', 'miz', 'muz', 'müz', 'ımız', 'imiz', 'umuz', 'ümüz'], render: () => 'مز' },
  { endings: ['nız', 'niz', 'nuz', 'nüz', 'ınız', 'iniz', 'unuz', 'ünüz'], render: () => 'ڭز' },
  { endings: ['sından', 'sinden', 'sundan', 'sünden'], render: () => 'سندن' },
  { endings: ['sında', 'sinde', 'sunda', 'sünde'], render: () => 'سنده' },
  { endings: ['sına', 'sine', 'suna', 'süne'], render: () => 'سنه' },
  { endings: ['sını', 'sini', 'sunu', 'sünü'], render: () => 'سنى' },
  { endings: ['sının', 'sinin', 'sunun', 'sünün'], render: () => 'سنڭ' },
  { endings: ['casına', 'cesine', 'çasına', 'çesine'], render: (b) => (b ? 'جه سنه' : 'جه سنه') },
  { endings: ['lığı', 'liği', 'luğu', 'lüğü'], render: (b) => (b ? 'لغى' : 'لگى') },
  { endings: ['lık', 'lik', 'luk', 'lük'], render: (b) => (b ? 'لق' : 'لك') },
  { endings: ['sız', 'siz', 'suz', 'süz'], render: () => 'سز' },
  { endings: ['cık', 'cik', 'cuk', 'cük', 'çık', 'çik', 'çuk', 'çük'], render: (b) => (b ? 'جق' : 'جك') },
  { endings: ['lar', 'ler'], render: () => 'لر' },
  { endings: ['dan', 'den', 'tan', 'ten'], render: () => 'دن' },
  { endings: ['dır', 'dir', 'dur', 'dür', 'tır', 'tir', 'tur', 'tür'], render: () => 'در' },
  { endings: ['nın', 'nin', 'nun', 'nün'], render: () => 'نڭ' },
  { endings: ['yla', 'yle'], render: () => 'يله' },
  { endings: ['da', 'de', 'ta', 'te'], render: () => 'ده' },
  { endings: ['la', 'le'], render: () => 'له' },
  { endings: ['ca', 'ce'], render: () => 'جه' },
  { endings: ['ça', 'çe'], render: () => 'چه' },
  { endings: ['cı', 'ci', 'cu', 'cü'], render: () => 'جى' },
  { endings: ['çı', 'çi', 'çu', 'çü'], render: () => 'چى' },
  { endings: ['lı', 'li', 'lu', 'lü'], render: () => 'لى' },
  { endings: ['sı', 'si', 'su', 'sü'], render: () => 'سى' },
  { endings: ['ya', 'ye'], render: () => 'يه' },
  { endings: ['yı', 'yi', 'yu', 'yü'], render: () => 'يى' },
  { endings: ['ın', 'in', 'un', 'ün'], render: () => 'ڭ' },
  { endings: ['ım', 'im', 'um', 'üm'], render: () => 'م' },
  { endings: ['a', 'e'], render: () => 'ه' },
  { endings: ['ı', 'i', 'u', 'ü'], render: () => 'ى' },
]

const VERB_SUFFIX_RULES: SuffixRule[] = [
  { endings: ['مقده', 'makta', 'mekte'], render: (b) => (b ? 'مقده' : 'مكده') },
  { endings: ['acaklar', 'ecekler'], render: (b) => (b ? 'اجقلر' : 'ه جكلر') },
  { endings: ['트', 'ıyordu', 'iyordu', 'uyordu', 'üyordu'], render: () => 'يوردى' },
  { endings: ['ıyorum', 'iyorum', 'uyorum', 'üyorum'], render: () => 'يورم' },
  { endings: ['ıyorsun', 'iyorsun', 'uyorsun', 'üyorsun'], render: () => 'يورسڭ' },
  { endings: ['ıyoruz', 'iyoruz', 'uyoruz', 'üyoruz'], render: () => 'يورز' },
  { endings: ['ıyorlar', 'iyorlar', 'uyorlar', 'üyorlar'], render: () => 'يورلر' },
  { endings: ['ıyor', 'iyor', 'uyor', 'üyor', 'yor'], render: () => 'يور' },
  { endings: ['dılar', 'diler', 'dular', 'düler', 'tılar', 'tiler', 'tular', 'tüler'], render: () => 'ديلر' },
  { endings: ['dık', 'dik', 'duk', 'dük', 'tık', 'tik', 'tuk', 'tük'], render: (b) => (b ? 'دق' : 'دك') },
  { endings: ['dım', 'dim', 'dum', 'düm', 'tım', 'tim', 'tum', 'tüm'], render: () => 'دم' },
  { endings: ['dın', 'din', 'dun', 'dün', 'tın', 'tin', 'tun', 'tün'], render: () => 'دڭ' },
  { endings: ['mıştır', 'miştir', 'muştur', 'müştür'], render: () => 'مشدر' },
  { endings: ['mış', 'miş', 'muş', 'müş'], render: () => 'مش' },
  { endings: ['acak', 'ecek'], render: (b) => (b ? 'اجق' : 'ه جك') },
  { endings: ['mak', 'mek'], render: (b) => (b ? 'مق' : 'مك') },
  { endings: ['malı', 'meli'], render: () => 'مالى' },
  { endings: ['sın', 'sin', 'sun', 'sün'], render: () => 'سون' },
  { endings: ['ınız', 'iniz', 'unuz', 'ünüz', 'yınız', 'yiniz'], render: () => 'يڭز' },
  { endings: ['alım', 'elim', 'yalım', 'yelim'], render: (b) => (b ? 'الم' : 'ه لم') },
  { endings: ['arak', 'erek', 'yarak', 'yerek'], render: (b) => (b ? 'ارق' : 'ه رك') },
  { endings: ['an', 'en', 'yan', 'yen'], render: (b) => (b ? 'ان' : 'ن') },
  { endings: ['dı', 'di', 'du', 'dü', 'tı', 'ti', 'tu', 'tü'], render: () => 'دى' },
  { endings: ['ır', 'ir', 'ur', 'ür', 'ar', 'er', 'r'], render: () => 'ر' },
]

/**
 * Ünsüz yumuşaması geri alma adayları (ör. kitab -> kitap, kalb -> kalp, reng -> renk, ağac -> ağaç)
 */
function getStemCandidates(rawStem: string): string[] {
  const candidates = [rawStem]
  if (rawStem.endsWith('b')) candidates.push(rawStem.slice(0, -1) + 'p')
  if (rawStem.endsWith('c')) candidates.push(rawStem.slice(0, -1) + 'ç')
  if (rawStem.endsWith('d')) candidates.push(rawStem.slice(0, -1) + 't')
  if (rawStem.endsWith('ğ')) {
    candidates.push(rawStem.slice(0, -1) + 'k')
  }
  if (rawStem.endsWith('g')) candidates.push(rawStem.slice(0, -1) + 'k')
  // Ünlü düşmesi adayları (gönl -> gönül, ömr -> ömür, akl -> akıl, fikr -> fikir, sabr -> sabır)
  if (rawStem === 'gönl') candidates.push('gönül')
  if (rawStem === 'ömr') candidates.push('ömür')
  if (rawStem === 'akl') candidates.push('akıl')
  if (rawStem === 'fikr') candidates.push('fikir')
  if (rawStem === 'sabr') candidates.push('sabır')
  if (rawStem === 'şükr') candidates.push('şükür')
  if (rawStem === 'hüzn') candidates.push('hüzün')
  if (rawStem === 'vakt') candidates.push('vakit')
  if (rawStem === 'ism') candidates.push('isim')
  if (rawStem === 'şehr') candidates.push('şehir')
  if (rawStem === 'oğl') candidates.push('oğul')
  if (rawStem === 'burn') candidates.push('burun')
  if (rawStem === 'ağz') candidates.push('ağız')
  return candidates
}

/**
 * İki Osmanlıca parçayı birleştirirken he (ه) sonrası bitişmeme kuralını korur
 */
function joinStemAndSuffix(otaStem: string, otaSuffix: string): string {
  if (!otaSuffix) return otaStem
  // Sonu 'ه' (güzel he) ile biten kelimelere ek geldiğinde ayrı/ZWNJ ile yazılır (ör. صحيفه + لر -> صحيفه‌لر)
  if (otaStem.endsWith('ه') && !otaSuffix.startsWith(' ')) {
    return otaStem + '\u200C' + otaSuffix
  }
  // Sonu 'ى' ve ek 'ى' ile başlıyorsa kaynaştırma
  return otaStem + otaSuffix
}

/**
 * Sözlükte bulunmayan Türkçe kelimeler için ünlü uyumlu fonetik-imlâ dönüşümü.
 * Arap/Osmanlı imlâsında şeddeli (çift) ünsüzler iki ayrı harf olarak yazılmaz (ör. mm -> م, yy -> ی, ll -> ل).
 */
export function phoneticTurkishToOttoman(word: string): string {
  if (!word) return ''
  // Çift (şeddeli) ünsüzleri tek ünsüze indirge (mm -> m, yy -> y, ll -> l vb.)
  const rawLower = toTurkishLower(word)
  const w = rawLower.replace(/([bcçdfgğhjklmnprsştvyz])\1+/g, '$1')
  let out = ''

  for (let i = 0; i < w.length; i++) {
    const ch = w[i]
    const prev = i > 0 ? w[i - 1] : undefined
    const next = i < w.length - 1 ? w[i + 1] : undefined
    const isFirst = i === 0
    const isLast = i === w.length - 1

    // Yerel ünlü uyumu: yakındaki ünlüye göre kalın/ince seçimi
    let localBack = isBackWord(w)
    if (next && BACK_VOWELS.has(next)) localBack = true
    else if (next && FRONT_VOWELS.has(next)) localBack = false
    else if (prev && BACK_VOWELS.has(prev)) localBack = true
    else if (prev && FRONT_VOWELS.has(prev)) localBack = false

    // Ünlüler (Hurûf-ı İmlâ)
    if (ch === 'a' || ch === 'â') {
      out += isFirst ? 'آ' : 'ا'
      continue
    }
    if (ch === 'e') {
      if (isFirst) {
        out += 'ا'
      } else if (isLast) {
        out += 'ه'
      }
      continue
    }
    if (ch === 'ı' || ch === 'i' || ch === 'î') {
      // Kendinden önce veya sonra 'y' varsa ikinci bir 'ی' üretme (ör. seyyid -> سید, iyi -> ایی)
      if (prev === 'y' || (!isLast && next === 'y')) {
        if (isFirst) out += 'ا'
        continue
      }
      out += isFirst ? 'اي' : 'ى'
      continue
    }
    if (ch === 'o' || ch === 'ö' || ch === 'u' || ch === 'ü' || ch === 'û') {
      if (prev === 'v') continue
      out += isFirst ? 'او' : 'و'
      continue
    }

    // Ünsüzler
    switch (ch) {
      case 'b':
        out += 'ب'
        break
      case 'p':
        out += 'پ'
        break
      case 'c':
        out += 'ج'
        break
      case 'ç':
        out += 'چ'
        break
      case 'd':
        out += 'د'
        break
      case 't':
        out += localBack && isFirst ? 'ط' : 'ت'
        break
      case 'f':
        out += 'ف'
        break
      case 'v':
        out += 'و'
        break
      case 'g':
        out += localBack ? 'غ' : 'گ'
        break
      case 'ğ':
        out += localBack ? 'غ' : 'گ'
        break
      case 'h':
        out += 'ه'
        break
      case 'j':
        out += 'ژ'
        break
      case 'k':
        out += localBack ? 'ق' : 'ك'
        break
      case 'l':
        out += 'ل'
        break
      case 'm':
        out += 'م'
        break
      case 'n':
        out += 'ن'
        break
      case 'ñ':
        out += 'ڭ'
        break
      case 'r':
        out += 'ر'
        break
      case 's':
        out += localBack && isFirst ? 'ص' : 'س'
        break
      case 'ş':
        out += 'ش'
        break
      case 'y':
        out += 'ى'
        break
      case 'z':
        out += 'ز'
        break
      case "'":
      case '’':
        // Kesme işareti Osmanlıcada yazılmaz, ek doğrudan birleşir
        break
      default:
        if (!isVowel(ch)) out += ch
        break
    }
  }

  // Kelime içi 'ى' harflerini bağlanabilir Arap/Fars ye'si (ي / ی) formuna normalize et:
  // Aref Ruqaa'da U+064A (ي) noktalı, U+06CC (ی) Fars/Osmanlı ye'sidir (sonda noktasız, başta/ortada iki noktalı!)
  // Osmanlı Türkçesinde tam olarak U+06CC (ی) bu davranışı sergiler!
  return normalizeOttomanYeh(out)
}

/**
 * Osmanlı Türkçesi imlâsında 'ى' (U+0649 Alef Maksura) kelime ortasında kendinden sonrakine bitişmez!
 * Oysa Fars/Osmanlı Ye'si U+06CC (ی) başta ve ortada iki noktalı bitişir (بيلير), sonda noktasız (گوزل -> يازى -> ی) durur!
 * Bu fonksiyon Türkçe dönüşüm çıktısındaki U+0649 harflerini U+06CC'ye çevirir (Arapça özel kelimeler hariç).
 */
export function normalizeOttomanYeh(otaWord: string): string {
  return otaWord.replace(/ى/g, 'ی')
}

export type ExplanationMethod =
  | 'phrase'
  | 'dictionary'
  | 'nominal-suffix'
  | 'verb-suffix'
  | 'apostrophe'
  | 'phonetic'

export interface OttomanWordExplanation {
  id: string
  source: string
  ottoman: string
  method: ExplanationMethod
  methodLabel: string
  breakdown?: {
    stemSource: string
    stemOttoman: string
    suffixSource: string
    suffixOttoman: string
  }
  rules: string[]
}

function buildPhoneticRules(cleaned: string): string[] {
  const rules: string[] = []
  const reduced = cleaned.replace(/([bcçdfgğhjklmnprsştvyz])\1+/g, '$1')
  if (reduced !== cleaned) {
    rules.push('Çift (şeddeli) ünsüzler Osmanlı imlâsında tek harfe indirgenir (ör. mm → م, ll → ل).')
  }

  const back = isBackWord(reduced)
  if (reduced.includes('k')) {
    rules.push(
      back
        ? 'Kalın ünlü uyumuyla "k" sesi ق (Kaf) harfiyle yazıldı.'
        : 'İnce ünlü uyumuyla "k" sesi ك (Kef) harfiyle yazıldı.'
    )
  }
  if (reduced.includes('g') || reduced.includes('ğ')) {
    rules.push(
      back
        ? 'Kalın ünlü uyumuyla "g/ğ" sesi غ (Gayn) harfiyle yazıldı.'
        : 'İnce ünlü uyumuyla "g/ğ" sesi گ (Gef) harfiyle yazıldı.'
    )
  }
  if (reduced.startsWith('t') && isBackWord(reduced.slice(0, 2))) {
    rules.push('Kelime başında kalın ünlü yanında "t" sesi ط (Tı) olarak yazıldı.')
  } else if (reduced.startsWith('s') && isBackWord(reduced.slice(0, 2))) {
    rules.push('Kelime başında kalın ünlü yanında "s" sesi ص (Sad) olarak yazıldı.')
  }

  const vowelHints: string[] = []
  if (/[aâ]/.test(reduced)) vowelHints.push('a/â → ا (başta آ)')
  if (/e/.test(reduced)) vowelHints.push('e → başta ا, sonda ه (ortada okutucusuz)')
  if (/[ıiî]/.test(reduced)) vowelHints.push('ı/i → okutucu ی (başta اي)')
  if (/[oöuüû]/.test(reduced)) vowelHints.push('o/ö/u/ü → okutucu و (başta او)')
  if (vowelHints.length > 0) {
    rules.push(`Hurûf-ı İmlâ (okutucu harfler): ${vowelHints.join('; ')}.`)
  }

  if (rules.length === 0) {
    rules.push('Türkçe ses değerine karşılık gelen standart Osmanlıca harfler kullanıldı.')
  }
  return rules
}

interface WordConversionResult {
  ottoman: string
  explanation: Omit<OttomanWordExplanation, 'id' | 'source'>
}

function resolveTurkishWordToOttoman(rawWord: string): WordConversionResult {
  const cleaned = toTurkishLower(rawWord.replace(/['’]/g, ''))
  if (!cleaned) {
    return {
      ottoman: '',
      explanation: {
        ottoman: '',
        method: 'phonetic',
        methodLabel: 'Fonetik İmlâ',
        rules: [],
      },
    }
  }

  // 1. Doğrudan sözlük eşleşmesi
  if (OTTOMAN_DICTIONARY[cleaned]) {
    const ottoman = normalizeOttomanYeh(OTTOMAN_DICTIONARY[cleaned])
    const hasClassicalLetter = /[ثحخذصضطظعغقأإآةء]/.test(ottoman)
    return {
      ottoman,
      explanation: {
        ottoman,
        method: 'dictionary',
        methodLabel: 'Sözlük Eşleşmesi',
        rules: [
          hasClassicalLetter
            ? 'Klasik Osmanlıca imlâ sözlüğünden Arapça/Farsça köken harfleri korunarak alındı.'
            : 'Osmanlı Türkçesi imlâ sözlüğünden geleneksel yazımıyla alındı.',
        ],
      },
    }
  }

  // 2. İsim / Sıfat Kök + Ek çözümlemesi
  for (const rule of NOMINAL_SUFFIX_RULES) {
    for (const ending of rule.endings) {
      if (cleaned.length > ending.length + 1 && cleaned.endsWith(ending)) {
        const rawStem = cleaned.slice(0, cleaned.length - ending.length)
        const back = isBackWord(rawStem)
        for (const cand of getStemCandidates(rawStem)) {
          if (OTTOMAN_DICTIONARY[cand]) {
            const stemOta = normalizeOttomanYeh(OTTOMAN_DICTIONARY[cand])
            const suffixOta = normalizeOttomanYeh(rule.render(back))
            const ottoman = joinStemAndSuffix(stemOta, suffixOta)
            const rules = ['Kök sözlükten alınıp kalıplaşmış Osmanlıca çekim/yapım eki bağlandı.']
            if (cand !== rawStem) {
              rules.push(`Kök değişimi çözüldü (${rawStem} → ${cand}).`)
            }
            if (stemOta.endsWith('ه')) {
              rules.push('Sonu güzel he (ه) ile bittiği için ek bitişmeden ayrıldı.')
            }
            return {
              ottoman,
              explanation: {
                ottoman,
                method: 'nominal-suffix',
                methodLabel: 'İsim Kökü + Ek',
                breakdown: {
                  stemSource: cand,
                  stemOttoman: stemOta,
                  suffixSource: ending,
                  suffixOttoman: suffixOta,
                },
                rules,
              },
            }
          }
        }
      }
    }
  }

  // 3. Fiil Kök + Çekim Eki çözümlemesi
  for (const rule of VERB_SUFFIX_RULES) {
    for (const ending of rule.endings) {
      if (cleaned.length >= ending.length + 2 && cleaned.endsWith(ending)) {
        const rawStem = cleaned.slice(0, cleaned.length - ending.length)
        const back = isBackWord(rawStem)
        const stemCandidates = [rawStem, ...getStemCandidates(rawStem)]
        for (const cand of stemCandidates) {
          if (OTTOMAN_VERB_ROOTS[cand]) {
            const stemOta = normalizeOttomanYeh(OTTOMAN_VERB_ROOTS[cand])
            const suffixOta = normalizeOttomanYeh(rule.render(back))
            const ottoman = joinStemAndSuffix(stemOta, suffixOta)
            const rules = ['Fiil kökü sözlükten alınıp kip/zaman eki kalın-ince uyumuna göre eklendi.']
            if (cand !== rawStem) {
              rules.push(`Kök değişimi çözüldü (${rawStem} → ${cand}).`)
            }
            return {
              ottoman,
              explanation: {
                ottoman,
                method: 'verb-suffix',
                methodLabel: 'Fiil Kökü + Ek',
                breakdown: {
                  stemSource: `${cand}-`,
                  stemOttoman: stemOta,
                  suffixSource: ending,
                  suffixOttoman: suffixOta,
                },
                rules,
              },
            }
          }
        }
      }
    }
  }

  // 4. Kesme işaretiyle ayrılmış özel isim ekleri (ör. Ahmet'ten -> احمددن, İzmir'de -> ازميرده)
  if (rawWord.includes("'") || rawWord.includes('’')) {
    const parts = rawWord.split(/['’]/)
    if (parts.length === 2 && parts[0].length >= 2 && parts[1].length >= 1) {
      const rawStem = toTurkishLower(parts[0])
      const rawSuffix = toTurkishLower(parts[1])
      const back = isBackWord(rawStem)
      const stemOta = OTTOMAN_DICTIONARY[rawStem]
        ? normalizeOttomanYeh(OTTOMAN_DICTIONARY[rawStem])
        : phoneticTurkishToOttoman(rawStem)
      for (const rule of NOMINAL_SUFFIX_RULES) {
        if (rule.endings.includes(rawSuffix)) {
          const suffixOta = normalizeOttomanYeh(rule.render(back))
          const ottoman = joinStemAndSuffix(stemOta, suffixOta)
          return {
            ottoman,
            explanation: {
              ottoman,
              method: 'apostrophe',
              methodLabel: 'Özel İsim + Ek',
              breakdown: {
                stemSource: parts[0],
                stemOttoman: stemOta,
                suffixSource: `'${parts[1]}`,
                suffixOttoman: suffixOta,
              },
              rules: [
                'Osmanlı Türkçesinde kesme işareti yazılmaz; çekim eki doğrudan kuralına göre bağlanır.',
              ],
            },
          }
        }
      }
    }
  }

  // 5. Tam fonetik-imlâ dönüşümü
  const ottoman = phoneticTurkishToOttoman(cleaned)
  return {
    ottoman,
    explanation: {
      ottoman,
      method: 'phonetic',
      methodLabel: 'Fonetik İmlâ',
      rules: buildPhoneticRules(cleaned),
    },
  }
}

export function convertTurkishWordToOttoman(rawWord: string): string {
  return resolveTurkishWordToOttoman(rawWord).ottoman
}

const PUNCTUATION_MAP: Record<string, string> = {
  ',': '،',
}

const PUNCTUATION_CLASS = '[.,;:!?¡¿…·•"\'’‘“”„«»‹›`()\\[\\]{}/\\\\،؛؟۔‐‑‒–—―-]'
const PUNCTUATION_RUN_RE = new RegExp(
  `[ \\t]*(?:(?:(?<![0-9٠-٩])${PUNCTUATION_CLASS}|${PUNCTUATION_CLASS}(?![0-9٠-٩]))[ \\t]*)+`,
  'g'
)

/**
 * Rik'a levhasında noktalama işareti gösterilmez; işaretin yerine tek boşluk kalır.
 * Rakam arasındaki ayraçlar (12.05.2026, 5,6) ve âyet parantezleri (﴿ ﴾) korunur.
 */
export function stripPunctuation(text: string): string {
  return text
    .split('\n')
    .map((line) =>
      line.replace(PUNCTUATION_RUN_RE, (match, offset: number) =>
        offset === 0 || offset + match.length === line.length ? '' : ' '
      )
    )
    .join('\n')
}

const DIGIT_MAP: Record<string, string> = {
  '0': '٠',
  '1': '١',
  '2': '٢',
  '3': '٣',
  '4': '٤',
  '5': '٥',
  '6': '٦',
  '7': '٧',
  '8': '٨',
  '9': '٩',
}

export interface ConvertOptions {
  mode: InputLanguageMode
  removeHarakat: boolean
}

type LineSegment =
  | { kind: 'phrase'; source: string; ottoman: string }
  | { kind: 'text'; text: string }

function buildPhraseRegex(phrase: string): RegExp {
  const escaped = phrase
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/i/g, '[iİ]')
    .replace(/ı/g, '[ıI]')
    .replace(/ş/g, '[şŞ]')
    .replace(/ğ/g, '[ğĞ]')
    .replace(/ü/g, '[üÜ]')
    .replace(/ö/g, '[öÖ]')
    .replace(/ç/g, '[çÇ]')
    .replace(/â/g, '[âÂaA]')
  return new RegExp(
    `(?<![a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ])${escaped}(?![a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ])`,
    'gi'
  )
}

function segmentLineWithPhrases(line: string): LineSegment[] {
  let segments: LineSegment[] = [{ kind: 'text', text: line }]
  for (const [phrase, otaPhrase] of OTTOMAN_PHRASES) {
    const re = buildPhraseRegex(phrase)
    const nextSegments: LineSegment[] = []
    for (const seg of segments) {
      if (seg.kind !== 'text') {
        nextSegments.push(seg)
        continue
      }
      let lastIdx = 0
      re.lastIndex = 0
      let match: RegExpExecArray | null
      while ((match = re.exec(seg.text)) !== null) {
        if (match.index > lastIdx) {
          nextSegments.push({ kind: 'text', text: seg.text.slice(lastIdx, match.index) })
        }
        nextSegments.push({ kind: 'phrase', source: match[0], ottoman: otaPhrase })
        lastIdx = match.index + match[0].length
      }
      if (lastIdx < seg.text.length) {
        nextSegments.push({ kind: 'text', text: seg.text.slice(lastIdx) })
      }
    }
    segments = nextSegments
  }
  return segments
}

export function convertToRikaScript(input: string, options: ConvertOptions): string {
  if (!input) return ''

  const working = input

  if (options.mode === 'direct-arabic') {
    const cleaned = options.removeHarakat ? stripHarakat(working) : working
    return toEasternDigits(stripPunctuation(cleaned))
  }

  // Satır satır işle (çok satırlı beyit ve metin düzenini koru)
  const lines = working.split('\n')
  const convertedLines = lines.map((line) =>
    segmentLineWithPhrases(line)
      .map((seg) => {
        if (seg.kind === 'phrase') {
          return options.removeHarakat ? stripHarakat(seg.ottoman) : seg.ottoman
        }
        const tokens = seg.text.match(
          /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+|[a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ'’]+|[0-9]+|\s+|[^\s]/g
        )
        if (!tokens) return ''

        return tokens
          .map((tok) => {
            if (ARABIC_SCRIPT_RE.test(tok)) {
              return options.removeHarakat ? stripHarakat(tok) : tok
            }
            if (LATIN_LETTER_RE.test(tok)) {
              const converted = convertTurkishWordToOttoman(tok)
              return options.removeHarakat ? stripHarakat(converted) : converted
            }
            if (/^[0-9]+$/.test(tok)) {
              return toEasternDigits(tok)
            }
            if (PUNCTUATION_MAP[tok]) {
              return PUNCTUATION_MAP[tok]
            }
            return tok
          })
          .join('')
      })
      .join('')
  )

  return stripPunctuation(convertedLines.join('\n'))
}

/**
 * Türkçe metindeki her kalıp ifade ve kelime için "Neden Böyle Yazıldı?"
 * Osmanlıca imlâ çözümlemesi üretir.
 */
export function explainOttomanConversion(
  input: string,
  options: ConvertOptions
): OttomanWordExplanation[] {
  if (!input || options.mode === 'direct-arabic') return []

  const results: OttomanWordExplanation[] = []
  let idx = 0

  for (const line of input.split('\n')) {
    for (const seg of segmentLineWithPhrases(line)) {
      if (seg.kind === 'phrase') {
        const ottoman = options.removeHarakat ? stripHarakat(seg.ottoman) : seg.ottoman
        results.push({
          id: `w-${idx++}`,
          source: seg.source,
          ottoman,
          method: 'phrase',
          methodLabel: 'Kalıp İfade',
          rules: [
            'Kalıplaşmış Osmanlıca/Arapça terkip veya deyim olarak deyimler sözlüğünden doğrudan alındı.',
          ],
        })
        continue
      }

      const tokens = seg.text.match(/[a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ'’]+/g)
      if (!tokens) continue

      for (const tok of tokens) {
        const resolved = resolveTurkishWordToOttoman(tok)
        const ottoman = options.removeHarakat ? stripHarakat(resolved.ottoman) : resolved.ottoman
        if (!ottoman) continue
        results.push({
          ...resolved.explanation,
          id: `w-${idx++}`,
          source: tok,
          ottoman,
        })
      }
    }
  }

  return results
}
