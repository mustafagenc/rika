import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import type { ShapedDocument, ShapedGlyphItem } from '../lib/rikaShaper'
import {
  type FrameStyleId,
  type PaperStyleId,
  getWatermarkSpec,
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
  isAnimating: boolean
  animProgress: number // 0..1
  showGhostGuide: boolean
}

export const CalligraphyStage: React.FC<CalligraphyStageProps> = ({
  doc,
  paperStyle,
  textureIntensity = 1,
  showFrame,
  frameStyle = 'klasik',
  frameColor,
  inkColor,
  isAnimating,
  animProgress,
  showGhostGuide,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)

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

  const currentWeight = animProgress * doc.totalWeight

  const activePenState = useMemo(() => {
    if (!isAnimating || doc.glyphs.length === 0 || animProgress >= 1) return null

    let activeGlyph: ShapedGlyphItem | null = null
    for (const g of doc.glyphs) {
      if (currentWeight >= g.startWeight && currentWeight <= g.endWeight) {
        activeGlyph = g
        break
      }
    }
    if (!activeGlyph) {
      activeGlyph = doc.glyphs[0]
    }

    const localT =
      activeGlyph.durationWeight > 0
        ? Math.min(1, Math.max(0, (currentWeight - activeGlyph.startWeight) / activeGlyph.durationWeight))
        : 1

    const penX = activeGlyph.maxX - (activeGlyph.maxX - activeGlyph.minX) * localT
    const penY =
      activeGlyph.minY +
      (activeGlyph.maxY - activeGlyph.minY) * (activeGlyph.isMark ? 0.5 : 0.35 + 0.3 * localT)

    return {
      glyph: activeGlyph,
      localT,
      penX,
      penY,
    }
  }, [isAnimating, doc.glyphs, doc.totalWeight, animProgress, currentWeight])

  const aspectNum = (doc.width / Math.max(1, doc.height)).toFixed(5)
  const maxStageHeight = 'max(300px, calc(100dvh - 14.5rem))'

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl shadow-2xl border border-[#3a3127] flex items-center justify-center ${
        paperStyle === 'seffaf' ? 'checkerboard-bg' : 'bg-[#171310]'
      }`}
    >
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
            {activePenState && (
              <clipPath id="active-rika-nib-clip">
                <rect
                  x={
                    activePenState.glyph.maxX -
                    (activePenState.glyph.maxX - activePenState.glyph.minX + 24) * activePenState.localT
                  }
                  y={activePenState.glyph.minY - 16}
                  width={
                    (activePenState.glyph.maxX - activePenState.glyph.minX + 36) * activePenState.localT + 4
                  }
                  height={activePenState.glyph.maxY - activePenState.glyph.minY + 32}
                />
              </clipPath>
            )}
          </defs>

          {doc.glyphs.length === 0 ? (
            <text
              x={doc.width / 2}
              y={doc.height / 2}
              textAnchor="middle"
              fill={
                paperStyle === 'ebru-gece' || paperStyle === 'zumrut-zer'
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
                {doc.glyphs.map((g) => {
                  if (!isAnimating && animProgress >= 1) {
                    return <path key={g.id} d={g.d} />
                  }
                  if (currentWeight >= g.endWeight) {
                    return <path key={g.id} d={g.d} />
                  }
                  if (activePenState && activePenState.glyph.id === g.id) {
                    return (
                      <path
                        key={g.id}
                        d={g.d}
                        clipPath="url(#active-rika-nib-clip)"
                      />
                    )
                  }
                  return null
                })}
              </g>

              {/* Hareketli Kamış Kalem (Reed Pen) İmleci */}
              {activePenState && (
                <g
                  transform={`translate(${activePenState.penX}, ${activePenState.penY}) rotate(-38)`}
                  style={{ pointerEvents: 'none' }}
                >
                  <ellipse cx="14" cy="-12" rx="18" ry="4" fill="rgba(0,0,0,0.18)" />
                  <path
                    d="M 0 0 L 14 -6 L 22 4 L 3 5 Z"
                    fill="#3a2312"
                    stroke="#1c0f07"
                    strokeWidth="0.9"
                  />
                  <circle cx="1.5" cy="1.5" r="2.6" fill={inkColor} />
                  <path
                    d="M 14 -6 L 86 -34 L 93 -20 L 22 4 Z"
                    fill="#8f5d30"
                    stroke="#4a2c13"
                    strokeWidth="1"
                  />
                  <line x1="48" y1="-19" x2="55" y2="-6" stroke="#4a2c13" strokeWidth="2" />
                </g>
              )}
            </>
          )}

          {/* Sağ Alt Dış Pervaz İmza / Watermark */}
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
                textAnchor="end"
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
