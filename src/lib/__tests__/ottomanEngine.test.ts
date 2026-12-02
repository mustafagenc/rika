import { describe, expect, it } from 'vitest'
import { SAMPLE_PRESETS } from '../presets'
import {
  convertToRikaScript,
  convertTurkishWordToOttoman,
  detectScript,
  explainOttomanConversion,
  normalizeOttomanYeh,
  stripHarakat,
  toTurkishLower,
} from '../ottomanEngine'

describe('ottomanEngine temel yardımcılar', () => {
  it('Türkçe büyük/küçük harf dönüşümünde İ/I ayrımını korur', () => {
    expect(toTurkishLower('İSTANBUL IĞDIR ÇĞÖŞÜÂÎÛ')).toBe('istanbul ığdır çğöşüâîû')
  })

  it('Arapça ve Latin alfabesini doğru algılar', () => {
    expect(detectScript('Selam dostum')).toBe('latin')
    expect(detectScript('بسم الله')).toBe('arabic')
    expect(detectScript('Selam يَا هُو')).toBe('mixed')
  })

  it('harekeleri temizler ve Doğu rakamlarına çevirir', () => {
    expect(stripHarakat('بِسْمِ اللّٰهِ')).toBe('بسم الله')
    expect(convertToRikaScript('1448', { mode: 'direct-arabic', removeHarakat: false })).toBe('١٤٤٨')
  })

  it('U+0649 alef maksura harfini Osmanlı ye’sine (U+06CC) normalize eder', () => {
    expect(normalizeOttomanYeh('گوزلى')).toBe('گوزل\u06CC')
  })
})

describe('ottomanEngine dönüşüm kuralları', () => {
  it('çok kelimeli kalıp ifadeleri doğrudan sözlükten çevirir', () => {
    expect(
      convertToRikaScript('Bismillahirrahmanirrahim', { mode: 'tr-to-ota', removeHarakat: false })
    ).toBe('بسم الله الرحمن الرحيم')
    expect(
      convertToRikaScript('Sallallahu aleyhi ve sellem', { mode: 'tr-to-ota', removeHarakat: false })
    ).toBe('صلى الله عليه وسلم')
  })

  it('isim/sıfat kök + ek çözümlemesinde yumuşama ve güzel he bitişmemesini uygular', () => {
    // Ahmed/Ahmet sözlükte var, kalp/gönül gibi kök + ekler
    expect(convertTurkishWordToOttoman('Ahmet')).toBe('احمد')
    const mustafaLar = convertTurkishWordToOttoman('mustafalar')
    expect(mustafaLar).toContain('مصطف')

    // Sonu güzel he (ه) ile biten sözlük kelimelerinde ZWNJ (U+200C) eklenir
    const haticeLer = convertTurkishWordToOttoman('haticeler')
    expect(haticeLer).toBe('خديجه\u200Cلر')
  })

  it('fiil kökü + çekim eklerini çözer', () => {
    expect(convertTurkishWordToOttoman('seviyorum')).toBe('سئويورم')
    expect(convertTurkishWordToOttoman('gitmek')).toBe('گيتمك')
  })

  it('kesme işaretli özel isim + ekleri kesme olmadan bağlar', () => {
    const ahmetTen = convertTurkishWordToOttoman("Ahmet'ten")
    expect(ahmetTen).toBe('احمددن')
    expect(ahmetTen).not.toContain("'")
  })

  it('sözlük dışı kelimelerde kalın/ince uyumu ve çift ünsüz indirgemesi uygular', () => {
    // Kalın ünlü yanında 'k' -> ق, ince ünlü yanında 'k' -> ك
    expect(convertTurkishWordToOttoman('kaka')).toBe('قاقا')
    expect(convertTurkishWordToOttoman('keke')).toBe('ككه')
    // Çift ünsüz tek ünsüze indirgenir
    expect(convertTurkishWordToOttoman('mamma')).toBe(convertTurkishWordToOttoman('mama'))
  })

  it('nur-ı Hudadan beytini klasik imlâsıyla yazar', () => {
    expect(
      convertToRikaScript('Edeb bir tac imiş nur-ı Hudadan\nGiy ol tacı emin ol her beladan', {
        mode: 'tr-to-ota',
        removeHarakat: false,
      })
    ).toBe('ادب بر تاج ايمش نور خدادن\nگی اول تاجی امین اول هر بلادن')
  })

  it('çok satırlı metinde satır yapısını korur', () => {
    const multi = convertToRikaScript('Birinci satır\nİkinci satır', {
      mode: 'tr-to-ota',
      removeHarakat: false,
    })
    expect(multi.split('\n')).toHaveLength(2)
  })

  it('noktalama işaretlerini Rik’a çıktısında göstermez, kelimeleri birleştirmez', () => {
    const tr = (text: string) => convertToRikaScript(text, { mode: 'auto', removeHarakat: false })
    expect(tr('Gönül, nedir?')).toBe(tr('Gönül nedir'))
    expect(tr('“Gönül”... (nedir)!')).toBe(tr('Gönül nedir'))
    expect(tr('Gönül,nedir')).toBe(tr('Gönül nedir'))
    expect(tr('Gönül — nedir;\nGönül.')).toBe(tr('Gönül nedir\nGönül'))

    const ar = (text: string) =>
      convertToRikaScript(text, { mode: 'direct-arabic', removeHarakat: false })
    expect(ar('بسم الله، الرحمن؟')).toBe('بسم الله الرحمن')
    expect(ar('﴿بسم الله﴾')).toBe('﴿بسم الله﴾')
    expect(ar('12.05.2026.')).toBe('١٢.٠٥.٢٠٢٦')
  })
})

describe('explainOttomanConversion imlâ rehberi', () => {
  it('kalıp, sözlük, isim+ek, fiil+ek, özel isim ve fonetik yollarını doğru sınıflandırır', () => {
    const text = "Bismillahirrahmanirrahim Ahmet seviyorum Haticeler Berlin'de zekaka"
    const items = explainOttomanConversion(text, { mode: 'auto', removeHarakat: false })

    const bySource = new Map(items.map((item) => [item.source, item]))
    expect(bySource.get('Bismillahirrahmanirrahim')?.method).toBe('phrase')
    expect(bySource.get('Ahmet')?.method).toBe('dictionary')
    expect(bySource.get('seviyorum')?.method).toBe('verb-suffix')
    expect(bySource.get('seviyorum')?.breakdown?.suffixSource).toBe('iyorum')
    expect(bySource.get('Haticeler')?.method).toBe('nominal-suffix')
    expect(bySource.get("Berlin'de")?.method).toBe('apostrophe')
    expect(bySource.get('zekaka')?.method).toBe('phonetic')
    expect(bySource.get('zekaka')?.rules.length).toBeGreaterThan(0)
  })

  it('ünlü düşmesi ve ünsüz yumuşaması köklerini doğru eşler ve imlâ rehberinde açıklar', () => {
    const solvedChanges: Array<[string, string]> = [
      ['şehri', 'şehr → şehir'],
      ['ağacı', 'ağac → ağaç'],
    ]

    for (const [word, expectedChange] of solvedChanges) {
      const items = explainOttomanConversion(word, { mode: 'tr-to-ota', removeHarakat: false })
      expect(items).toHaveLength(1)
      expect(items[0].method).toBe('nominal-suffix')
      expect(items[0].ottoman).toBe(convertTurkishWordToOttoman(word))
      expect(items[0].rules.some((r) => r.includes(expectedChange))).toBe(true)
    }

    for (const word of ['aklım', 'gönlüm', 'ömrüm', 'vakti', 'kalbi', 'kitabı', 'rengi']) {
      const items = explainOttomanConversion(word, { mode: 'tr-to-ota', removeHarakat: false })
      expect(items).toHaveLength(1)
      expect(items[0].method).toBe('nominal-suffix')
      expect(items[0].ottoman).toBe(convertTurkishWordToOttoman(word))
    }
  })

  it('hazır örneklerin tamamını Latin harf bırakmadan Rik’a hattına dönüştürür', () => {
    for (const preset of SAMPLE_PRESETS) {
      const converted = convertToRikaScript(preset.input, {
        mode: preset.mode,
        removeHarakat: false,
      })
      expect(converted.trim().length).toBeGreaterThan(0)
      expect(converted).not.toMatch(/[a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ]/)

      if (preset.mode !== 'direct-arabic') {
        const explanations = explainOttomanConversion(preset.input, {
          mode: preset.mode,
          removeHarakat: false,
        })
        expect(explanations.length).toBeGreaterThan(0)
      }
    }
  })

  it('direct-arabic modunda boş açıklama listesi döndürür', () => {
    expect(
      explainOttomanConversion('بسم الله', { mode: 'direct-arabic', removeHarakat: false })
    ).toEqual([])
  })
})
