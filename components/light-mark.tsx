"use client"

import { useEffect, useId, useRef } from "react"

import { cn } from "@/lib/utils"

import { MARK_PATH, MARK_SIZE } from "./site-mark"

const PAD_X = 60
const PAD_Y = 36
const WIDTH = MARK_SIZE.width + PAD_X * 2
const HEIGHT = MARK_SIZE.height + PAD_Y * 2
const CENTER = { x: WIDTH / 2, y: HEIGHT / 2 }

// The scene is lit by a point light at LIGHT_Z above the floor; the mark is a
// slab MARK_Z tall. Shadows follow similar triangles: offset = (P - L) · h / (Lz - h).
const LIGHT_Z = 110
const MARK_Z = 14
const MAX_SHADOW = 64
const SHADOW_STEPS = 28

const FLOOR_RADIUS = 170
const SHADE_RADIUS = 280
// Fraction of the remaining distance the light covers each frame.
const FOLLOW = 0.1

type Point = { x: number; y: number }

function idlePosition(time: number): Point {
  // A slow elliptical orbit above the mark, about 24s per turn.
  const angle = time / 3800 - Math.PI / 2
  return {
    x: CENTER.x + Math.cos(angle) * WIDTH * 0.42,
    y: CENTER.y + Math.sin(angle) * HEIGHT * 0.55,
  }
}

function shadowOffset(light: Point): Point {
  const dx = CENTER.x - light.x
  const dy = CENTER.y - light.y
  const scale = MARK_Z / (LIGHT_Z - MARK_Z)
  const length = Math.hypot(dx, dy) * scale
  const clamp = length > MAX_SHADOW ? MAX_SHADOW / length : 1
  return { x: dx * scale * clamp, y: dy * scale * clamp }
}

/**
 * Fig. 1: the mark as a solid slab on a drafting floor, lit by a point light.
 * The light follows the cursor (or orbits on its own when the pointer is
 * away), casting a long soft shadow, shading the mark, and revealing the
 * floor grid around it. Every frame writes attributes directly, so React
 * never re-renders while it moves.
 */
export function LightMark({ className }: { className?: string }) {
  const id = useId()
  const ids = {
    shape: `${id}-shape`,
    grid: `${id}-grid`,
    floor: `${id}-floor`,
    floorMask: `${id}-floor-mask`,
    shade: `${id}-shade`,
    blur: `${id}-blur`,
  }

  const svgRef = useRef<SVGSVGElement>(null)
  const floorRef = useRef<SVGRadialGradientElement>(null)
  const shadeRef = useRef<SVGRadialGradientElement>(null)
  const shadowRefs = useRef<(SVGUseElement | null)[]>([])
  const lightRef = useRef<SVGGElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let pointer: Point | null = null
    let visible = true
    let frame = 0
    const start = performance.now()
    const light = reduceMotion.matches
      ? { x: WIDTH * 0.2, y: PAD_Y * 0.4 }
      : idlePosition(0)

    const render = () => {
      const { x, y } = light

      floorRef.current?.setAttribute("cx", `${x}`)
      floorRef.current?.setAttribute("cy", `${y}`)
      shadeRef.current?.setAttribute("cx", `${x}`)
      shadeRef.current?.setAttribute("cy", `${y}`)
      lightRef.current?.setAttribute("transform", `translate(${x} ${y})`)

      const offset = shadowOffset(light)
      shadowRefs.current.forEach((node, i) => {
        const t = (i + 1) / SHADOW_STEPS
        node?.setAttribute(
          "transform",
          `translate(${offset.x * t} ${offset.y * t})`
        )
      })

      if (readoutRef.current) {
        const azimuth =
          (Math.atan2(y - CENTER.y, x - CENTER.x) * 180) / Math.PI + 90
        const elevation =
          (Math.atan2(LIGHT_Z, Math.hypot(x - CENTER.x, y - CENTER.y)) * 180) /
          Math.PI
        readoutRef.current.textContent = `az ${String(
          Math.round((azimuth + 360) % 360)
        ).padStart(3, "0")}° · el ${String(Math.round(elevation)).padStart(2, "0")}°`
      }
    }

    const tick = (now: number) => {
      const target =
        pointer ?? (reduceMotion.matches ? light : idlePosition(now - start))
      light.x += (target.x - light.x) * FOLLOW
      light.y += (target.y - light.y) * FOLLOW
      render()
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const toLocal = (event: PointerEvent): Point | null => {
      const ctm = svg.getScreenCTM()
      if (!ctm) return null
      const point = svg.createSVGPoint()
      point.x = event.clientX
      point.y = event.clientY
      const local = point.matrixTransform(ctm.inverse())
      return { x: local.x, y: local.y }
    }

    const onMove = (event: PointerEvent) => {
      pointer = toLocal(event)
    }
    const onLeave = () => {
      pointer = null
    }

    // Stop animating while the figure is scrolled out of view.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) frame = requestAnimationFrame(tick)
    })

    svg.addEventListener("pointermove", onMove)
    svg.addEventListener("pointerleave", onLeave)
    observer.observe(svg)
    render()
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      svg.removeEventListener("pointermove", onMove)
      svg.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return (
    <div className={cn("relative", className)}>
      <svg
        ref={svgRef}
        className="block h-auto w-full touch-pan-y"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden
      >
        <defs>
          <path
            id={ids.shape}
            d={MARK_PATH}
            transform={`translate(${PAD_X} ${PAD_Y})`}
          />

          <pattern
            id={ids.grid}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            x={PAD_X}
            y={PAD_Y}
          >
            <path
              d="M10 0H0V10"
              fill="none"
              stroke="var(--muted-foreground)"
              strokeWidth="0.5"
            />
          </pattern>

          <radialGradient
            ref={floorRef}
            id={ids.floor}
            gradientUnits="userSpaceOnUse"
            cx={CENTER.x}
            cy={CENTER.y}
            r={FLOOR_RADIUS}
          >
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>

          <mask id={ids.floorMask}>
            <rect width={WIDTH} height={HEIGHT} fill={`url(#${ids.floor})`} />
          </mask>

          {/* Darkens the mark's surface as it falls away from the light. */}
          <radialGradient
            ref={shadeRef}
            id={ids.shade}
            gradientUnits="userSpaceOnUse"
            cx={CENTER.x}
            cy={CENTER.y}
            r={SHADE_RADIUS}
          >
            <stop offset="0%" stopColor="var(--background)" stopOpacity="0" />
            <stop
              offset="100%"
              stopColor="var(--background)"
              stopOpacity="0.5"
            />
          </radialGradient>

          <filter id={ids.blur} x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
        </defs>

        {/* Floor grid, visible only where the light reaches. */}
        <rect
          width={WIDTH}
          height={HEIGHT}
          fill={`url(#${ids.grid})`}
          mask={`url(#${ids.floorMask})`}
        />

        {/* Long shadow: stacked translucent copies, densest at the base. */}
        <g
          filter={`url(#${ids.blur})`}
          fill="var(--foreground)"
          opacity="0.5"
          className="dark:opacity-30"
        >
          {Array.from({ length: SHADOW_STEPS }, (_, i) => (
            <use
              key={i}
              ref={(node) => {
                shadowRefs.current[i] = node
              }}
              href={`#${ids.shape}`}
              fillOpacity={0.09 * (1 - i / SHADOW_STEPS)}
            />
          ))}
        </g>

        <use href={`#${ids.shape}`} fill="var(--foreground)" />
        <use href={`#${ids.shape}`} fill={`url(#${ids.shade})`} />

        {/* The light source. */}
        <g ref={lightRef} className="text-muted-foreground">
          <circle r="7" fill="currentColor" fillOpacity="0.08" />
          <circle r="1.5" fill="currentColor" />
          <path
            d="M-6 0H-3M3 0H6M0 -6V-3M0 3V6"
            stroke="currentColor"
            strokeWidth="0.75"
          />
        </g>
      </svg>

      <span
        ref={readoutRef}
        className="pointer-events-none absolute top-0 left-0 font-mono text-xs leading-none text-[color-mix(in_oklab,var(--muted-foreground)_60%,var(--background))] tabular-nums select-none"
        aria-hidden
      />
    </div>
  )
}
