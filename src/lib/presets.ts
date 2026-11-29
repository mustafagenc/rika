/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
export type PresetCategory =
  | 'Dualar & Salavatlar'
  | 'Klasik Levhalar'
  | 'Ayet & Hadisler'
  | 'Tasavvuf & Divan'
  | 'Osmanlıca Edebi'

export const PRESET_CATEGORIES: PresetCategory[] = [
  'Dualar & Salavatlar',
  'Klasik Levhalar',
  'Ayet & Hadisler',
  'Tasavvuf & Divan',
  'Osmanlıca Edebi',
]

export interface SamplePreset {
  id: string
  category: PresetCategory
  title: string
  input: string
  mode: 'tr-to-ota' | 'direct-arabic'
  note: string
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  // Dualar & Salavatlar
  {
    id: 'salavat-uzun',
    category: 'Dualar & Salavatlar',
    title: 'Salavat-ı Şerîfe (Türkçe Okunuş)',
    input: 'Allahumme salli ve sellim ala seyyidina muhammedin ve ala ali seyyidina muhammed',
    mode: 'tr-to-ota',
    note: 'Allâhümme salli ve sellim alâ seyyidinâ Muhammedin ve alâ âli seyyidinâ Muhammed',
  },
  {
    id: 'besmele',
    category: 'Dualar & Salavatlar',
    title: 'Besmele-i Şerîfe',
    input: 'بسم الله الرحمن الرحيم',
    mode: 'direct-arabic',
    note: 'Rahmân ve Rahîm olan Allah\'ın adıyla',
  },
  {
    id: 'rabbi-yessir',
    category: 'Dualar & Salavatlar',
    title: 'Rabbi Yessir Duası',
    input: 'رب يسر ولا تعسر رب تمم بالخير',
    mode: 'direct-arabic',
    note: 'Rabbim kolaylaştır, zorlaştırma; Rabbim hayırla tamamla (Hat meşkine başlangıç duası)',
  },
  {
    id: 'kelime-i-tevhid',
    category: 'Dualar & Salavatlar',
    title: 'Kelime-i Tevhîd',
    input: 'لا إله إلا الله محمد رسول الله',
    mode: 'direct-arabic',
    note: 'Allah\'tan başka ilâh yoktur, Muhammed O\'nun elçisidir',
  },
  {
    id: 'hasbunallah',
    category: 'Dualar & Salavatlar',
    title: 'Hasbünallâhü ve Ni\'mel Vekîl',
    input: 'حسبنا الله ونعم الوكيل',
    mode: 'direct-arabic',
    note: 'Allah bize yeter, O ne güzel vekildir',
  },
  {
    id: 'la-havle',
    category: 'Dualar & Salavatlar',
    title: 'Lâ Havle Velâ Kuvvete İllâ Billâh',
    input: 'لا حول ولا قوة إلا بالله العلي العظيم',
    mode: 'direct-arabic',
    note: 'Güç ve kuvvet ancak yüce ve büyük olan Allah\'ın yardımıyladır',
  },
  {
    id: 'rabbena-atina',
    category: 'Dualar & Salavatlar',
    title: 'Rabbenâ Âtinâ Duası',
    input: 'ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار',
    mode: 'direct-arabic',
    note: 'Rabbimiz! Bize dünyada da iyilik ver, ahirette de iyilik ver',
  },

  // Klasik Levhalar
  {
    id: 'bu-da-gecer',
    category: 'Klasik Levhalar',
    title: 'Bu da geçer yâ Hû',
    input: 'Bu da geçer ya Hu',
    mode: 'tr-to-ota',
    note: 'Geleneksel Osmanlı dergâh ve hat levhası ibaresi',
  },
  {
    id: 'edeb-ya-hu',
    category: 'Klasik Levhalar',
    title: 'Edeb Yâ Hû',
    input: 'ادب يا هو',
    mode: 'direct-arabic',
    note: 'Tasavvuf ve hat geleneğinin en bilinen levha sözlerinden',
  },
  {
    id: 'hos-gor-ya-hu',
    category: 'Klasik Levhalar',
    title: 'Hoş gör yâ Hû',
    input: 'Hoş gör ya Hu',
    mode: 'tr-to-ota',
    note: 'Müsamaha ve gönül genişliğini öğütleyen klasik levha sözü',
  },
  {
    id: 'hic',
    category: 'Klasik Levhalar',
    title: 'Hiç (هيچ)',
    input: 'هيچ',
    mode: 'direct-arabic',
    note: 'Tevazu ve faniliği simgeleyen klasik tek kelimelik levha',
  },
  {
    id: 'tevekkeltu',
    category: 'Klasik Levhalar',
    title: 'Tevekkeltü Alallah',
    input: 'توكلت على الله',
    mode: 'direct-arabic',
    note: 'Allah\'a tevekkül ettim, O\'na güvendim',
  },
  {
    id: 'masallah-kan',
    category: 'Klasik Levhalar',
    title: 'Mâşâallâhü Kân',
    input: 'ما شاء الله كان وما لم يشأ لم يكن',
    mode: 'direct-arabic',
    note: 'Allah ne dilerse olur, dilemediği ise olmaz',
  },
  {
    id: 'sabir-sukur',
    category: 'Klasik Levhalar',
    title: 'Sabır ve Şükür Saadettir',
    input: 'Sabır ve şükür saadettir',
    mode: 'tr-to-ota',
    note: 'Klasik Osmanlıca ahlâk ve hikmet ibaresi',
  },

  // Ayet & Hadisler
  {
    id: 'insirah',
    category: 'Ayet & Hadisler',
    title: 'İnşirah Sûresi 5–6. Âyetler',
    input: 'فإن مع العسر يسرا\nإن مع العسر يسرا',
    mode: 'direct-arabic',
    note: 'Şüphesiz her güçlükle beraber bir kolaylık vardır',
  },
  {
    id: 'rad-28',
    category: 'Ayet & Hadisler',
    title: 'Ra\'d Sûresi 28. Âyet',
    input: 'ألا بذكر الله تطمئن القلوب',
    mode: 'direct-arabic',
    note: 'Bilesiniz ki kalpler ancak Allah\'ı anmakla huzur bulur',
  },
  {
    id: 'bakara-153',
    category: 'Ayet & Hadisler',
    title: 'Bakara Sûresi 153. Âyet',
    input: 'إن الله مع الصابرين',
    mode: 'direct-arabic',
    note: 'Şüphesiz Allah sabredenlerle beraberdir',
  },
  {
    id: 'hadis-niyet',
    category: 'Ayet & Hadisler',
    title: 'Hadîs-i Şerîf — Ameller Niyetlere Göredir',
    input: 'إنما الأعمال بالنيات',
    mode: 'direct-arabic',
    note: 'Ameller ancak niyetlere göredir (Buhârî)',
  },
  {
    id: 'hadis-kolaylastirin',
    category: 'Ayet & Hadisler',
    title: 'Hadîs-i Şerîf — Kolaylaştırınız',
    input: 'يسروا ولا تعسروا وبشروا ولا تنفروا',
    mode: 'direct-arabic',
    note: 'Kolaylaştırınız, zorlaştırmayınız; müjdeleyiniz, nefret ettirmeyiniz',
  },
  {
    id: 'hadis-guzel-soz',
    category: 'Ayet & Hadisler',
    title: 'Hadîs-i Şerîf — Güzel Söz Sadakadır',
    input: 'الكلمة الطيبة صدقة',
    mode: 'direct-arabic',
    note: 'Güzel söz sadakadır',
  },
  {
    id: 'el-ilm-nur',
    category: 'Ayet & Hadisler',
    title: 'El-İlmü Nûrun',
    input: 'العلم نور والجهل ظلام',
    mode: 'direct-arabic',
    note: 'İlim aydınlıktır, cehalet karanlıktır',
  },

  // Tasavvuf & Divan
  {
    id: 'yunus-ilim',
    category: 'Tasavvuf & Divan',
    title: 'Yunus Emre — İlim İlim Bilmektir',
    input: 'İlim ilim bilmektir\nİlim kendin bilmektir',
    mode: 'tr-to-ota',
    note: 'Yunus Emre Divânı\'ndan meşhur beyit',
  },
  {
    id: 'yunus-sevelim',
    category: 'Tasavvuf & Divan',
    title: 'Yunus Emre — Sevelim Sevilelim',
    input: 'Gelin tanış olalım, işi kolay kılalım\nSevelim sevilelim, dünya kimseye kalmaz',
    mode: 'tr-to-ota',
    note: 'Yunus Emre\'den muhabbet ve kardeşlik çağrısı',
  },
  {
    id: 'fuzuli-ask',
    category: 'Tasavvuf & Divan',
    title: 'Fuzûlî — Aşk İmiş Her Ne Var Âlemde',
    input: 'Aşk imiş her ne var alemde\nİlim bir kıyl ü kal imiş ancak',
    mode: 'tr-to-ota',
    note: 'Fuzûlî\'nin meşhur beyiti',
  },
  {
    id: 'seyh-galib',
    category: 'Tasavvuf & Divan',
    title: 'Şeyh Gâlib — Hoşça Bak Zâtına',
    input: 'Hoşça bak zatına kim zübde-i alemsin sen',
    mode: 'tr-to-ota',
    note: 'Kendine hoşça bak ki âlemin özü sensin',
  },
  {
    id: 'baki-hos-sada',
    category: 'Tasavvuf & Divan',
    title: 'Bâkî — Bir Hoş Sadâ',
    input: 'Baki kalan bu kubbede bir hoş sada imiş',
    mode: 'tr-to-ota',
    note: 'Bâkî\'nin Âvâzeyi Bu Âleme Dâvûd Gibi Sal gazelinden',
  },
  {
    id: 'mevlana-gel',
    category: 'Tasavvuf & Divan',
    title: 'Hz. Mevlânâ — Ne Olursan Ol Yine Gel',
    input: 'Ne olursan ol yine gel',
    mode: 'tr-to-ota',
    note: 'Ümit ve tövbe kapısının açıklığını anlatan veciz söz',
  },

  // Osmanlıca Edebi & Günlük
  {
    id: 'gonul-soz',
    category: 'Osmanlıca Edebi',
    title: 'Gönülden Gönüle Yol Vardır',
    input: 'Gönülden gönüle yol vardır,\nsana selam olsun dost.',
    mode: 'tr-to-ota',
    note: 'Sağır kef (ڭ) harfinin Rik\'a hattındaki özgün yazılımı',
  },
  {
    id: 'istanbul-hat',
    category: 'Osmanlıca Edebi',
    title: 'İstanbul & Hüsn-i Hat',
    input: 'İstanbulda güzel bir sabah,\nkalem ve kağıt ile meşk.',
    mode: 'tr-to-ota',
    note: 'Şehir ve sanat kelimelerinin klasik Osmanlıca imlâsı',
  },
  {
    id: 'hayirli-gunler',
    category: 'Osmanlıca Edebi',
    title: 'Hayırlı ve Bereketli Günler',
    input: 'Hayırlı, huzurlu ve bereketli günler olsun.',
    mode: 'tr-to-ota',
    note: 'Günlük tebrik ve iyi dilek cümlesi',
  },
  {
    id: 'dostluk-vefa',
    category: 'Osmanlıca Edebi',
    title: 'Hakiki Dost & Vefa',
    input: 'Hakiki dost, gönülden seven ve vefa gösterendir.',
    mode: 'tr-to-ota',
    note: 'Dostluk ve vefa üzerine Osmanlıca cümle',
  },
]
