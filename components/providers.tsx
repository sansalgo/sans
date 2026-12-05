"use client"

import { ProgressProvider } from "@bprogress/next/app"
import { Provider as JotaiProvider } from "jotai"
import { ThemeProvider } from "next-themes"

import { TooltipProvider as RadixTooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/base/ui/toast"
import { TooltipProvider as BaseTooltipProvider } from "@/components/base/ui/tooltip"
import { KeyboardShortcuts } from "@/components/keyboard-shortcuts"

export function Providers({
  children,
  hasBlog = false,
  hasComponents = false,
}: {
  children: React.ReactNode
  /** Whether blog posts exist; gates blog-only shortcuts. */
  hasBlog?: boolean
  /** Whether component docs exist; gates component-only shortcuts. */
  hasComponents?: boolean
}) {
  return (
    <JotaiProvider>
      <ThemeProvider
        enableSystem
        disableTransitionOnChange
        enableColorScheme
        storageKey="theme"
        defaultTheme="system"
        attribute="class"
      >
        <ProgressProvider
          color="var(--foreground)"
          height="2px"
          delay={500}
          options={{ showSpinner: false }}
        >
          <BaseTooltipProvider>
            <RadixTooltipProvider>{children}</RadixTooltipProvider>
          </BaseTooltipProvider>

          <KeyboardShortcuts hasBlog={hasBlog} hasComponents={hasComponents} />
        </ProgressProvider>

        <Toaster />
      </ThemeProvider>
    </JotaiProvider>
  )
}
