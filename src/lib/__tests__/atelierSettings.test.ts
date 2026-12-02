/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import {
  DEFAULT_ATELIER_SETTINGS,
  PERSIST_GROUPS,
  SETTINGS_STORAGE_KEY,
  filterPersistedPayload,
  loadAtelierSettings,
  saveAtelierSettings,
  type PersistGroupId,
} from '../atelierSettings'

function allGroups(value: boolean): Record<PersistGroupId, boolean> {
  return Object.fromEntries(PERSIST_GROUPS.map((g) => [g.id, value])) as Record<
    PersistGroupId,
    boolean
  >
}

describe('atelierSettings — hatırlanacak tercih grupları', () => {
  it('6 grup, kaydedilen tüm alanları kesişimsiz olarak kapsar', () => {
    expect(PERSIST_GROUPS).toHaveLength(6)
    const keys = PERSIST_GROUPS.flatMap((g) => g.keys)
    expect(new Set(keys).size).toBe(keys.length)
    expect([...keys].sort()).toEqual(Object.keys(DEFAULT_ATELIER_STATE).sort())
  })

  it('kapalı grubun alanlarını kayıttan çıkarır, diğerlerini korur', () => {
    const groups = { ...allGroups(true), paper: false, text: false }
    const payload = filterPersistedPayload(DEFAULT_ATELIER_STATE, groups)
    expect(payload).not.toBeNull()
    expect(payload).not.toHaveProperty('paperStyle')
    expect(payload).not.toHaveProperty('textureIntensity')
    expect(payload).not.toHaveProperty('sourceText')
    expect(payload).not.toHaveProperty('showTurkishSubtitle')
    expect(payload?.inkColor).toBe(DEFAULT_ATELIER_STATE.inkColor)
    expect(payload?.penNibMm).toBe(DEFAULT_ATELIER_STATE.penNibMm)
    expect(payload?.isInputOpen).toBe(DEFAULT_ATELIER_STATE.isInputOpen)
  })

  it('tüm gruplar kapalıyken null döner (kayıt tamamen kaldırılmalı)', () => {
    expect(filterPersistedPayload(DEFAULT_ATELIER_STATE, allGroups(false))).toBeNull()
  })
})

describe('atelierSettings — okuma / yazma', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('kayıt yoksa varsayılan: tüm gruplar ve Son Levhalar açık', () => {
    const s = loadAtelierSettings()
    expect(s).toEqual(DEFAULT_ATELIER_SETTINGS)
    expect(Object.values(s.persistGroups).every(Boolean)).toBe(true)
    expect(s.historyEnabled).toBe(true)
  })

  it('bozuk JSON veya yanlış tipte değerlerde varsayılana döner', () => {
    store.set(SETTINGS_STORAGE_KEY, '{bozuk')
    expect(loadAtelierSettings()).toEqual(DEFAULT_ATELIER_SETTINGS)

    store.set(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ historyEnabled: 'hayır', persistGroups: { paper: 0, ink: false } })
    )
    const s = loadAtelierSettings()
    expect(s.historyEnabled).toBe(true)
    expect(s.persistGroups.paper).toBe(true)
    expect(s.persistGroups.ink).toBe(false)
  })

  it('kaydedilen tercihleri geri okur', () => {
    const next = {
      historyEnabled: false,
      persistGroups: { ...DEFAULT_ATELIER_SETTINGS.persistGroups, animation: false },
    }
    saveAtelierSettings(next)
    expect(loadAtelierSettings()).toEqual(next)
  })

  it('localStorage erişimi hata fırlatırsa çökmez', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('engelli')
        },
        setItem: () => {
          throw new Error('engelli')
        },
      },
    })
    expect(loadAtelierSettings()).toEqual(DEFAULT_ATELIER_SETTINGS)
    expect(() => saveAtelierSettings(DEFAULT_ATELIER_SETTINGS)).not.toThrow()
  })
})
