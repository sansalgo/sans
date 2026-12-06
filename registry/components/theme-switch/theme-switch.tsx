"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

type Theme = "light" | "dark"

/**
 * A square split in two. The filled half sits on the left in light mode and
 * slides to the right in dark mode.
 *
 * The position comes from the `dark:` variant, not from React state, so the
 * icon is correct on the first paint and never flashes before hydration.
 * `transition-transform!` beats the `transition: none !important` that
 * next-themes injects while switching (`disableTransitionOnChange`).
 */
function ThemeSwitchIcon({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      data-slot="theme-switch-icon"
      viewBox="0 0 16 16"
      fill="none"
      className={cn("size-4", className)}
      aria-hidden
      {...props}
    >
      <rect
        x="0.75"
        y="0.75"
        width="14.5"
        height="14.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect
        x="0.75"
        y="0.75"
        width="7.25"
        height="14.5"
        fill="currentColor"
        className="motion-safe:transition-transform! motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.77,0,0.175,1)] dark:translate-x-[7.25px]"
      />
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
