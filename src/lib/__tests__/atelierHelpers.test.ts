import { describe, expect, it } from 'vitest'
import { DEFAULT_ATELIER_STATE } from '../atelierState'
import { buildLevhaFilenameBase } from '../exporter'
import {
  buildHistoryTitle,
  computeSnapshotSignature,
  MAX_HISTORY_ITEMS,
  upsertLevhaHistory,
  type LevhaHistoryItem,
  type LevhaSnapshot,
} from '../history'
import {
  getAnimationDurationSec,
  getPenFrame,
  getPenLiftOffset,
  getPenShadow,
  getPenTimeline,
} from '../penMotion'
import type { ShapedDocument } from '../rikaShaper'
import { sanitizeLevhaSnapshot } from '../shareLink'

const BASE_SNAPSHOT: LevhaSnapshot = sanitizeLevhaSnapshot(
  DEFAULT_ATELIER_STATE,
  DEFAULT_ATELIER_STATE
)

function createTestShapedDoc(): ShapedDocument {
  return {
    width: 1000,
    height: 540,
    totalWeight: 4,
    lineCount: 1,
    glyphs: [
      {
        id: 'g0',
        d: 'M10 10 L50 50',
        minX: 400,
        maxX: 460,
        minY: 220,
        maxY: 280,
        isMark: false,
        lineIndex: 0,
        writeOrder: 0,
        durationWeight: 2,
        startWeight: 0,
        endWeight: 2,
      },
      {
        id: 'g1',
        d: 'M0 0 L5 5',
        minX: 420,
        maxX: 430,
        minY: 195,
        maxY: 205,
        isMark: true,
        lineIndex: 0,
        writeOrder: 1,
        durationWeight: 0.4,
        startWeight: 2,
        endWeight: 2.4,
      },
      {
        id: 'g2',
        d: 'M10 10 L40 40',
        minX: 300,
        maxX: 360,
        minY: 220,
        maxY: 270,
        isMark: false,
        lineIndex: 0,
        writeOrder: 2,
        durationWeight: 1.6,
        startWeight: 2.4,
        endWeight: 4,
      },
    ],
  }
}

describe('history yerel geçmiş yönetimi', () => {
  it('buildHistoryTitle ilk boş olmayan satırı seçer ve 42 karakterde kısaltır', () => {
    expect(buildHistoryTitle('\n\n  Selam olsun  \nİkinci satır', 'Yedek')).toBe('Selam olsun')
    expect(buildHistoryTitle('   ', '  Arapça Yedek ')).toBe('Arapça Yedek')
    expect(buildHistoryTitle('', '')).toBe('İsimsiz Levha')

    const longText = 'Çok uzun bir hat levhası cümlesi kırk iki karakteri aşıyor'
    const truncated = buildHistoryTitle(longText, '')
    expect(truncated.length).toBe(42)
    expect(truncated.endsWith('…')).toBe(true)
  })

  it('aynı imzalı kaydı üste taşır ve en fazla MAX_HISTORY_ITEMS tutar', () => {
    let list: LevhaHistoryItem[] = []
    for (let i = 0; i < MAX_HISTORY_ITEMS + 3; i++) {
      const snap: LevhaSnapshot = { ...BASE_SNAPSHOT, sourceText: `Metin ${i}` }
      list = upsertLevhaHistory(list, snap, `Metin ${i}`, 'thumb', {
        now: 100_000 + i * 20_000,
      })
    }
    expect(list).toHaveLength(MAX_HISTORY_ITEMS)
    expect(list[0].title).toBe(`Metin ${MAX_HISTORY_ITEMS + 2}`)

    const olderSnap = list[4].snapshot
    const reordered = upsertLevhaHistory(list, olderSnap, list[4].title, '', { now: 999_999 })
    expect(reordered).toHaveLength(MAX_HISTORY_ITEMS)
    expect(reordered[0].signature).toBe(computeSnapshotSignature(olderSnap))
    expect(reordered[0].thumbnail).toBe('thumb')
  })

  it('15 saniye içinde aynı metindeki stil değişikliklerini tek kayıtta birleştirir', () => {
    const initial = upsertLevhaHistory([], BASE_SNAPSHOT, 'İlk', 't1', { now: 10_000 })
    const restyled: LevhaSnapshot = { ...BASE_SNAPSHOT, inkColor: '#7c1d1d' }

    const coalesced = upsertLevhaHistory(initial, restyled, 'İlk', 't2', { now: 20_000 })
    expect(coalesced).toHaveLength(1)
    expect(coalesced[0].snapshot.inkColor).toBe('#7c1d1d')
    expect(coalesced[0].thumbnail).toBe('t2')

    const distinctAfterWindow = upsertLevhaHistory(
      coalesced,
      { ...BASE_SNAPSHOT, inkColor: '#183059' },
      'İlk',
      't3',
      { now: 40_000 }
    )
    expect(distinctAfterWindow).toHaveLength(2)
  })
})

describe('penMotion kamış kalem hareket modeli', () => {
  it('zaman çizelgesinde yazma ve geçiş bölümlerini sıralı kurar', () => {
    const doc = createTestShapedDoc()
    const timeline = getPenTimeline(doc)

    expect(timeline.total).toBeGreaterThan(3)
    expect(timeline.writeEnd).toHaveLength(3)
    expect(timeline.segments.map((s) => s.kind)).toEqual([
      'write',
      'travel',
      'write',
      'travel',
      'write',
    ])
    expect(getAnimationDurationSec(doc)).toBeGreaterThanOrEqual(1.6)
  })

  it('ilerleme 0, ara an ve 1 için geçerli kalem karesi ve gölge hesaplar', () => {
    const doc = createTestShapedDoc()
    const emptyDoc: ShapedDocument = { width: 800, height: 400, glyphs: [], totalWeight: 0, lineCount: 0 }

    expect(getAnimationDurationSec(emptyDoc)).toBe(1.6)
    expect(getPenFrame(emptyDoc, 0).finished).toBe(true)

    const start = getPenFrame(doc, 0.05)
    expect(start.finished).toBe(false)
    expect(start.doneCount).toBe(0)
    expect(start.partial?.index).toBe(0)
    expect(start.partial?.polygon).not.toBeNull()

    const end = getPenFrame(doc, 1)
    expect(end.finished).toBe(true)
    expect(end.doneCount).toBe(3)
    expect(end.z).toBe(1)

    const shadowGround = getPenShadow(0)
    const shadowAir = getPenShadow(1)
    expect(shadowAir.dx).toBeGreaterThan(shadowGround.dx)
    expect(shadowAir.opacity).toBeLessThan(shadowGround.opacity)
    expect(getPenLiftOffset(1)).toEqual({ dx: 7, dy: -13 })
  })
})

describe('exporter buildLevhaFilenameBase', () => {
  it('Türkçe, hazır örnek, düz renk ve video eklerini doğru slug’a çevirir', () => {
    expect(
      buildLevhaFilenameBase({
        sourceText: 'Şükür ve Sabır Taşı',
        paperStyle: 'aharli',
      })
    ).toBe('sukur-ve-sabir-tasi-aharli')

    expect(
      buildLevhaFilenameBase({
        sourceText: 'بسم الله الرحمن الرحيم',
        paperStyle: 'duz-renk',
        paperColor: '#F7F1E3',
        presetSlug: '1x1-kare',
        isVideo: true,
      })
    ).toBe('besmele-i-serife-duz-f7f1e3-1x1-kare-animasyon')

    expect(
      buildLevhaFilenameBase({
        sourceText: 'بِسْمِ اللّٰهِ',
        paperStyle: 'aharli',
      })
    ).toBe('bsm-allh-aharli')

    expect(
      buildLevhaFilenameBase({
        sourceText: '   ',
        fallbackText: '',
        paperStyle: 'seffaf',
        presetSlug: 'klasik',
      })
    ).toBe('rika-levha-seffaf')
  })
})
