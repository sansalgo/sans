import {
  CircleCheckBigIcon,
  EraserIcon,
  SquareSplitHorizontalIcon,
} from "lucide-react"

/**
 * Per-component icons, keyed by doc slug. Add an entry whenever a component is
 * registered; anything missing falls back to a generic icon.
 */
const COMPONENT_ICONS: Record<string, React.ReactNode> = {
  "scratch-reveal": <EraserIcon />,
  "theme-switch": <SquareSplitHorizontalIcon />,
}

export function ComponentIcon({ slug }: { slug: string }) {
  return COMPONENT_ICONS[slug] ?? <CircleCheckBigIcon />
}
