import type React from "react"

import { IconTile as BaseIconTile } from "@/components/ui/icon-tile"
import { cn } from "@/lib/utils"

/**
 * Boxed wrapper around `IconTile`: square corners and a solid foreground
 * border instead of the soft rounded chip, matching the boxed home layout.
 */
function IconTile({
  className,
  ...props
}: React.ComponentProps<typeof BaseIconTile>) {
  return (
    <BaseIconTile
      className={cn(
        "rounded-none border-muted-foreground/50 bg-background text-foreground ring-0 ring-offset-0 dark:border-muted-foreground/35",
        className
      )}
      {...props}
    />
  )
}

export { IconTile }
