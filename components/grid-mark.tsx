"use client"

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"

import { cn } from "@/lib/utils"

/**
 * The site mark as a bitmap on its native 13-unit grid (23 × 5 cells),
 * extracted from the path in `site-mark.tsx`.
 */
const BITMAP = [
  "#####.#####.###.#.#####",
  "#.....#...#.#.#.#.#....",
  "#####.#####.#.#.#.#####",
  "....#.#...#.#.#.#.....#",
  "#####.#...#.#.###.#####",
]

const PAD_X = 3
const PAD_Y = 2
const COLS = BITMAP[0].length + PAD_X * 2
const ROWS = BITMAP.length + PAD_Y * 2
const CELL = 10
const INSET = 1.25
const WIDTH = COLS * CELL
const HEIGHT = ROWS * CELL

const SPOTLIGHT_RADIUS = CELL * 7
// Stagger per cell of distance, for the intro wave and the click ripple.
const STEP_MS = 28
const RIPPLE_MS = 600

const LETTER_CELLS = BITMAP.flatMap((row, r) =>
  [...row].flatMap((char, c) =>
    char === "#" ? [{ c: c + PAD_X, r: r + PAD_Y }] : []
  )
)

const ALL_CELLS = Array.from({ length: COLS * ROWS }, (_, i) => ({
  c: i % COLS,
  r: Math.floor(i / COLS),
}))

const MAX_RIPPLE_DISTANCE = Math.hypot(COLS, ROWS)

type Cell = { c: number; r: number }
type Ripple = Cell & { id: number }

/**
 * Fig. 1: the mark drawn as filled cells on an engineering grid.
 * Letters assemble in a diagonal wave on load. Hovering shows a spotlight
 * that brightens the grid, guides through the cursor's row and column, and
 * the cell's coordinates. Clicking sends a ripple across the grid.
 */
export function GridMark({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const gradientRef = useRef<SVGRadialGradientElement>(null)
  const gradientId = useId()
  const maskId = useId()

  const [hover, setHover] = useState<Cell | null>(null)
  const [ripple, setRipple] = useState<Ripple | null>(null)
  const [flashing, setFlashing] = useState(false)

  useEffect(() => {
    if (!flashing) return
    const timeout = window.setTimeout(
      () => setFlashing(false),
      MAX_RIPPLE_DISTANCE * STEP_MS + RIPPLE_MS
    )
    return () => window.clearTimeout(timeout)
  }, [flashing, ripple])

  const toLocal = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return null
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    return point.matrixTransform(ctm.inverse())
  }

  const toCell = (x: number, y: number): Cell => ({
    c: Math.min(COLS - 1, Math.max(0, Math.floor(x / CELL))),
    r: Math.min(ROWS - 1, Math.max(0, Math.floor(y / CELL))),
  })

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const local = toLocal(event)
    if (!local) return

    // The spotlight follows every move without re-rendering the grid.
    gradientRef.current?.setAttribute("cx", String(local.x))
    gradientRef.current?.setAttribute("cy", String(local.y))

    const next = toCell(local.x, local.y)
    setHover((current) =>
      current?.c === next.c && current?.r === next.r ? current : next
    )
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const local = toLocal(event)
    if (!local) return
    const origin = toCell(local.x, local.y)
    setRipple((current) => ({ ...origin, id: (current?.id ?? 0) + 1 }))
    setFlashing(true)
  }

  const letters = useMemo(
    () =>
      LETTER_CELLS.map(({ c, r }) => {
        const delay = ripple
          ? Math.hypot(c - ripple.c, r - ripple.r) * STEP_MS
          : (c - PAD_X + (r - PAD_Y)) * STEP_MS

        return (
          <rect
            // A new key restarts the animation, switching intro → ripple pop.
            key={`${c}-${r}-${ripple?.id ?? 0}`}
            x={c * CELL + INSET}
            y={r * CELL + INSET}
            width={CELL - INSET * 2}
            height={CELL - INSET * 2}
            fill="var(--foreground)"
            className={cn(
              "origin-center [transform-box:fill-box] motion-reduce:animate-none",
              ripple
                ? "animate-[grid-mark-pop_600ms_cubic-bezier(0.22,1,0.36,1)_both]"
                : "animate-[grid-mark-in_500ms_cubic-bezier(0.22,1,0.36,1)_both]"
            )}
            style={{ animationDelay: `${delay}ms` }}
          />
        )
      }),
    [ripple]
  )

  const flash = useMemo(
    () =>
      flashing && ripple
        ? ALL_CELLS.map(({ c, r }) => (
            <rect
              key={`${c}-${r}-${ripple.id}`}
              x={c * CELL}
              y={r * CELL}
              width={CELL}
              height={CELL}
              fill="var(--foreground)"
              className="animate-[grid-mark-flash_600ms_ease-out_both] motion-reduce:hidden"
              style={{
                animationDelay: `${Math.hypot(c - ripple.c, r - ripple.r) * STEP_MS}ms`,
              }}
            />
          ))
        : null,
    [flashing, ripple]
  )

  const gridLines = (
    <>
      {Array.from({ length: COLS + 1 }, (_, i) => (
        <line key={`v${i}`} x1={i * CELL} y1={0} x2={i * CELL} y2={HEIGHT} />
      ))}
      {Array.from({ length: ROWS + 1 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * CELL} x2={WIDTH} y2={i * CELL} />
      ))}
    </>
  )

  return (
    <div className={cn("relative", className)}>
      <svg
        ref={svgRef}
        className="block h-auto w-full touch-manipulation select-none"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        onPointerEnter={handlePointerMove}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHover(null)}
        onPointerDown={handlePointerDown}
        aria-hidden
      >
        <defs>
          <radialGradient
            ref={gradientRef}
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            cx={WIDTH / 2}
            cy={HEIGHT / 2}
            r={SPOTLIGHT_RADIUS}
          >
            <stop offset="0%" stopColor="#fff" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={maskId}>
            <rect width={WIDTH} height={HEIGHT} fill={`url(#${gradientId})`} />
          </mask>
        </defs>

        {/* Base grid. */}
        <g
          stroke="var(--line)"
          className="[&_line]:[vector-effect:non-scaling-stroke]"
        >
          {gridLines}
        </g>

        {/* Brighter grid, revealed only around the cursor. */}
        <g
          mask={`url(#${maskId})`}
          stroke="color-mix(in oklab, var(--muted-foreground) 55%, transparent)"
          className="transition-opacity duration-300 [&_line]:[vector-effect:non-scaling-stroke]"
          style={{ opacity: hover ? 1 : 0 }}
        >
          {gridLines}
        </g>

        {flash}

        {hover && (
          <g className="pointer-events-none">
            <line
              x1={0}
              y1={(hover.r + 0.5) * CELL}
              x2={WIDTH}
              y2={(hover.r + 0.5) * CELL}
              stroke="var(--muted-foreground)"
              strokeOpacity="0.5"
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={(hover.c + 0.5) * CELL}
              y1={0}
              x2={(hover.c + 0.5) * CELL}
              y2={HEIGHT}
              stroke="var(--muted-foreground)"
              strokeOpacity="0.5"
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}

        <g>{letters}</g>

        {hover && (
          <rect
            className="pointer-events-none"
            x={hover.c * CELL}
            y={hover.r * CELL}
            width={CELL}
            height={CELL}
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      <div
        className={cn(
          "pointer-events-none absolute top-0 left-0 font-mono text-xs leading-none text-muted-foreground tabular-nums transition-opacity duration-300",
          hover ? "opacity-100" : "opacity-0"
        )}
        aria-hidden
      >
        x {String(hover?.c ?? 0).padStart(2, "0")} · y{" "}
        {String(hover?.r ?? 0).padStart(2, "0")}
      </div>
    </div>
  )
}
