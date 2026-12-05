"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// Inline redaction bar painted on a canvas. Pressing and dragging erases it
// with a grainy brush (destination-out), like a real scratch card: whatever you
// don't scratch stays covered. Only the keyboard clears the bar in one go.
// Before the canvas paints (SSR, first frame) a CSS background in the text's
// own color hides the words, so nothing leaks.

const CHECK_EVERY = 6 // pointer moves between coverage checks
const SAMPLE_STEP = 4 // sample every Nth pixel when measuring coverage

type Point = { x: number; y: number }

/** Erases a grainy brush stroke from `from` to `to` on a destination-out context. */
function drawStroke(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  brushSize: number
) {
  const dist = Math.hypot(to.x - from.x, to.y - from.y)
  const steps = Math.max(1, Math.ceil(dist / (brushSize / 3)))

  // Interpolate so fast strokes leave a continuous path, not dots.
  for (let s = 0; s <= steps; s++) {
    const px = from.x + ((to.x - from.x) * s) / steps
    const py = from.y + ((to.y - from.y) * s) / steps
    ctx.beginPath()
    ctx.arc(px, py, brushSize * 0.7, 0, Math.PI * 2)
    ctx.fill()
    // Ragged edge: scatter small specks around the core.
    for (let g = 0; g < 6; g++) {
      const a = Math.random() * Math.PI * 2
      const r = brushSize * (0.6 + Math.random() * 0.5)
      ctx.fillRect(px + Math.cos(a) * r, py + Math.sin(a) * r, 2, 2)
    }
  }
}

export type ScratchRevealProps = Omit<
  React.ComponentProps<"span">,
  "children"
> & {
  /** The hidden text. */
  children: React.ReactNode
  /**
   * Color of the redaction bar. Defaults to the current text color.
   */
  coverColor?: string
  /**
   * Radius of the scratch brush, in CSS pixels.
   * @defaultValue 12 */
  brushSize?: number
  /**
   * Fraction of the bar (0–1) that must be scratched off before `onReveal`
   * fires. The rest of the bar stays in place.
   * @defaultValue 0.5 */
  threshold?: number
  /** Called once when `threshold` is reached, or the bar is cleared with the keyboard. */
  onReveal?: () => void
}

export function ScratchReveal({
  children,
  coverColor,
  brushSize = 12,
  threshold = 0.5,
  onReveal,
  className,
  onKeyDown,
  ...props
}: ScratchRevealProps) {
  const rootRef = React.useRef<HTMLSpanElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const last = React.useRef<Point | null>(null)
  const moves = React.useRef(0)

  // revealed: threshold reached. cleared: whole bar removed via keyboard.
  const [revealed, setRevealed] = React.useState(false)
  const [cleared, setCleared] = React.useState(false)

  const revealedRef = React.useRef(false)

  function reveal() {
    if (revealedRef.current) return
    revealedRef.current = true
    setRevealed(true)
    onReveal?.()
  }

  // Paint the cover with a subtle grain. On resize or recolor, repaint it and
  // mask it with a snapshot of the old canvas, so existing scratches survive.
  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas || cleared) return

    const paint = () => {
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      let snapshot: HTMLCanvasElement | null = null
      if (root.dataset.painted !== undefined) {
        snapshot = document.createElement("canvas")
        snapshot.width = canvas.width
        snapshot.height = canvas.height
        snapshot.getContext("2d")?.drawImage(canvas, 0, 0)
      }

      const { width, height } = root.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = "source-over"
      ctx.fillStyle = coverColor ?? getComputedStyle(root).color
      ctx.fillRect(0, 0, width, height)

      // Grain: faint speckles in both directions so it reads on any color.
      for (let i = 0; i < (width * height) / 6; i++) {
        ctx.fillStyle =
          Math.random() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.12)"
        ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1)
      }

      if (snapshot) {
        // Keep the new cover only where the old one was still opaque.
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = "destination-in"
        ctx.drawImage(snapshot, 0, 0, canvas.width, canvas.height)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      root.dataset.painted = ""
    }

    paint()
    const observer = new ResizeObserver(paint)
    observer.observe(root)
    return () => observer.disconnect()
  }, [coverColor, cleared])

  function scratch(x: number, y: number) {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx) return
    ctx.globalCompositeOperation = "destination-out"

    drawStroke(ctx, last.current ?? { x, y }, { x, y }, brushSize)
    last.current = { x, y }

    if (++moves.current % CHECK_EVERY === 0) checkCoverage()
  }

  function checkCoverage() {
    if (revealedRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let cleared = 0
    let total = 0
    for (let i = 3; i < data.length; i += 4 * SAMPLE_STEP) {
      total++
      if (data[i] < 128) cleared++
    }
    if (total && cleared / total >= threshold) reveal()
  }

  function scratchAt(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    scratch(e.clientX - rect.left, e.clientY - rect.top)
  }

  // Scratch only while pressed. Capturing the pointer keeps a fast stroke
  // going even if it briefly leaves the bar.
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    last.current = null
    scratchAt(e)
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    scratchAt(e)
  }

  function endStroke() {
    last.current = null
    checkCoverage()
  }

  return (
    <span
      ref={rootRef}
      data-slot="scratch-reveal"
      data-revealed={revealed || undefined}
      role={cleared ? undefined : "button"}
      tabIndex={cleared ? undefined : 0}
      aria-label={cleared ? undefined : "Hidden text. Press Enter to reveal."}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (!cleared && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault()
          setCleared(true)
          reveal()
        }
      }}
      className={cn(
        "relative inline-block rounded-[3px] px-0.5 align-baseline outline-none",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50",
        !cleared && "not-data-painted:bg-current",
        !cleared && "select-none",
        className
      )}
      {...props}
    >
      <span aria-hidden={!revealed}>{children}</span>
      <canvas
        ref={canvasRef}
        aria-hidden
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        className={cn(
          "absolute inset-0 size-full touch-none rounded-[inherit] transition-opacity duration-500 ease-out",
          cleared
            ? "pointer-events-none opacity-0"
            : "cursor-grab active:cursor-grabbing"
        )}
      />
    </span>
  )
}
