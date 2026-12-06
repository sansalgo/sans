import type React from "react"

import { Button } from "@/components/base/ui/button"
import { cn } from "@/lib/utils"

/**
 * Square, hard-edged button for the boxed home layout.
 * Wraps the shadcn `Button` (outline variant) with a soft muted border
 * and no radius, so it reads as another cell of the page frame.
 */
function EinkButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant">) {
  return (
    <Button
      variant="outline"
      className={cn(
        "rounded-none border-muted-foreground/50 bg-background text-foreground shadow-none hover:border-muted-foreground hover:bg-muted aria-expanded:bg-muted dark:border-muted-foreground/35 dark:bg-background dark:hover:border-muted-foreground/70 dark:hover:bg-muted",
        className
      )}
      {...props}
    />
  )
}

export { EinkButton }
