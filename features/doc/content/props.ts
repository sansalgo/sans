// Prop types for component docs, read by <AutoTypeTable path="features/doc/content/props.ts" />.
// Export a `<Name>Props` type here for each registered component.
import type { ComponentProps } from "react"

import type { ScratchReveal } from "@/registry/components/scratch-reveal"

export type ScratchRevealProps = Omit<
  ComponentProps<typeof ScratchReveal>,
  keyof Omit<ComponentProps<"span">, "children">
>
