/**
 * Rik'a Hat Atölyesi — WebMCP (Model Context Protocol) Tarayıcı Ajan Köprüsü
 *
 * Chrome ve W3C WebMCP (`navigator.modelContext` / `document.modelContext`)
 * destekleyen tarayıcılarda yapay zeka ajanlarının atölye araçlarını doğrudan
 * ve güvenli biçimde kullanabilmesini sağlar. Desteklemeyen tarayıcılarda yüklenmez.
 */
import { convertToRikaScript, type InputLanguageMode } from './ottomanEngine'
import {
  FRAME_STYLES,
  PAPER_STYLES,
  TURKISH_SUBTITLE_SIZE_OPTIONS,
  type FrameStyleId,
  type PaperStyleId,
  type TurkishSubtitleSize,
} from './paperTextures'
import { PRESET_CATEGORIES, SAMPLE_PRESETS, type SamplePreset } from './presets'
import { CANVAS_PRESETS, type CanvasPresetId, type TextAlignOption } from './rikaShaper'

export interface WebMcpToolResult {
  isError?: boolean
  content: { type: 'text'; text: string }[]
}

export interface WebMcpToolDescriptor {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  annotations?: {
    readOnlyHint?: boolean
  }
  execute: (args: Record<string, unknown>) => Promise<WebMcpToolResult> | WebMcpToolResult
}

interface ModelContextLike {
  registerTool: (tool: WebMcpToolDescriptor, options?: { signal?: AbortSignal }) => void
  unregisterTool?: (name: string) => void
}

export interface AtelierWebMcpSnapshot {
  sourceText: string
  finalRikaText: string
  langMode: InputLanguageMode
  removeHarakat: boolean
  canvasPreset: CanvasPresetId
  paperStyle: PaperStyleId
  inkColor: string
  showFrame: boolean
  frameStyle: FrameStyleId
  frameColor: string
  textAlign: TextAlignOption
  showTurkishSubtitle: boolean
  turkishSubtitleColor: string
  turkishSubtitleSize: TurkishSubtitleSize
  turkishSubtitleSingleLine: boolean
  width: number
  height: number
  glyphCount: number
  lineCount: number
}

export interface AtelierWebMcpBridge {
  getState: () => AtelierWebMcpSnapshot
  selectPreset: (preset: SamplePreset) => void
  configureStage: (patch: {
    sourceText?: string
    langMode?: InputLanguageMode
    removeHarakat?: boolean
    canvasPreset?: CanvasPresetId
    paperStyle?: PaperStyleId
    inkColor?: string
    showFrame?: boolean
    frameStyle?: FrameStyleId
    frameColor?: string
    textAlign?: TextAlignOption
    showTurkishSubtitle?: boolean
    turkishSubtitleColor?: string
    turkishSubtitleSize?: TurkishSubtitleSize
    turkishSubtitleSingleLine?: boolean
  }) => void
  exportDocument: (format: 'png' | 'svg' | 'pdf') => Promise<void>
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

function textResult(data: unknown, isError = false): WebMcpToolResult {
  return {
    isError,
    content: [
      {
        type: 'text',
        text: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      },
    ],
  }
}

function getModelContext(): ModelContextLike | null {
  if (typeof window === 'undefined') return null
  const navCtx = (navigator as Navigator & { modelContext?: ModelContextLike }).modelContext
  if (navCtx && typeof navCtx.registerTool === 'function') return navCtx
  const docCtx = (document as Document & { modelContext?: ModelContextLike }).modelContext
  if (docCtx && typeof docCtx.registerTool === 'function') return docCtx
  return null
}

/**
 * WebMCP araçlarını tarayıcıya kaydeder ve unmount sırasında temizler.
 */
export function registerAtelierWebMcp(getBridge: () => AtelierWebMcpBridge): () => void {
  const ctx = getModelContext()
  if (!ctx) return () => {}

  const abortController = new AbortController()
  const registeredNames: string[] = []

  const paperIds = PAPER_STYLES.filter((p) => p.id !== 'ozel-gorsel').map((p) => p.id)
  const frameIds = FRAME_STYLES.map((f) => f.id)
  const canvasIds = CANVAS_PRESETS.map((c) => c.id)
  const sizeIds = TURKISH_SUBTITLE_SIZE_OPTIONS.map((s) => s.id)

  const tools: WebMcpToolDescriptor[] = [
    {
      name: 'ottoman_transliterate',
      description:
        "Türkçe metni Osmanlı Türkçesi imlâsıyla Rik'a yazımına dönüştürür (canlı sahneyi değiştirmez).",
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Dönüştürülecek Türkçe veya Osmanlıca metin' },
          mode: {
            type: 'string',
            enum: ['auto', 'tr-to-ota', 'direct-arabic'],
            description: 'Dönüşüm modu (varsayılan: auto)',
          },
          removeHarakat: {
            type: 'boolean',
            description: 'Harekeleri temizle (varsayılan: false)',
          },
        },
        required: ['text'],
      },
      execute: (args) => {
        const text = typeof args.text === 'string' ? args.text : ''
        if (!text.trim()) {
          return textResult({ error: 'Metin boş olamaz.' }, true)
        }
        const mode: InputLanguageMode =
          args.mode === 'tr-to-ota' || args.mode === 'direct-arabic' ? args.mode : 'auto'
        const removeHarakat = Boolean(args.removeHarakat)
        const rikaText = convertToRikaScript(text, { mode, removeHarakat })
        return textResult({ input: text, mode, removeHarakat, rikaText })
      },
    },
    {
      name: 'search_calligraphy_presets',
      description:
        `${SAMPLE_PRESETS.length} hazır hat levhası (dua, ayet, hadis, tasavvuf, atasözü ve Risale-i Nur) içinde başlık, okunuş veya anlamıyla arama yapar.`,
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Arama kelimesi (opsiyonel)' },
          category: {
            type: 'string',
            enum: PRESET_CATEGORIES,
            description: 'Kategori filtresi (opsiyonel)',
          },
          limit: {
            type: 'number',
            description: 'En fazla sonuç sayısı (varsayılan: 10, en fazla: 30)',
          },
        },
      },
      execute: (args) => {
        const q = typeof args.query === 'string' ? args.query.trim().toLowerCase() : ''
        const category = typeof args.category === 'string' ? args.category : ''
        const limit =
          typeof args.limit === 'number' && Number.isFinite(args.limit)
            ? Math.max(1, Math.min(30, Math.round(args.limit)))
            : 10

        const matches = SAMPLE_PRESETS.filter((p) => {
          if (category && p.category !== category) return false
          if (!q) return true
          return (
            p.title.toLowerCase().includes(q) ||
            p.reading.toLowerCase().includes(q) ||
            p.note.toLowerCase().includes(q) ||
            p.input.toLowerCase().includes(q)
          )
        })
          .slice(0, limit)
          .map((p) => ({
            id: p.id,
            title: p.title,
            category: p.category,
            reading: p.reading,
            note: p.note,
            pageUrl: `https://rikapp.tr/ornek/${p.id}`,
            imageUrl: `https://rikapp.tr/ornek-gorsel/${p.id}.webp`,
          }))

        return textResult({ totalMatches: matches.length, items: matches })
      },
    },
    {
      name: 'apply_preset_by_id',
      description: "Belirtilen hazır örnek kimliğini (preset id) atölye sahnesine yükler.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: "Örneğin kısa kimliği (örn. 'besmele')" },
          showTurkishSubtitle: {
            type: 'boolean',
            description: 'Türkçe okunuşunu levha altına ekle',
          },
        },
        required: ['id'],
      },
      execute: (args) => {
        const id = typeof args.id === 'string' ? args.id.trim() : ''
        const found = SAMPLE_PRESETS.find((p) => p.id === id)
        if (!found) {
          return textResult({ error: `Örnek bulunamadı: ${id}` }, true)
        }
        const bridge = getBridge()
        bridge.selectPreset(found)
        if (typeof args.showTurkishSubtitle === 'boolean') {
          bridge.configureStage({ showTurkishSubtitle: args.showTurkishSubtitle })
        }
        return textResult({
          applied: true,
          id: found.id,
          title: found.title,
          reading: found.reading,
          note: found.note,
        })
      },
    },
    {
      name: 'get_atelier_state',
      description:
        "Rik'a Hat Atölyesi sahnesinin güncel metin, boyut, kağıt, mürekkep, çerçeve ve alt yazı durumunu okur.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
      },
      execute: () => {
        return textResult(getBridge().getState())
      },
    },
    {
      name: 'configure_calligraphy_stage',
      description:
        "Canlı hat levhasının metnini, boyutunu, kağıt/ebru dokusunu, mürekkebini, tezhip çerçevesini ve alt Türkçe yazıyı günceller.",
      annotations: { readOnlyHint: false },
      inputSchema: {
        type: 'object',
        properties: {
          sourceText: { type: 'string', description: 'Türkçe, Osmanlıca veya Arapça kaynak metin' },
          langMode: { type: 'string', enum: ['auto', 'tr-to-ota', 'direct-arabic'] },
          removeHarakat: { type: 'boolean' },
          canvasPreset: { type: 'string', enum: canvasIds },
          paperStyle: { type: 'string', enum: paperIds },
          inkColor: { type: 'string', description: 'Hex renk kodu (#RRGGBB)' },
          showFrame: { type: 'boolean' },
          frameStyle: { type: 'string', enum: frameIds },
          frameColor: { type: 'string', description: 'Hex renk kodu (#RRGGBB)' },
          textAlign: { type: 'string', enum: ['center', 'right', 'left', 'justify'] },
          showTurkishSubtitle: { type: 'boolean' },
          turkishSubtitleColor: { type: 'string', description: 'Hex renk kodu (#RRGGBB)' },
          turkishSubtitleSize: { type: 'string', enum: sizeIds },
          turkishSubtitleSingleLine: { type: 'boolean' },
        },
      },
      execute: (args) => {
        const patch: Parameters<AtelierWebMcpBridge['configureStage']>[0] = {}
        if (typeof args.sourceText === 'string') patch.sourceText = args.sourceText
        if (args.langMode === 'auto' || args.langMode === 'tr-to-ota' || args.langMode === 'direct-arabic') {
          patch.langMode = args.langMode
        }
        if (typeof args.removeHarakat === 'boolean') patch.removeHarakat = args.removeHarakat
        if (typeof args.canvasPreset === 'string' && canvasIds.includes(args.canvasPreset as CanvasPresetId)) {
          patch.canvasPreset = args.canvasPreset as CanvasPresetId
        }
        if (typeof args.paperStyle === 'string' && paperIds.includes(args.paperStyle as PaperStyleId)) {
          patch.paperStyle = args.paperStyle as PaperStyleId
        }
        if (typeof args.inkColor === 'string' && HEX_COLOR_RE.test(args.inkColor)) {
          patch.inkColor = args.inkColor
        }
        if (typeof args.showFrame === 'boolean') patch.showFrame = args.showFrame
        if (typeof args.frameStyle === 'string' && frameIds.includes(args.frameStyle as FrameStyleId)) {
          patch.frameStyle = args.frameStyle as FrameStyleId
        }
        if (typeof args.frameColor === 'string' && HEX_COLOR_RE.test(args.frameColor)) {
          patch.frameColor = args.frameColor
        }
        if (
          args.textAlign === 'center' ||
          args.textAlign === 'right' ||
          args.textAlign === 'left' ||
          args.textAlign === 'justify'
        ) {
          patch.textAlign = args.textAlign
        }
        if (typeof args.showTurkishSubtitle === 'boolean') {
          patch.showTurkishSubtitle = args.showTurkishSubtitle
        }
        if (
          typeof args.turkishSubtitleColor === 'string' &&
          HEX_COLOR_RE.test(args.turkishSubtitleColor)
        ) {
          patch.turkishSubtitleColor = args.turkishSubtitleColor
        }
        if (
          typeof args.turkishSubtitleSize === 'string' &&
          sizeIds.includes(args.turkishSubtitleSize as TurkishSubtitleSize)
        ) {
          patch.turkishSubtitleSize = args.turkishSubtitleSize as TurkishSubtitleSize
        }
        if (typeof args.turkishSubtitleSingleLine === 'boolean') {
          patch.turkishSubtitleSingleLine = args.turkishSubtitleSingleLine
        }

        const bridge = getBridge()
        bridge.configureStage(patch)
        return textResult({ updated: true, appliedFields: Object.keys(patch) })
      },
    },
    {
      name: 'export_calligraphy',
      description: 'Mevcut hat levhasını belirtilen formatta (PNG, SVG veya PDF) indirir.',
      annotations: { readOnlyHint: false },
      inputSchema: {
        type: 'object',
        properties: {
          format: {
            type: 'string',
            enum: ['png', 'svg', 'pdf'],
            description: 'İndirilecek dosya biçimi',
          },
        },
        required: ['format'],
      },
      execute: async (args) => {
        const fmt = args.format
        if (fmt !== 'png' && fmt !== 'svg' && fmt !== 'pdf') {
          return textResult({ error: 'Desteklenmeyen format. png, svg veya pdf seçin.' }, true)
        }
        const bridge = getBridge()
        const snap = bridge.getState()
        if (snap.glyphCount === 0) {
          return textResult({ error: 'Dışa aktarılacak hat metni bulunamadı.' }, true)
        }
        await bridge.exportDocument(fmt)
        return textResult({ exported: true, format: fmt, width: snap.width, height: snap.height })
      },
    },
  ]

  for (const tool of tools) {
    try {
      ctx.registerTool(tool, { signal: abortController.signal })
      registeredNames.push(tool.name)
    } catch (err) {
      console.warn(`WebMCP aracı kaydedilemedi (${tool.name}):`, err)
    }
  }

  return () => {
    abortController.abort()
    if (typeof ctx.unregisterTool === 'function') {
      for (const name of registeredNames) {
        try {
          ctx.unregisterTool(name)
        } catch {
          // AbortSignal ile zaten kaldırılmış olabilir
        }
      }
    }
  }
}
