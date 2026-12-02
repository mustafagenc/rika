# Ayarlar Penceresi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sıfırlama butonunu; hatırlanacak tercih gruplarını, Son Levhalar açık/kapalı durumunu ve sıfırlamayı içeren bir Ayarlar penceresine dönüştürmek.

**Architecture:** Saf mantık `src/lib/atelierSettings.ts` içinde (grup tanımları, tercih okuma/yazma, payload süzme). `SettingsModal.tsx` AboutModal görünümünde, tembel yüklenir. App mevcut kayıt efektinde payload'u süzer, `recordCurrentToHistory` içinde Son Levhalar kapalıysa çıkar.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-ayarlar-penceresi-design.md`

## Global Constraints
- Ayar tercihleri anahtarı: `rika_settings_v1`.
- Varsayılan: tüm gruplar açık, Son Levhalar açık (bugünkü davranış).
- Arayüz metinleri Türkçe; görünüm AboutModal ile aynı renk/çerçeve dili.
- Tüm `localStorage` erişimleri try/catch içinde.

## Review Focus
- Bozuk/eksik `rika_settings_v1` JSON'u → varsayılan tercihler, uygulama çökmez.
- Grup kapatılınca mevcut kayıttaki o grubun alanları da silinmeli (yalnızca yeni yazımları durdurmak yetmez).
- Tüm gruplar kapalıyken kayıt anahtarı boş nesne değil, tamamen kaldırılmalı.
- Son Levhalar kapalıyken "Kaydet" ve otomatik kayıt yeni öğe eklememeli; mevcut geçmiş silinmemeli.
- `#tasarim=` bağlantısıyla açılışta yükleme davranışı değişmemeli.

---

### Task 1: Ayar tercihleri modülü

**Files:**
- Create: `src/lib/atelierSettings.ts`
- Test: `src/lib/__tests__/atelierSettings.test.ts`

**Interfaces:**
- Produces:
  - `type PersistGroupId = 'text' | 'typography' | 'paper' | 'ink' | 'animation' | 'layout'`
  - `PERSIST_GROUPS: { id: PersistGroupId; label: string; description: string; keys: (keyof PersistedAtelierState)[] }[]` (anahtar listeleri spec'teki gibi; 6 grup 33 alanın tamamını kapsar)
  - `interface AtelierSettings { persistGroups: Record<PersistGroupId, boolean>; historyEnabled: boolean }`
  - `SETTINGS_STORAGE_KEY = 'rika_settings_v1'`, `DEFAULT_ATELIER_SETTINGS`
  - `loadAtelierSettings(): AtelierSettings`, `saveAtelierSettings(s: AtelierSettings): void`
  - `filterPersistedPayload(state: PersistedAtelierState, groups: Record<PersistGroupId, boolean>): Partial<PersistedAtelierState> | null` (hiç alan kalmazsa `null`)

- [ ] Test: grupların birleşimi `DEFAULT_ATELIER_STATE` anahtarlarına eşit ve kesişimsiz.
- [ ] Test: `filterPersistedPayload` kapalı grubun alanlarını çıkarır; hepsi kapalıyken `null`.
- [ ] Test: bozuk JSON / eksik alan / yanlış tip → varsayılan; kısmi geçerli veri birleşir.
- [ ] Testleri çalıştır (FAIL), modülü yaz, `pnpm exec vitest run src/lib/__tests__/atelierSettings.test.ts` PASS.

### Task 2: Ayarlar penceresi

**Files:**
- Create: `src/components/SettingsModal.tsx`

**Interfaces:**
- Consumes: Task 1 `PERSIST_GROUPS`, `AtelierSettings`.
- Produces: `SettingsModal({ settings, onChangeSettings(next: AtelierSettings), onReset(): void, onClose(): void })`

- [ ] AboutModal'ın kabuk yapısını (overlay, Esc, kapat butonu) izleyerek 3 bölüm: hatırla (6 onay kutusu), Son Levhalar anahtarı, sıfırla (iki adımlı onay: "Sıfırla" → "Emin misiniz? Evet, sıfırla / Vazgeç").
- [ ] `pnpm exec tsc -b` temiz.

### Task 3: App ve araç çubuğu bağlantısı

**Files:**
- Modify: `src/App.tsx` (kayıt efekti ~289-330, `recordCurrentToHistory` ~586, HistoryStrip render ~1417, modal render)
- Modify: `src/components/StageToolbar.tsx` (sıfırla butonu → `onOpenSettings`, ikon `Settings`, `data-tooltip="Ayarlar"`, `aria-label="Ayarlar"`)

- [ ] `settings` state: `useState(loadAtelierSettings)`; değişince `saveAtelierSettings`.
- [ ] Kayıt efekti: `filterPersistedPayload` sonucu `null` ise `removeItem(STORAGE_KEY)`, değilse yaz; `settings.persistGroups` bağımlılıklara eklenir.
- [ ] `recordCurrentToHistory`: `!settings.historyEnabled` ise erken çık. HistoryStrip yalnızca `historyEnabled` iken render edilir.
- [ ] Modal tembel yüklenir (`lazy(() => import('./components/SettingsModal'))`), `onReset` = mevcut `handleResetAtelier` + modal kapanır.
- [ ] `pnpm test`, `pnpm exec tsc -b`, `pnpm exec vite build` temiz.

### Task 4: Tarayıcı doğrulaması
- [ ] Ayarlar penceresi açılır/kapanır (Esc, dış tıklama).
- [ ] Bir grubu kapat → `localStorage` kaydından alanları kalkar; yenileyince o grup varsayılan.
- [ ] Son Levhalar kapat → bölüm gizlenir, indirme sonrası geçmiş sayısı artmaz; aç → eski geçmiş görünür.
- [ ] Sıfırla onayla çalışır, metin korunur. Mobil genişlikte pencere taşmaz.
