import { ThemeSwitch } from "@/registry/components/theme-switch/theme-switch"

export default function ThemeSwitchDemo() {
  return (
    <div className="flex items-center gap-6">
      <ThemeSwitch />
      <ThemeSwitch className="size-12 [&_svg]:size-6" />
      <ThemeSwitch className="size-16 [&_svg]:size-9" />
    </div>
  )
}
