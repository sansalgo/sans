import type React from "react"

import { Tag as BaseTag } from "@/components/ui/tag"
import { cn } from "@/lib/utils"

/**
 * Geist-styled wrapper around the shadcn `Tag`.
 * Overrides the zinc fill with the neutral `surface` token so it sits on
 * the pure-black (#000) dark background like Vercel's badges.
 */
function Tag({ className, ...props }: React.ComponentProps<typeof BaseTag>) {
  return (
    <BaseTag
      className={cn("rounded-none bg-surface dark:bg-surface", className)}
      {...props}
    />
  )
}

export { Tag }
