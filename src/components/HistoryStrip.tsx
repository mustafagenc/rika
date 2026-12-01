/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import type { RefObject } from 'react'
import { ChevronLeft, ChevronRight, History, Plus, Trash2, X } from 'lucide-react'
import { MAX_HISTORY_ITEMS, type LevhaHistoryItem } from '../lib/history'

interface HistoryStripProps {
  historyItems: LevhaHistoryItem[]
  currentSnapshotSignature: string
  shaperReady: boolean
  hasGlyphs: boolean
  historyStripRef: RefObject<HTMLDivElement | null>
  historyScrollState: { canScrollLeft: boolean; canScrollRight: boolean }
  onUpdateScrollState: () => void
  onScrollStrip: (direction: -1 | 1) => void
  onSaveNow: () => void
  onClearHistory: () => void
  onRestoreItem: (item: LevhaHistoryItem) => void
  onDeleteItem: (id: string) => void
}

/**
 * Yerel tarayıcı geçmişindeki son levhaları gösteren yatay kart şeridi.
 */
export function HistoryStrip({
  historyItems,
  currentSnapshotSignature,
  shaperReady,
  hasGlyphs,
  historyStripRef,
  historyScrollState,
  onUpdateScrollState,
  onScrollStrip,
  onSaveNow,
  onClearHistory,
  onRestoreItem,
  onDeleteItem,
}: HistoryStripProps) {
  return (
    <div className="rounded-2xl bg-[#1a1612] border border-[#2d261f] px-3 sm:px-3.5 py-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[#cbbba2] min-w-0">
          <History className="w-3.5 h-3.5 text-[#c69c53] shrink-0" />
          <span className="font-semibold truncate">Son Levhalar</span>
          <span className="text-[11px] tabular-nums text-[#8f806c]">
            ({historyItems.length}/{MAX_HISTORY_ITEMS})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onSaveNow}
            disabled={!shaperReady || !hasGlyphs}
            title="Mevcut levhayı şimdi geçmişe kaydet"
            className="h-7 px-2 rounded-lg bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/50 disabled:opacity-40 text-[11px] text-[#e5d8c3] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3 h-3 text-[#c69c53]" />
            <span>Kaydet</span>
          </button>

          {historyItems.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              title="Tüm geçmişi temizle"
              aria-label="Tüm geçmişi temizle"
              className="h-7 px-2 rounded-lg bg-[#241f19] hover:bg-red-950/40 border border-[#382f26] hover:border-red-800/50 text-[11px] text-[#a89a85] hover:text-red-300 inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Temizle</span>
            </button>
          )}
        </div>
      </div>

      {historyItems.length === 0 ? (
        <p className="text-[11px] text-[#a69781]">
          Düzenlediğiniz, yazdırdığınız veya indirdiğiniz son {MAX_HISTORY_ITEMS} levha yalnızca bu cihazda saklanır.
        </p>
      ) : (
        <div className="flex items-stretch gap-1.5">
          {(historyScrollState.canScrollLeft || historyScrollState.canScrollRight) && (
            <button
              type="button"
              onClick={() => onScrollStrip(-1)}
              disabled={!historyScrollState.canScrollLeft}
              title="Önceki levhalar"
              aria-label="Önceki levhalar"
              className="w-7 self-stretch rounded-xl bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/60 disabled:opacity-25 disabled:pointer-events-none text-[#e5d8c3] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-[#c69c53]" />
            </button>
          )}

          <div
            ref={historyStripRef}
            onScroll={onUpdateScrollState}
            className="flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto scroll-smooth no-scrollbar"
          >
            {historyItems.map((item) => {
              const isActive = item.signature === currentSnapshotSignature
              const timeStr = new Date(item.updatedAt).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              })
              return (
                <div
                  key={item.id}
                  className={`group relative w-[144px] shrink-0 rounded-xl border transition-all overflow-hidden ${
                    isActive
                      ? 'border-[#c69c53] bg-[#c69c53]/12'
                      : 'border-[#322a22] bg-[#14110e] hover:border-[#57493a]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onRestoreItem(item)}
                    title={`${item.title} (${timeStr}) — geri yüklemek için tıklayın`}
                    className="w-full text-left cursor-pointer block"
                  >
                    <div className="h-14 w-full bg-[#100e0c] flex items-center justify-center overflow-hidden border-b border-[#262019]">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[10px] text-[#a69781]">Önizleme</span>
                      )}
                    </div>
                    <div className="px-2 py-1.5">
                      <span className="block text-[11px] font-medium text-[#ede2cf] truncate">
                        {item.title}
                      </span>
                      <span className="block text-[10px] tabular-nums text-[#8f806c] mt-0.5">
                        {timeStr}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    title="Bu levhayı geçmişten sil"
                    aria-label="Bu levhayı geçmişten sil"
                    className="absolute top-1 right-1 w-5 h-5 rounded-md bg-black/65 hover:bg-red-950/90 border border-white/10 text-[#d8cbb6] hover:text-red-200 flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )
            })}
          </div>

          {(historyScrollState.canScrollLeft || historyScrollState.canScrollRight) && (
            <button
              type="button"
              onClick={() => onScrollStrip(1)}
              disabled={!historyScrollState.canScrollRight}
              title="Sonraki levhalar"
              aria-label="Sonraki levhalar"
              className="w-7 self-stretch rounded-xl bg-[#241f19] hover:bg-[#302820] border border-[#382f26] hover:border-[#c69c53]/60 disabled:opacity-25 disabled:pointer-events-none text-[#e5d8c3] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-[#c69c53]" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
