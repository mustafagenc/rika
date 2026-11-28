export interface SamplePreset {
  id: string
  category: 'Osmanlıca (Türkçe Giriş)' | 'Klasik Levhalar' | 'Arapça İbareler'
  title: string
  input: string
  mode: 'tr-to-ota' | 'direct-arabic'
  note?: string
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'bu-da-gecer',
    category: 'Osmanlıca (Türkçe Giriş)',
    title: 'Bu da geçer yâ Hû',
    input: 'Bu da geçer ya Hu',
    mode: 'tr-to-ota',
    note: 'Klasik dergâh ve hat levhası ibaresi',
  },
  {
    id: 'yunus-emre',
    category: 'Osmanlıca (Türkçe Giriş)',
    title: 'Yunus Emre — İlim İlim Bilmektir',
    input: 'İlim ilim bilmektir\nİlim kendin bilmektir',
    mode: 'tr-to-ota',
    note: 'Yunus Emre beyiti (kök + ek çözümlemeli Osmanlı Türkçesi)',
  },
  {
    id: 'gonul-soz',
    category: 'Osmanlıca (Türkçe Giriş)',
    title: 'Gönülden Gönüle Yol Vardır',
    input: 'Gönülden gönüle yol vardır,\nsana selam olsun dost.',
    mode: 'tr-to-ota',
    note: 'Sağır kef (ڭ) harfinin Rik\'a hattındaki özgün yazılımı',
  },
  {
    id: 'istanbul-hat',
    category: 'Osmanlıca (Türkçe Giriş)',
    title: 'İstanbul & Hüsn-i Hat',
    input: 'İstanbulda güzel bir sabah,\nkalem ve kağıt ile meşk.',
    mode: 'tr-to-ota',
    note: 'Şehir ve sanat kelimelerinin klasik imlâsı',
  },
  {
    id: 'edeb-ya-hu',
    category: 'Klasik Levhalar',
    title: 'Edeb Yâ Hû (ادب يا هو)',
    input: 'ادب يا هو',
    mode: 'direct-arabic',
    note: 'Klasik Rik\'a istifi için kısa levha sözü',
  },
  {
    id: 'besmele',
    category: 'Arapça İbareler',
    title: 'Besmele-i Şerîfe',
    input: 'بسم الله الرحمن الرحيم',
    mode: 'direct-arabic',
    note: 'Rik\'a hattının karakteristik sin/mim/ha bağlarıyla Besmele',
  },
  {
    id: 'rabbi-yessir',
    category: 'Arapça İbareler',
    title: 'Rabbi Yessir Duası',
    input: 'رب يسر ولا تعسر رب تمم بالخير',
    mode: 'direct-arabic',
    note: 'Hat meşkine başlarken yazılan geleneksel dua',
  },
  {
    id: 'el-ilm-nur',
    category: 'Arapça İbareler',
    title: 'El-İlmü Nûrun (العلم نور)',
    input: 'العلم نور والجهل ظلام',
    mode: 'direct-arabic',
    note: 'İlim aydınlıktır, cehalet karanlıktır',
  },
]
