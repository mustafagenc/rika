# Ayarlar Penceresi — Tasarım Notu (2026-12-02)

## Amaç
Araç çubuğundaki "Ayarları Sıfırla" butonu, "Hakkında" penceresi gibi açılan bir **Ayarlar** penceresine dönüşür. Kullanıcı neyin tarayıcıda hatırlanacağını seçer, Son Levhalar'ı açıp kapatır ve sıfırlamayı buradan yapar.

## Hedefler
- Hangi tercih gruplarının `localStorage`'a kaydedileceğini onay kutularıyla seçmek.
- Son Levhalar özelliğini tamamen açıp kapatmak.
- Sıfırlamayı pencereye taşımak.

## Hedef dışı
- Ayarların cihazlar arası eşitlenmesi, hesap sistemi.
- Grup içi tek tek alan seçimi.

## Yaklaşımlar
1. **Ayrı modal pencere (seçilen):** AboutModal ile aynı görünüm, tembel yüklenir. Yeterli alan, kullanıcının istediği biçim.
2. Açılır menü (dropdown): 6 onay kutusu + anahtar + sıfırlama için dar; reddedildi.
3. Ayar tercihlerini mevcut `rika_atelier_state_v1` içine koymak: tercih ile veri karışır, sıfırlamada ayrım zorlaşır; reddedildi. Ayrı `rika_settings_v1` anahtarı kullanılır.

## Kararlar
- **Gruplar** (varsayılan hepsi açık → bugünkü davranış korunur):
  - Metin ve altyazı: sourceText, manualOverrideText, langMode, removeHarakat, showTurkishSubtitle, turkishSubtitleColor/Size/SingleLine
  - Yazı ve istif: canvasPreset, penNibMm, lineHeight, wordSpacing, fontId, textAlign, autoWrap
  - Kağıt: paperStyle, paperColor, textureIntensity
  - Mürekkep ve cetvel: inkColor, showFrame, frameStyle, frameColor
  - Animasyon: animSpeed, showGhostGuide
  - Panel düzeni: isInputOpen, isRikaEditorOpen, isIstifOpen, isPaperOpen, isInkOpen, isFrameOpen, showKeyboard
- İşareti kaldırılan grup kaydedilmez ve mevcut kaydı silinir; bir sonraki açılışta varsayılan değerler kullanılır (o anki oturum değişmez).
- **Son Levhalar kapalı:** bölüm gizlenir, otomatik ve elle kayıt yapılmaz; mevcut geçmiş silinmez, tekrar açınca geri gelir.
- **Sıfırla:** bugünkü davranış (metne dokunmaz), iki adımlı onayla ("Emin misiniz?").
- Paylaşım/tasarım bağlantısıyla (`#tasarim=`) açılan levhalar bu ayarlardan etkilenmez.

## Yapımcıya kalanlar (benim kararlarım)
- Onay adımının görünümü, ikon seçimi (lucide `Settings`), metinler.
- Testler: payload süzme ve tercihleri okuma/yazma için birim testleri.
