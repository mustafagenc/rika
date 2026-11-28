# Meşk — Osmanlıca & Arapça Rik'a Hat Atölyesi

Arapça veya Türkçe (Latin ya da Osmanlıca) girilen metinleri **Rik'a (Ruq'ah / رقعة)** hattıyla vektörel olarak şekillendiren, kamış kalem yazılış animasyonu sunan ve yüksek çözünürlüklü levha çıktısı üreten web uygulaması.

## Özellikler

- **Çevrimdışı Türkçe → Osmanlı Türkçesi İmlâ Motoru:** Arapça/Farsça alıntı sözlüğü, asli Türkçe kökler (`ط، ص، ق، غ، ڭ`), ünsüz yumuşaması çözümleyici ve klasik Osmanlıca çekim/yapım ekleri (`لر، ده، دن، ڭ، مق/مك` vb.) ile API anahtarı gerektirmeden dönüşüm yapar.
- **Özel Osmanlıca Rik'a Fontu:** Açık kaynak *Aref Ruqaa* fontuna Osmanlı Türkçesindeki **Kâf-ı Nûnî / Sağır Kef (`ڭ` — U+06AD)** harfi, Rik'a hattının özgün üç nokta kemeriyle doğal OpenType (`ccmp` + `mark`) kuralı olarak eklenmiştir (`پ، چ، ژ، گ، ڭ، ی` tam destekli).
- **HarfBuzz WASM Vektörel Şekillendirme:** Tüm bağlamsal ligatürler ve Rik'a eğimleri doğrudan tarayıcıda gerçek SVG vektör eğrilerine dönüştürülür.
- **Sanal Osmanlıca & Arapça Klavye:** Dönüştürülen metne harf bazında elle müdahale, hareke ekleme/gizleme ve `ZWNJ` (bitişme kesici) desteği.
- **Kamış Kalem Yazılış Animasyonu:** Sağdan sola (hattat kalem sırasına göre önce harf gövdesi, ardından noktası) canlı çizim, hız ayarı ve soluk meşk kılavuz izi.
- **Kağıt Dokuları & Çıktı:** Aharlı kağıt, Hatip/Battal ebru, Fildişi levha, Lâcivert & Zer levha ve şeffaf zemin seçenekleriyle **3x HD PNG**, **gerçek vektör SVG** ve **PDF** dışa aktarma.

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

Üretim derlemesi için:

```bash
npm run build
npm run preview
```
