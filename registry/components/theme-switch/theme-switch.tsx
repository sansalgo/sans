"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

type Theme = "light" | "dark"

const MOTION =
  "motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.77,0,0.175,1)]"

/** Rotates a shape around its own center. */
const SPIN = "origin-center [transform-box:fill-box]"

/**
 * An eight-pointed star (a square and a diamond of the same size) with a
 * diamond ring cut out of it and a small diamond in the middle.
 *
 * On a theme change the star (its square and diamond together) turns a
 * quarter-turn clockwise (back again when switching back), while the ring and
 * the center diamond stay still. The star is symmetric under a quarter-turn,
 * so the icon lands back in its starting pose, while the colors fade over to
 * the new theme mid-spin. The ring is cut out with a mask, so whatever sits
 * behind the icon shows through it.
 *
 * The rotation comes from the `dark:` variant, not from React state, so the
 * icon is correct on the first paint and never flashes before hydration.
 * The `!` transitions beat the `transition: none !important` that next-themes
 * injects while switching (`disableTransitionOnChange`).
 */
function ThemeSwitchIcon({ className, ...props }: React.ComponentProps<"svg">) {
  const maskId = React.useId()

  return (
    <svg
      data-slot="theme-switch-icon"
      viewBox="0 0 16 16"
      fill="currentColor"
      className={cn("size-4.5 motion-safe:transition-colors!", MOTION, className)}
      aria-hidden
      {...props}
    >
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="16"
        height="16"
      >
        <rect width="16" height="16" fill="white" />
        <path d="M8 2.7 13.3 8 8 13.3 2.7 8Z" fill="black" />
      </mask>
      <g mask={`url(#${maskId})`}>
        <rect
          x="2.343"
          y="2.343"
          width="11.314"
          height="11.314"
          className={cn(
            SPIN,
            "motion-safe:transition-[rotate]! dark:rotate-90",
            MOTION
          )}
        />
        <rect
          x="2.343"
          y="2.343"
          width="11.314"
          height="11.314"
          className={cn(
            SPIN,
            "rotate-45 motion-safe:transition-[rotate]! dark:rotate-135",
            MOTION
          )}
        />
      </g>
      <path d="M8 5.4 10.6 8 8 10.6 5.4 8Z" />
    </svg>
  )
}

type ThemeSwitchProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** Called with the theme the user switched to. */
  onThemeChange?: (theme: Theme) => void
}

function ThemeSwitch({
  className,
  onClick,
  onThemeChange,
  ...props
}: ThemeSwitchProps) {
  const { resolvedTheme, systemTheme, setTheme } = useTheme()

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event)
    if (event.defaultPrevented) return

    const next: Theme = resolvedTheme === "dark" ? "light" : "dark"

    // Go back to "system" when the choice matches the OS, so the page keeps
    // following the OS setting instead of pinning a theme.
    setTheme(next === systemTheme ? "system" : next)
    onThemeChange?.(next)
  }

  return (
    <button
      type="button"
      data-slot="theme-switch"
      aria-label="Toggle theme"
      className={cn(
        "relative inline-flex size-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center text-foreground outline-none select-none",
        "transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
      onClick={toggle}
      {...props}
    >
      <ThemeSwitchIcon />
    </button>
  )
}

export { ThemeSwitch, ThemeSwitchIcon }
export type { ThemeSwitchProps }
