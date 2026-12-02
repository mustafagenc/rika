/**
 * Rik'a Hat Atölyesi — © 2026 Mustafa Genç (https://mustafagenc.com)
 * PolyForm Noncommercial 1.0.0 — ticari kullanım ve satış yazılı izne tabidir. Bkz. LICENSE
 *
 * Uygulama genelinde tek bir tooltip katmanı. `data-tooltip="..."` niteliği taşıyan her öğe,
 * fareyle üzerine gelindiğinde veya klavyeyle odaklanıldığında açıklamasını tarayıcının
 * gecikmeli `title` balonu yerine anında gösterir. Dokunmatik ekranlarda dokunuşla açılmaz.
 */
import { useEffect, useRef, useState } from 'react'

const TOOLTIP_SELECTOR = '[data-tooltip]'
const SHOW_DELAY_MS = 80
const VIEWPORT_MARGIN = 8
const GAP = 8

interface TooltipState {
  text: string
  left: number
  top: number
  placement: 'top' | 'bottom'
}

function findTooltipTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null
  const el = node.closest<HTMLElement>(TOOLTIP_SELECTOR)
  if (!el) return null
  const text = el.getAttribute('data-tooltip')?.trim()
  return text ? el : null
}

export function TooltipLayer() {
  const [tip, setTip] = useState<TooltipState | null>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef<HTMLElement | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }

    const hide = () => {
      clearTimer()
      const target = targetRef.current
      if (target?.getAttribute('aria-describedby') === 'rika-tooltip') {
        target.removeAttribute('aria-describedby')
      }
      targetRef.current = null
      setTip(null)
    }

    const show = (target: HTMLElement) => {
      clearTimer()
      targetRef.current = target
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        if (targetRef.current !== target || !target.isConnected) return
        const text = target.getAttribute('data-tooltip')?.trim()
        if (!text) return
        const rect = target.getBoundingClientRect()
        const placement: TooltipState['placement'] =
          rect.bottom + GAP + 40 > window.innerHeight ? 'top' : 'bottom'
        if (!target.hasAttribute('aria-describedby')) {
          target.setAttribute('aria-describedby', 'rika-tooltip')
        }
        setTip({
          text,
          left: rect.left + rect.width / 2,
          top: placement === 'bottom' ? rect.bottom + GAP : rect.top - GAP,
          placement,
        })
      }, SHOW_DELAY_MS)
    }

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const target = findTooltipTarget(e.target)
      if (!target) {
        if (targetRef.current) hide()
        return
      }
      if (target !== targetRef.current) show(target)
    }

    const onPointerOut = (e: PointerEvent) => {
      const current = targetRef.current
      if (!current) return
      const next = e.relatedTarget
      if (next instanceof Node && current.contains(next)) return
      hide()
    }

    const onFocusIn = (e: FocusEvent) => {
      const target = findTooltipTarget(e.target)
      if (!target) return
      // Yalnızca klavye odağında göster (fare tıklamasıyla gelen odakta değil)
      if (!target.matches(':focus-visible')) return
      show(target)
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && targetRef.current) hide()
    }

    document.addEventListener('pointerover', onPointerOver)
    document.addEventListener('pointerout', onPointerOut)
    document.addEventListener('pointerdown', hide, true)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', hide)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)

    return () => {
      clearTimer()
      document.removeEventListener('pointerover', onPointerOver)
      document.removeEventListener('pointerout', onPointerOut)
      document.removeEventListener('pointerdown', hide, true)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', hide)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [])

  // Balonun ekran kenarından taşmasını engelle
  useEffect(() => {
    const bubble = bubbleRef.current
    if (!tip || !bubble) return
    const width = bubble.offsetWidth
    const half = width / 2
    const clampedCenter = Math.min(
      Math.max(tip.left, VIEWPORT_MARGIN + half),
      window.innerWidth - VIEWPORT_MARGIN - half
    )
    bubble.style.left = `${clampedCenter}px`
    bubble.style.visibility = 'visible'
  }, [tip])

  if (!tip) return null

  return (
    <div
      ref={bubbleRef}
      id="rika-tooltip"
      role="tooltip"
      className="pointer-events-none fixed z-[100] w-max max-w-[min(18rem,calc(100vw-16px))] rounded-lg border border-[#c69c53]/40 bg-[#1d1813] px-2.5 py-1.5 text-xs leading-snug text-[#f3e6cc] shadow-lg shadow-black/40"
      style={{
        left: tip.left,
        top: tip.top,
        transform: tip.placement === 'bottom' ? 'translateX(-50%)' : 'translate(-50%, -100%)',
        visibility: 'hidden',
      }}
    >
      {tip.text}
    </div>
  )
}
