"use client"

import { useEffect, useId, useRef } from "react"

import { InlineScript } from "@/components/inline-script"
import { cn } from "@/lib/utils"

/*
 * Fig. 1: the mark on a dot-matrix display, in the manner of Spot
 * (github.com/sansalgo/spot): a fixed grid of square dots, each off, dim or
 * on, stepped frame by frame. Between rests on the mark it plays a scene
 * picked at random; in December it plays a snowfall loop instead. Dots are
 * drawn on a canvas in the manner of React Bits' Pixel Card, snapped to whole
 * device pixels so they stay crisp at any density, and React renders the
 * figure once.
 */

// The site mark on its 13-unit grid (see MARK_PATH in site-mark.tsx).
const WORD = [
  "#####.#####.###.#.#####",
  "#.....#...#.#.#.#.#....",
  "#####.#####.#.#.#.#####",
  "....#.#...#.#.#.#.....#",
  "#####.#...#.#.###.#####",
]

const COLS = 41
const ROWS = 21
// The figure's shape. 41 × 21 cells come within 2% of it; the grid is centred
// in whatever is left over, so dots stay square.
const ASPECT = 1.91
const SIZE = COLS * ROWS

// Milliseconds per scene frame.
const TICK = 70

const OFF = 0
const DIM = 1
const ON = 2

type Frame = Uint8Array

const at = (c: number, r: number) => r * COLS + c

/** Pixel art centred on the display: "#" on, "+" dim, anything else off. */
function spriteFrame(sprite: string[], onLevel = ON): Frame {
  const frame = new Uint8Array(SIZE)
  const x = Math.floor((COLS - sprite[0].length) / 2)
  const y = Math.floor((ROWS - sprite.length) / 2)
  sprite.forEach((row, r) => {
    ;[...row].forEach((pixel, c) => {
      if (pixel === "#") frame[at(x + c, y + r)] = onLevel
      else if (pixel === "+") frame[at(x + c, y + r)] = DIM
    })
  })
  return frame
}

const MARK = spriteFrame(WORD)
const MARK_DIM = spriteFrame(WORD, DIM)

const random = (min: number, max: number) => min + Math.random() * (max - min)
const randomInt = (min: number, max: number) => Math.floor(random(min, max + 1))

/** Writes one frame for local tick t; returns true on its last frame. */
type Step = (frame: Frame, t: number) => boolean
type Phase = () => Step
type Scene = { name: string; phases: Phase[] }

// Phases ----------------------------------------------------------------------

const hold =
  (ticks: number): Phase =>
  () =>
  (frame, t) => {
    frame.set(MARK)
    return t >= ticks
  }

/** Each dot switches from the current frame to the target at its own random tick. */
const settle =
  (target: Frame, ticks: number): Phase =>
  () => {
    let from: Frame | null = null
    const switchAt = Uint8Array.from({ length: SIZE }, () =>
      randomInt(0, ticks)
    )
    return (frame, t) => {
      from ??= frame.slice()
      for (let i = 0; i < SIZE; i++) {
        frame[i] = t >= switchAt[i] ? target[i] : from[i]
      }
      return t >= ticks
    }
  }

/** Rings spread from a random point; where a ring passes, the mark inverts. */
const ripples = (): Step => {
  const center = { c: random(0, COLS - 1), r: random(0, ROWS - 1) }
  const count = randomInt(2, 4)
  const gap = randomInt(8, 14)
  const speed = 0.55
  const reach = Math.hypot(COLS, ROWS)
  return (frame, t) => {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = at(c, r)
        const d = Math.hypot(c - center.c, (r - center.r) * 1.1)
        let level = MARK[i]
        for (let k = 0; k < count; k++) {
          const radius = (t - k * gap) * speed
          if (radius < 0) continue
          const edge = Math.abs(d - radius)
          if (edge < 0.6) level = MARK[i] ? OFF : ON
          else if (edge < 1.4 && d < radius && level === OFF) level = DIM
        }
        frame[i] = level
      }
    }
    return (t - (count - 1) * gap) * speed > reach
  }
}

/** Drops fall through a dimmed mark, lighting it as they pass. */
const rain = (ticks: number): Step => {
  type Drop = { c: number; y: number; speed: number }
  const tail = 3
  let drops: Drop[] = []
  return (frame, t) => {
    frame.set(MARK_DIM)
    if (t < ticks) {
      for (let k = 0; k < 2; k++) {
        if (Math.random() < 0.55) {
          drops.push({
            c: randomInt(0, COLS - 1),
            y: -1,
            speed: random(0.45, 1),
          })
        }
      }
    }
    drops = drops.filter((drop) => drop.y - tail < ROWS)
    for (const drop of drops) {
      drop.y += drop.speed
      const head = Math.floor(drop.y)
      for (let k = 0; k < tail; k++) {
        const r = head - k
        if (r >= 0 && r < ROWS) {
          const i = at(drop.c, r)
          frame[i] = Math.max(frame[i], k === 0 ? ON : DIM)
        }
      }
    }
    return t >= ticks && drops.length === 0
  }
}

/** Conway's life, seeded from the frame plus a few random cells. */
const life = (generations: number): Step => {
  let cells: Uint8Array | null = null
  let previous = new Uint8Array(SIZE)
  return (frame, t) => {
    if (!cells) {
      cells = Uint8Array.from(frame, (level) => (level === ON ? 1 : 0))
      for (let k = 0; k < 30; k++) cells[randomInt(0, SIZE - 1)] = 1
    } else if (t % 2 === 0) {
      const next = new Uint8Array(SIZE)
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          let n = 0
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr || dc) {
                n += cells[at((c + dc + COLS) % COLS, (r + dr + ROWS) % ROWS)]
              }
            }
          }
          const alive = cells[at(c, r)]
          next[at(c, r)] = n === 3 || (alive && n === 2) ? 1 : 0
        }
      }
      previous = cells
      cells = next
    }
    for (let i = 0; i < SIZE; i++) {
      frame[i] = cells[i] ? ON : previous[i] ? DIM : OFF
    }
    return t >= generations * 2
  }
}

const HEART = spriteFrame([
  ".............",
  "...##...##...",
  "..#+##.####..",
  ".#+#########.",
  ".###########.",
  "..#########..",
  "...#######...",
  "....#####....",
  ".....###.....",
  "......#......",
  ".............",
])

const HEART_BEAT = spriteFrame([
  "..###...###..",
  ".#+###.#####.",
  "#+###########",
  "#############",
  "#############",
  ".###########.",
  "..#########..",
  "...#######...",
  "....#####....",
  ".....###.....",
  "......#......",
])

// One heartbeat, "lub-dub" then a rest, in ticks.
const BEAT = 16

/** A heart in the middle of the display, beating. */
const heartbeat =
  (beats: number): Phase =>
  () =>
  (frame, t) => {
    const p = t % BEAT
    const swollen = p < 2 || (p >= 4 && p < 6)
    frame.set(swollen ? HEART_BEAT : HEART)
    return t >= beats * BEAT
  }

// Scenes ----------------------------------------------------------------------

// Every scene starts and ends on the mark.
const SCENES: (() => Scene)[] = [
  () => ({ name: "ripple", phases: [() => ripples()] }),
  () => ({
    name: "rain",
    phases: [
      settle(MARK_DIM, 8),
      () => rain(randomInt(50, 80)),
      settle(MARK, 10),
    ],
  }),
  () => ({
    name: "life",
    phases: [() => life(randomInt(30, 45)), settle(MARK, 20)],
  }),
  () => ({
    name: "heart",
    phases: [settle(HEART, 14), heartbeat(randomInt(4, 6)), settle(MARK, 16)],
  }),
]

/** Plays scenes in random order (never the same twice in a row), resting on the mark between them. */
function* playlist(): Generator<Scene> {
  let last = -1
  yield { name: "mark", phases: [hold(30)] }
  while (true) {
    let next = randomInt(0, SCENES.length - 1)
    if (next === last) next = (next + 1) % SCENES.length
    last = next
    yield SCENES[next]()
    yield { name: "mark", phases: [hold(randomInt(35, 70))] }
  }
}

// Christmas ---------------------------------------------------------------------

// The word stands in front of the snow: flakes pass behind it.
const SIGN = {
  c0: Math.floor((COLS - WORD[0].length) / 2),
  c1: Math.floor((COLS - WORD[0].length) / 2) + WORD[0].length - 1,
  r0: Math.floor((ROWS - WORD.length) / 2),
  r1: Math.floor((ROWS - WORD.length) / 2) + WORD.length - 1,
}
const behindSign = (c: number, r: number) =>
  c >= SIGN.c0 && c <= SIGN.c1 && r >= SIGN.r0 && r <= SIGN.r1

// A small pine either side of the mark, a star on top: "#" lit, "+" dim (the
// ornaments).
const TREE = [
  "...#...",
  "..###..",
  "...#...",
  "..#+#..",
  ".##+##.",
  "..###..",
  ".#+###.",
  "####+##",
  "...#...",
]
const TREE_X = [1, COLS - TREE[0].length - 1]
const TREE_Y = ROWS - TREE.length

/** Cells of each tree where the sprite matches. */
const treeCells = (match: (pixel: string, c: number, r: number) => boolean) =>
  TREE_X.map((x) =>
    TREE.flatMap((row, r) =>
      [...row].flatMap((pixel, c) =>
        match(pixel, c, r) ? [at(x + c, TREE_Y + r)] : []
      )
    )
  )

const ORNAMENTS = treeCells((pixel) => pixel === "+")
// The star's four points; its centre stays lit.
const STAR_POINTS = treeCells(
  (pixel, c, r) => pixel === "#" && r <= 2 && !(r === 1 && c === 3)
)

/** The December still: the mark between two trees. */
const WINTER = (() => {
  const frame = MARK.slice()
  for (const x of TREE_X) {
    TREE.forEach((row, r) => {
      ;[...row].forEach((pixel, c) => {
        if (pixel === "#") frame[at(x + c, TREE_Y + r)] = ON
        else if (pixel === "+") frame[at(x + c, TREE_Y + r)] = DIM
      })
    })
  }
  return frame
})()

/**
 * Snow drifts past the mark and the trees on a gentle wind, and melts at the
 * bottom; the ornaments blink and the stars glint. Never finishes.
 */
const snowfall = (): Step => {
  type Flake = {
    x: number
    y: number
    vy: number
    sway: number
    bright: boolean
  }
  let flakes: Flake[] = []
  return (frame, t) => {
    const wind = 0.06 * Math.sin(t / 90) + 0.04 * Math.sin(t / 23)

    if (Math.random() < 0.25) {
      flakes.push({
        x: random(-4, COLS + 3),
        y: -1,
        vy: random(0.2, 0.42),
        sway: random(0, Math.PI * 2),
        bright: Math.random() < 0.18,
      })
    }

    frame.set(WINTER)

    // The lights wake after the still first frame, then chase in threes; the
    // two trees run out of step.
    if (t > 12) {
      ORNAMENTS.forEach((cells, tree) => {
        cells.forEach((i, k) => {
          if ((Math.floor(t / 5) + k + tree) % 3 === 0) frame[i] = ON
        })
      })
      STAR_POINTS.forEach((cells, tree) => {
        if ((t + tree * 23) % 47 < 3) for (const i of cells) frame[i] = DIM
      })
    }

    flakes = flakes.filter((flake) => {
      flake.x += wind + Math.sin(t * 0.12 + flake.sway) * 0.08
      flake.y += flake.vy
      const c = Math.round(flake.x)
      const r = Math.floor(flake.y)
      if (r >= ROWS || c < -5 || c > COLS + 4) return false
      if (r < 0 || c < 0 || c >= COLS || behindSign(c, r)) return true
      const i = at(c, r)
      // Flakes pass behind the trees.
      if (WINTER[i] && !MARK[i]) return true
      frame[i] = flake.bright ? ON : Math.max(frame[i], DIM)
      return true
    })
    return false
  }
}

/** December plays the snowfall loop and nothing else. */
function* christmas(): Generator<Scene> {
  yield { name: "snow", phases: [() => snowfall()] }
}

// Self-contained, so the pre-hydration script can make the same call.
function isChristmas() {
  return new Date().getMonth() === 11
}

// Rendering -------------------------------------------------------------------

// Displayed brightness for off, dim and on.
const LEVEL_VALUE = [0, 0.45, 1]
// Seconds for a dot to ramp fully up or down.
const RISE = 0.08
const FALL = 0.18
// Seconds for the twinkle to ease in after the still first frame.
const TWINKLE_IN = 1.5
// Opacity steps; dots are batched into one fill per step.
const ALPHA_STEPS = 24

// The helpers below are serialized via `.toString()` into the pre-hydration
// script, so they must stay self-contained: globals and arguments only.

/** A whole-device-pixel grid, centred in the canvas. */
function gridLayout(width: number, height: number, cols: number, rows: number) {
  const pitch = Math.max(1, Math.floor(Math.min(width / cols, height / rows)))
  return {
    pitch,
    originX: Math.floor((width - pitch * cols) / 2),
    originY: Math.floor((height - pitch * rows) / 2),
  }
}

type DotLook = { size: number; bucket: number }

/**
 * One dot's snapped size and opacity step, from its brightness (0–1), its
 * twinkle wave (−1–1) and its switch-on kick (0–1). The size keeps the
 * cell's parity, so the dot centres on whole pixels.
 */
function dotLook(
  v: number,
  wave: number,
  kick: number,
  sparkle: boolean,
  pitch: number,
  steps: number,
  out: DotLook
) {
  // Unlit dots shimmer more than lit ones, so the mark stays legible.
  const amp = 0.4 * (1 - v * 0.65)
  let size = pitch * (0.3 + 0.56 * v) * (1 - amp * (0.5 - 0.5 * wave))
  let alpha = 0.16 + 0.84 * v + 0.08 * wave
  if (sparkle) alpha += 0.3 * Math.max(0, wave) * (1 - v)
  size *= 1 + kick * 0.15
  alpha += kick * 0.3
  const odd = pitch % 2
  out.size = Math.min(
    pitch,
    Math.max(0, 2 * Math.round((size - odd) / 2) + odd)
  )
  out.bucket = Math.round(Math.min(1, alpha) * steps)
}

/**
 * Paints the still mark straight into the canvas before hydration, sized to
 * its device pixels, so the figure is there on first paint. The live
 * renderer starts from this exact frame.
 */
function paintStill(
  id: string,
  stills: { usual: string; winter: string },
  winter: typeof isChristmas,
  values: number[],
  cols: number,
  rows: number,
  steps: number,
  layout: typeof gridLayout,
  look: typeof dotLook
) {
  try {
    const canvas = document.getElementById(id) as HTMLCanvasElement | null
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const rect = canvas.getBoundingClientRect()
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.round(rect.width * ratio)
    canvas.height = Math.round(rect.height * ratio)
    const { pitch, originX, originY } = layout(
      canvas.width,
      canvas.height,
      cols,
      rows
    )
    ctx.fillStyle = getComputedStyle(canvas).color
    const out = { size: 0, bucket: 0 }
    const levels = winter() ? stills.winter : stills.usual
    for (let i = 0; i < levels.length; i++) {
      look(values[+levels[i]], 0, 0, false, pitch, steps, out)
      if (!out.size || out.bucket <= 0) continue
      const c = i % cols
      const r = (i - c) / cols
      const inset = (pitch - out.size) / 2
      ctx.globalAlpha = out.bucket / steps
      ctx.fillRect(
        originX + c * pitch + inset,
        originY + r * pitch + inset,
        out.size,
        out.size
      )
    }
  } catch {}
}

function getStillScript(id: string) {
  const args = [
    JSON.stringify(id),
    JSON.stringify({ usual: MARK.join(""), winter: WINTER.join("") }),
    isChristmas.toString(),
    JSON.stringify(LEVEL_VALUE),
    COLS,
    ROWS,
    ALPHA_STEPS,
    gridLayout.toString(),
    dotLook.toString(),
  ]
  return `(${paintStill.toString()})(${args.join(",")})`
}

export function SpotMark({ className }: { className?: string }) {
  const canvasId = `spot-mark-${useId()}`
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // Per-dot character, fixed for the life of the figure.
    const phase = Float32Array.from(
      { length: SIZE },
      () => Math.random() * Math.PI * 2
    )
    const rate = Float32Array.from(
      { length: SIZE },
      () => 0.55 + Math.random() * 0.9
    )
    // About one dot in twelve sparkles when it twinkles.
    const sparkle = Uint8Array.from({ length: SIZE }, () =>
      Math.random() > 0.92 ? 1 : 0
    )

    // Animated state.
    const winter = isChristmas()
    // Starts from the same still the pre-hydration script painted.
    const still = winter ? WINTER : MARK
    const value = Float32Array.from(still, (level) => LEVEL_VALUE[level])
    const kick = new Float32Array(SIZE)
    let time = 0

    // Scene state.
    const frame = still.slice()
    const shown = still.slice()
    const scenes = winter ? christmas() : playlist()
    let scene = scenes.next().value as Scene
    let phaseIndex = 0
    let step = scene.phases[0]()
    let start = 0
    let tick = 0

    // Layout, all in device pixels.
    let pitch = 0
    let originX = 0
    let originY = 0
    let color = "currentColor"

    // Per-frame scratch: each dot's snapped size, bucketed by opacity step.
    const dotSize = new Uint16Array(SIZE)
    const bucketOf = new Uint8Array(SIZE)
    const bucketCount = new Uint16Array(ALPHA_STEPS + 1)
    const bucketNext = new Uint16Array(ALPHA_STEPS + 1)
    const order = new Uint16Array(SIZE)
    const look: DotLook = { size: 0, bucket: 0 }

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!pitch) return

      // The twinkle eases in, so the first frame is the still pre-hydration one.
      const twinkle = reduce ? 0 : Math.min(1, time / TWINKLE_IN)
      bucketCount.fill(0)
      for (let i = 0; i < SIZE; i++) {
        bucketOf[i] = 0
        const wave = twinkle * Math.sin(phase[i] + time * 1.35 * rate[i])
        dotLook(
          value[i],
          wave,
          kick[i],
          sparkle[i] === 1,
          pitch,
          ALPHA_STEPS,
          look
        )
        if (!look.size || look.bucket <= 0) continue
        dotSize[i] = look.size
        bucketOf[i] = look.bucket
        bucketCount[look.bucket]++
      }

      // Counting sort by bucket, so each opacity is one path and one fill.
      let offset = 0
      for (let b = 1; b <= ALPHA_STEPS; b++) {
        bucketNext[b] = offset
        offset += bucketCount[b]
      }
      for (let i = 0; i < SIZE; i++) {
        const b = bucketOf[i]
        if (b) order[bucketNext[b]++] = i
      }

      ctx.fillStyle = color
      let from = 0
      for (let b = 1; b <= ALPHA_STEPS; b++) {
        const to = from + bucketCount[b]
        if (to === from) continue
        ctx.globalAlpha = b / ALPHA_STEPS
        ctx.beginPath()
        for (let k = from; k < to; k++) {
          const i = order[k]
          const c = i % COLS
          const r = (i - c) / COLS
          const s = dotSize[i]
          const inset = (pitch - s) / 2
          ctx.rect(
            originX + c * pitch + inset,
            originY + r * pitch + inset,
            s,
            s
          )
        }
        ctx.fill()
        from = to
      }
      ctx.globalAlpha = 1
    }

    const advance = () => {
      if (step(frame, tick - start)) {
        start = tick + 1
        phaseIndex += 1
        if (phaseIndex === scene.phases.length) {
          scene = scenes.next().value as Scene
          phaseIndex = 0
        }
        step = scene.phases[phaseIndex]()
      }
      tick += 1
      for (let i = 0; i < SIZE; i++) {
        if (frame[i] > shown[i]) kick[i] = 1
        shown[i] = frame[i]
      }
      if (labelRef.current) {
        labelRef.current.textContent = `${scene.name} · ${String(tick % 10000).padStart(4, "0")}`
      }
    }

    const update = (dt: number) => {
      time += dt
      for (let i = 0; i < SIZE; i++) {
        const target = LEVEL_VALUE[shown[i]]
        const v = value[i]
        value[i] =
          target > v
            ? Math.min(target, v + dt / RISE)
            : Math.max(target, v - dt / FALL)
        kick[i] = Math.max(0, kick[i] - dt / 0.25)
      }
    }

    /** Sizes the backing store to the canvas's device pixels and lays out a whole-pixel grid. */
    const layout = (width: number, height: number) => {
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      ;({ pitch, originX, originY } = gridLayout(width, height, COLS, ROWS))
      draw()
    }

    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = window.devicePixelRatio || 1
      layout(Math.round(rect.width * ratio), Math.round(rect.height * ratio))
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      // The exact device-pixel box where the browser reports one, as long as
      // it agrees with CSS size × ratio (emulated ratios can leave it at 1×).
      const box = entry.devicePixelContentBoxSize?.[0]
      const ratio = window.devicePixelRatio || 1
      const { width, height } = entry.contentRect
      if (
        box &&
        Math.abs(box.inlineSize - width * ratio) <= 1 &&
        Math.abs(box.blockSize - height * ratio) <= 1
      ) {
        layout(box.inlineSize, box.blockSize)
      } else {
        measure()
      }
    })
    try {
      resizeObserver.observe(canvas, { box: "device-pixel-content-box" })
    } catch {
      resizeObserver.observe(canvas)
    }
    // Zoom changes the device pixel ratio without always resizing the box.
    window.addEventListener("resize", measure)

    // The dots take the text colour, so they follow the theme.
    const readColor = () => {
      color = getComputedStyle(canvas).color
      draw()
    }
    readColor()
    measure()
    const themeObserver = new MutationObserver(readColor)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    })

    let raf = 0
    let visible = true
    let intersection: IntersectionObserver | null = null

    if (!reduce) {
      let last = performance.now()
      let pending = 0
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        pending += dt * 1000
        while (pending >= TICK) {
          pending -= TICK
          advance()
        }
        update(dt)
        draw()
        raf = visible ? requestAnimationFrame(loop) : 0
      }

      // Stop while the figure is scrolled out of view.
      intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        if (visible && !raf) {
          last = performance.now()
          raf = requestAnimationFrame(loop)
        }
      })
      intersection.observe(canvas)
      raf = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(raf)
      intersection?.disconnect()
      resizeObserver.disconnect()
      themeObserver.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  return (
    <div className={cn("spot-mark", className)}>
      <div className="relative w-full" style={{ aspectRatio: ASPECT }}>
        <canvas
          id={canvasId}
          ref={canvasRef}
          className="absolute inset-0 size-full text-foreground"
          role="img"
          aria-label="The mark on a dot-matrix display"
          // The pre-hydration script sizes the backing store.
          suppressHydrationWarning
        />
        <InlineScript html={getStillScript(canvasId)} />
      </div>

      <div className="mt-2 h-4 font-mono text-xs leading-none text-[color-mix(in_oklab,var(--muted-foreground)_60%,var(--background))] tabular-nums select-none sm:mt-3">
        <span ref={labelRef} aria-hidden>
          mark · 0000
        </span>
      </div>
    </div>
  )
}
