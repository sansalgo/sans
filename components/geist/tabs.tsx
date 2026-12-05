"use client"

import type React from "react"

import {
  Tabs,
  TabsContent,
  TabsIndicator as BaseTabsIndicator,
  TabsList as BaseTabsList,
  TabsTrigger,
} from "@/components/base/ui/tabs"
import { cn } from "@/lib/utils"

/**
 * Geist-styled wrappers around the shadcn Base UI tabs.
 * Only the colors change: zinc fills become neutral Geist tokens and
 * borders use the gray-alpha `border` token.
 */
function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabsList>) {
  return (
    <BaseTabsList
      className={cn("bg-surface dark:bg-surface inset-ring-border", className)}
      {...props}
    />
  )
}

function TabsIndicator({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabsIndicator>) {
  return (
    <BaseTabsIndicator
      className={cn(
        "bg-background dark:bg-muted inset-ring-border dark:inset-ring-border",
        className
      )}
      {...props}
    />
  )
}

export { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger }
