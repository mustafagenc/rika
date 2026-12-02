# Rik'a Hat Atölyesi

Türkçe (Latin veya Osmanlıca) ve Arapça metinleri **Rik'a (Ruq'ah / رقعة)** hattıyla tarayıcı üzerinde vektörel olarak şekillendiren, kamış kalem yazılış animasyonu sunan ve baskı kalitesinde hat levhası üreten açık kaynaklı web uygulaması.

## Başlıca Özellikler

- **Çevrimdışı Türkçe → Osmanlı Türkçesi İmlâ Motoru:** Arapça/Farsça alıntı sözlüğü, klasik salavat ve dua ibareleri, asli Türkçe kökler (`ط، ص، ق، غ، ڭ`), ünsüz yumuşaması çözümleyici ve kalıplaşmış Osmanlıca çekim/yapım ekleri (`لر، ده، دن، ڭ، مق/مك` vb.) ile API anahtarı gerektirmeden anında dönüşüm yapar.
- **HarfBuzz WASM Vektörel Hat Çizimi:** *Aref Ruqaa (v1.008)* İnce ve Kalın ağırlıkları (`پ، چ، ژ، گ، ڭ، ی، ۀ` tam destekli) WebAssembly üzerinde çalışan **HarfBuzz** motoruyla işlenerek doğrudan gerçek SVG `<path>` eğrilerine dönüştürülür.
- **Hazır Meşk & Levha Kütüphanesi:** *Dualar & Salavatlar*, *Klasik Levhalar*, *Âyet & Hadisler*, *Tasavvuf & Divan*, *Osmanlıca Edebi* ve *Risale-i Nur* kategorilerinde arama destekli 227 seçkin ibare ve beyit.
- **Mobil Uyumlu Sanal Osmanlıca & Arapça Klavye:** Doğrudan `Rik'a` harf görünümü, masaüstü ve sekmeli mobil düzeni (`Harfler` / `Hareke & ١٢٣`), hareke ve bitişme kesici (`ZWNJ`) tuşlarıyla harf bazında elle müdahale imkânı.
- **Kamış Kalem Yazılış Animasyonu:** Hattat kalem sırasına uygun biçimde sağdan sola (önce harf gövdesi, ardından noktası) canlı çizim, hız ayarı (`0.5x`, `1x`, `2x`) ve isteğe bağlı **Meşk İzi** kılavuzu.
- **Geleneksel Kağıt & Gerçek Ebru Dokuları:** *Aharlı Kağıt*, *Eskitme Âbâdî*, *Zerefşânlı Fildişi*, *Ham Keten & Pamuk*, *Hafif (Yazılı) Ebru*, *Battal Ebru*, *Şal & Gelgit Ebru*, *Taraklı Ebru*, *Gül Kurusu Ebru*, *Bülbülyuvası Ebru*, *Zümrüt & Zer Levha*, *Lâcivert & Zer Ebru* ve *Şeffaf Zemin* seçenekleri (hat okunabilirliği için ayarlanabilir doku yoğunluğu ile).
- **Mürekkep, Tezhip Cetveli & İstif Ayarları:** 10 geleneksel mürekkep rengi (*İs, Surh, Aşı Boyası, Ceviz Kabuğu, Çivit Lâcivert, Fîrûze, Zümrüt, Erguvân, Altın Varak, Beyaz*), özelleştirilebilir **Tezhip Cetveli** renkleri, `1.0 – 5.0 mm` kamış kalem ağzı ölçeği ve 4 yönlü hizalama (*Ortalı, Sağa, Sola, İki Yana*).
- **Yüksek Çözünürlüklü Çıktı:** **3x HD PNG**, tasarım yazılımlarıyla uyumlu **gerçek vektör SVG** ve baskıya hazır **PDF** indirme.

## Teknoloji Yığını

- **Arayüz:** React 19, TypeScript, Tailwind CSS v4, Vite
- **Tipografi & Vektör Motoru:** HarfBuzz (`harfbuzzjs` WASM), Aref Ruqaa v1.008 (SIL OFL 1.1)
- **Dışa Aktarma:** Canvas 2D API, SVG Path Geometry, jsPDF

## Kurulum ve Çalıştırma

Gereksinimler: **Node.js 22.12+** (`.nvmrc` ile `nvm use`) ve **pnpm**

```bash
# Bağımlılıkları yükle
pnpm install

# Geliştirme sunucusunu başlat (http://localhost:5173)
pnpm dev
```

Üretim derlemesi ve önizleme:

```bash
pnpm build
pnpm preview
```

## Dağıtım (Vercel) & Analitik

Proje tamamen istemci taraflı (sunucusuz statik uygulama) çalışır. İçerisindeki `vercel.json` yapılandırması `pnpm` derleme komutlarını ve `hb.wasm` / `.ttf` önbellek başlıklarını otomatik olarak tanımlar.

- **Vercel Speed Insights:** `@vercel/speed-insights` entegredir; Vercel proje panelinden *Speed Insights* özelliğini etkinleştirmeniz yeterlidir.
- **Google Analytics 4:** Vercel ortam değişkenlerine (veya yerel `.env` dosyasına) `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` tanımladığınızda üretim ortamında otomatik olarak devreye girer.
- **Günün Meşki & Cuma Levhası Web Push Bildirimleri:** `pnpm generate:vapid` komutuyla VAPID anahtarlarını ve `CRON_SECRET` değerini üretip Upstash Redis REST bilgileriyle (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) birlikte Vercel ortam değişkenlerine eklediğinizde, her sabah `06:30 UTC` (Türkiye saatiyle `09:30`) Cron görevi abonelere seçtikleri sıklığa (*Her gün* veya *Yalnızca Cuma*) göre günün levhasını görseliyle birlikte iletir.

## Geliştirici & Lisans

- **Geliştiren:** [Mustafa Genç](https://mustafagenc.com)
- **Telif:** © 2026 Mustafa Genç. Tüm hakları saklıdır.
- **Lisans:** [PolyForm Noncommercial 1.0.0](./LICENSE) — kişisel, eğitsel ve ticari olmayan kullanım serbesttir; satış ve ticari kullanım için yazılı izin gerekir (<https://mustafagenc.com/iletisim>). Telif ve lisans bildirimleri kaldırılamaz.
- **Üçüncü taraf bileşenler:** [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) (Aref Ruqaa Ottoman yazı tipi SIL OFL 1.1 ile lisanslıdır).
- **Not:** `v1.0.0` öncesi sürümler Apache 2.0 ile yayımlanmıştı; bu lisans değişikliği yalnızca sonraki sürümler için geçerlidir.
