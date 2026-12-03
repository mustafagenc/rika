/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Ayarlar penceresinin tercihleri: hangi atölye ayarlarının tarayıcıda hatırlanacağı
 * ve Son Levhalar'ın açık olup olmadığı. Atölye verisinden ayrı bir anahtarda saklanır.
 */
import type { PersistedAtelierState } from './atelierState'

export const SETTINGS_STORAGE_KEY = 'rika_settings_v1'

export type PersistGroupId = 'text' | 'typography' | 'paper' | 'ink' | 'animation' | 'layout'

export interface PersistGroup {
  id: PersistGroupId
  label: string
  description: string
  keys: (keyof PersistedAtelierState)[]
}

export const PERSIST_GROUPS: PersistGroup[] = [
  {
    id: 'text',
    label: 'Metin ve altyazı',
    description: 'Yazdığınız metin, harf müdahalesi, dönüşüm modu ve Türkçe altyazı ayarları',
    keys: [
      'sourceText',
      'manualOverrideText',
      'langMode',
      'removeHarakat',
      'showTurkishSubtitle',
      'turkishSubtitleColor',
      'turkishSubtitleSize',
      'turkishSubtitleSingleLine',
    ],
  },
  {
    id: 'typography',
    label: 'Yazı ve istif',
    description: 'Levha boyutu, kalem ağzı, satır ve kelime aralığı, yazı tipi, hizalama',
    keys: ['canvasPreset', 'penNibMm', 'lineHeight', 'wordSpacing', 'fontId', 'textAlign', 'autoWrap'],
  },
  {
    id: 'paper',
    label: 'Kağıt',
    description: 'Kağıt dokusu, zemin rengi ve doku yoğunluğu',
    keys: ['paperStyle', 'paperColor', 'textureIntensity'],
  },
  {
    id: 'ink',
    label: 'Mürekkep ve cetvel',
    description: 'Mürekkep rengi, tezhip cetveli, çerçeve çeşidi ve rengi',
    keys: ['inkColor', 'showFrame', 'frameStyle', 'frameColor'],
  },
  {
    id: 'animation',
    label: 'Animasyon',
    description: 'Kalemle yazdırma hızı, meşk izi ve video kalem sesi',
    keys: ['animSpeed', 'showGhostGuide', 'penSound'],
  },
  {
    id: 'layout',
    label: 'Panel düzeni',
    description: 'Hangi kartların açık olduğu ve sanal klavye',
    keys: [
      'isInputOpen',
      'isRikaEditorOpen',
      'isIstifOpen',
      'isPaperOpen',
      'isInkOpen',
      'isFrameOpen',
      'showKeyboard',
    ],
  },
]

export interface AtelierSettings {
  persistGroups: Record<PersistGroupId, boolean>
  historyEnabled: boolean
}

export const DEFAULT_ATELIER_SETTINGS: AtelierSettings = {
  persistGroups: {
    text: true,
    typography: true,
    paper: true,
    ink: true,
    animation: true,
    layout: true,
  },
  historyEnabled: true,
}

export function loadAtelierSettings(): AtelierSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return DEFAULT_ATELIER_SETTINGS
    const parsed = JSON.parse(raw) as Partial<{
      persistGroups: Record<string, unknown>
      historyEnabled: unknown
    }>
    if (!parsed || typeof parsed !== 'object') return DEFAULT_ATELIER_SETTINGS

    const rawGroups =
      parsed.persistGroups && typeof parsed.persistGroups === 'object' ? parsed.persistGroups : {}
    const persistGroups = { ...DEFAULT_ATELIER_SETTINGS.persistGroups }
    for (const group of PERSIST_GROUPS) {
      const value = rawGroups[group.id]
      if (typeof value === 'boolean') persistGroups[group.id] = value
    }

    return {
      persistGroups,
      historyEnabled:
        typeof parsed.historyEnabled === 'boolean'
          ? parsed.historyEnabled
          : DEFAULT_ATELIER_SETTINGS.historyEnabled,
    }
  } catch {
    return DEFAULT_ATELIER_SETTINGS
  }
}

export function saveAtelierSettings(settings: AtelierSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Gizli sekme veya kota sınırında sessizce devam et
  }
}

/**
 * Yalnızca hatırlanması seçili grupların alanlarını döndürür; hiçbir alan kalmazsa `null`
 * (bu durumda kayıt tamamen kaldırılmalıdır).
 */
export function filterPersistedPayload(
  state: PersistedAtelierState,
  groups: Record<PersistGroupId, boolean>
): Partial<PersistedAtelierState> | null {
  const payload: Partial<PersistedAtelierState> = {}
  let count = 0
  for (const group of PERSIST_GROUPS) {
    if (!groups[group.id]) continue
    for (const key of group.keys) {
      ;(payload as Record<string, unknown>)[key] = state[key]
      count += 1
    }
  }
  return count > 0 ? payload : null
}
