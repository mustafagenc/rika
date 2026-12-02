/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import type { ShapedDocument } from '../lib/rikaShaper'
import { getPenFrame, getPenLiftOffset, getPenShadow } from '../lib/penMotion'
import {
  type FrameStyleId,
  type PaperStyleId,
  type TurkishSubtitleSize,
  getTurkishSubtitleSpec,
  getWatermarkSpec,
  isDarkPaperStyle,
  renderPaperToCanvas,
  subscribePaperTextures,
} from '../lib/paperTextures'

interface CalligraphyStageProps {
  doc: ShapedDocument
  paperStyle: PaperStyleId
  textureIntensity?: number
  showFrame: boolean
  frameStyle?: FrameStyleId
  frameColor: string
  inkColor: string
  subtitleText?: string
  subtitleColor?: string
  subtitleSize?: TurkishSubtitleSize
  subtitleSingleLine?: boolean
  isAnimating: boolean
  animProgress: number // 0..1
  showGhostGuide: boolean
  onDropDesignFile?: (file: File) => void
}

export const CalligraphyStage: React.FC<CalligraphyStageProps> = ({
  doc,
  paperStyle,
  textureIntensity = 1,
  showFrame,
  frameStyle = 'klasik',
  frameColor,
  inkColor,
  subtitleText,
  subtitleColor = '#4a3a28',
  subtitleSize = 'medium',
  subtitleSingleLine = false,
  isAnimating,
  animProgress,
  showGhostGuide,
  onDropDesignFile,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDragOver, setIsDragOver] = React.useState(false)

  const paintBackground = useCallback(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetW = Math.round(doc.width * dpr)
    const targetH = Math.round(doc.height * dpr)
    if (canvas.width !== targetW) canvas.width = targetW
    if (canvas.height !== targetH) canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    renderPaperToCanvas(
      ctx,
      canvas.width,
      canvas.height,
      paperStyle,
      showFrame && paperStyle !== 'seffaf',
      frameColor,
      textureIntensity,
      frameStyle
    )
  }, [doc.width, doc.height, paperStyle, showFrame, frameStyle, frameColor, textureIntensity])

  useEffect(() => {
    paintBackground()
    return subscribePaperTextures(paintBackground)
  }, [paintBackground])

  const penFrame = useMemo(
    () => (doc.glyphs.length > 0 && animProgress < 1 ? getPenFrame(doc, animProgress) : null),
    [doc, animProgress]
  )
  const showPen = isAnimating && penFrame !== null && !penFrame.finished
  const penLift = penFrame ? getPenLiftOffset(penFrame.z) : { dx: 0, dy: 0 }
  const penShadow = penFrame ? getPenShadow(penFrame.z) : null
  const partialPolygon = penFrame?.partial?.polygon ?? null

  const aspectNum = (doc.width / Math.max(1, doc.height)).toFixed(5)
  const maxStageHeight = 'max(300px, calc(100dvh - 18rem))'

  return (
    <div
      onDragOver={(e) => {
        if (!onDropDesignFile || !e.dataTransfer?.types?.includes('Files')) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        if (!isDragOver) setIsDragOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOver(false)
        }
      }}
      onDrop={(e) => {
        if (!onDropDesignFile) return
        e.preventDefault()
        setIsDragOver(false)
        const file = e.dataTransfer?.files?.[0]
        if (file) onDropDesignFile(file)
      }}
      className={`relative w-full overflow-hidden rounded-2xl shadow-2xl border flex items-center justify-center transition-colors ${
        isDragOver ? 'border-[#c69c53] ring-2 ring-[#c69c53]/40' : 'border-[#3a3127]'
      } ${paperStyle === 'seffaf' ? 'checkerboard-bg' : 'bg-[#171310]'}`}
    >
      {isDragOver && (
        <div className="absolute inset-0 z-30 bg-[#161310]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-1.5 text-center px-4 pointer-events-none">
          <span className="text-sm font-semibold text-[#f7e5bd]">
            Levha Dosyasından Tasarımı Geri Yükle
          </span>
          <span className="text-xs text-[#cbbba2]">
            rikapp.tr ile indirdiğiniz PNG, SVG, PDF, MP4 veya WebP dosyasını buraya bırakın
          </span>
        </div>
      )}
      <div
        className="relative mx-auto w-full"
        style={{
          aspectRatio: `${doc.width} / ${doc.height}`,
          maxHeight: maxStageHeight,
          maxWidth: `calc(${maxStageHeight} * ${aspectNum})`,
        }}
      >
        {/* Kağıt & Ebru Dokusu Katmanı */}
        <canvas
          ref={bgCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none select-none"
        />

        {/* Vektörel Rik'a Hat & Kamış Kalem Katmanı */}
        <svg
          viewBox={`0 0 ${doc.width} ${doc.height}`}
          shapeRendering="geometricPrecision"
          className="relative w-full h-full block"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {partialPolygon && (
              <clipPath id="active-rika-nib-clip">
                <polygon points={partialPolygon} />
              </clipPath>
            )}
          </defs>

          {doc.glyphs.length === 0 ? (
            <text
              x={doc.width / 2}
              y={doc.height / 2}
              textAnchor="middle"
              fill={
                isDarkPaperStyle(paperStyle)
                  ? 'rgba(229,193,108,0.4)'
                  : 'rgba(90,70,45,0.45)'
              }
              fontSize="22"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              Metin girdiğinizde Rik&apos;a levhanız burada belirecek...
            </text>
          ) : (
            <>
              {(showGhostGuide || (isAnimating && animProgress < 1)) && showGhostGuide && (
                <g fill={inkColor} opacity={0.11}>
                  {doc.glyphs.map((g) => (
                    <path key={`ghost-${g.id}`} d={g.d} />
                  ))}
                </g>
              )}

              {/* Tamamlanmış ve anlık çizilen harfler */}
              <g fill={inkColor}>
                {doc.glyphs.map((g, gi) => {
                  if (!penFrame) {
                    return <path key={g.id} d={g.d} />
                  }
                  if (gi < penFrame.doneCount) {
                    return <path key={g.id} d={g.d} />
                  }
                  if (penFrame.partial && penFrame.partial.index === gi) {
                    return (
                      <path
                        key={g.id}
                        d={g.d}
                        clipPath={penFrame.partial.polygon ? 'url(#active-rika-nib-clip)' : undefined}
                      />
                    )
                  }
                  return null
                })}
              </g>

              {/* Islak mürekkep parlaması (yeni yazılan kısım kısa süre parlak görünür) */}
              {penFrame && (
                <g fill="#fff6de" style={{ pointerEvents: 'none' }}>
                  {penFrame.wet.map((w) => (
                    <path
                      key={`wet-${doc.glyphs[w.index].id}`}
                      d={doc.glyphs[w.index].d}
                      fillOpacity={0.2 * w.amount}
                    />
                  ))}
                  {penFrame.partial && (
                    <path
                      d={doc.glyphs[penFrame.partial.index].d}
                      fillOpacity={0.2}
                      clipPath={penFrame.partial.polygon ? 'url(#active-rika-nib-clip)' : undefined}
                    />
                  )}
                </g>
              )}

              {/* Hareketli Kamış Kalem (Reed Pen) İmleci */}
              {showPen && penFrame && penShadow && (
                <g style={{ pointerEvents: 'none' }}>
                  <ellipse
                    cx={penFrame.x + penShadow.dx}
                    cy={penFrame.y + penShadow.dy}
                    rx={penShadow.rx}
                    ry={penShadow.ry}
                    fill={`rgba(0,0,0,${penShadow.opacity})`}
                    transform={`rotate(-14 ${penFrame.x + penShadow.dx} ${penFrame.y + penShadow.dy})`}
                  />
                  <g
                    transform={`translate(${penFrame.x + penLift.dx}, ${penFrame.y + penLift.dy}) rotate(${penFrame.tiltDeg})`}
                  >
                    <path
                      d="M 0 0 L 14 -6 L 22 4 L 3 5 Z"
                      fill="#3a2312"
                      stroke="#1c0f07"
                      strokeWidth="0.9"
                    />
                    <circle cx="1.5" cy="1.5" r="2.6" fill={inkColor} opacity={1 - penFrame.z * 0.6} />
                    <path
                      d="M 14 -6 L 86 -34 L 93 -20 L 22 4 Z"
                      fill="#8f5d30"
                      stroke="#4a2c13"
                      strokeWidth="1"
                    />
                    <line x1="48" y1="-19" x2="55" y2="-6" stroke="#4a2c13" strokeWidth="2" />
                  </g>
                </g>
              )}
            </>
          )}

          {/* Alt Türkçe Çeviri / Metin Satırları */}
          {subtitleText &&
            subtitleText.trim().length > 0 &&
            (() => {
              const sub = getTurkishSubtitleSpec(
                doc.width,
                doc.height,
                subtitleText,
                showFrame && paperStyle !== 'seffaf',
                subtitleSize,
                subtitleSingleLine
              )
              if (sub.lines.length === 0) return null
              return (
                <g
                  fill={subtitleColor}
                  fillOpacity={0.92}
                  fontSize={sub.fontSize}
                  fontStyle="italic"
                  fontWeight={500}
                  fontFamily="'Cormorant Garamond', Georgia, serif"
                  textAnchor="middle"
                  style={{ userSelect: 'none', pointerEvents: 'none' }}
                >
                  {sub.lines.map((line, idx) => (
                    <text key={idx} x={sub.x} y={sub.firstBaselineY + idx * sub.lineHeight}>
                      {line}
                    </text>
                  ))}
                </g>
              )
            })()}

          {/* Alt Dış Pervaz İmza / Watermark */}
          {(() => {
            const wm = getWatermarkSpec(
              doc.width,
              doc.height,
              paperStyle,
              showFrame && paperStyle !== 'seffaf',
              frameColor,
              inkColor
            )
            return (
              <text
                x={wm.x}
                y={wm.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill={wm.color}
                fillOpacity={wm.opacity}
                fontSize={wm.fontSize}
                fontWeight={600}
                fontFamily="'Cormorant Garamond', Georgia, serif"
                letterSpacing="0.02em"
                style={{ userSelect: 'none', pointerEvents: 'none' }}
              >
                {wm.text}
              </text>
            )
          })()}
        </svg>
      </div>
    </div>
  )
}
