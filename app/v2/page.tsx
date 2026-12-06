import type { Metadata } from "next"

import { Terminal } from "@/features/terminal/components/terminal"
import { getTerminalData } from "@/features/terminal/data"

export const metadata: Metadata = {
  title: "Terminal",
  description: "The portfolio, as a zsh session.",
  alternates: {
    canonical: "/v2",
  },
}

export default function TerminalPage() {
  return (
    <div className="mx-auto w-full max-w-5xl py-6 sm:px-4 sm:py-10">
      <Terminal data={getTerminalData()} />
    </div>
  )
}
