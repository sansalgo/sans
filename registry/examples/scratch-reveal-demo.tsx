"use client"

import * as React from "react"
import { RotateCcwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ScratchReveal } from "@/registry/components/scratch-reveal/scratch-reveal"

export default function ScratchRevealDemo() {
  const [round, setRound] = React.useState(0)
  const [count, setCount] = React.useState(0)

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <p
        key={round}
        className="text-center text-lg leading-relaxed text-balance"
      >
        My secret skill is{" "}
        <ScratchReveal onReveal={() => setCount((c) => c + 1)}>
          baking sourdough
        </ScratchReveal>
        , and my first website was{" "}
        <ScratchReveal onReveal={() => setCount((c) => c + 1)}>
          a guestbook full of GIFs
        </ScratchReveal>
        .
      </p>

      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="font-mono tabular-nums">{count}/2 revealed</span>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setRound((r) => r + 1)
            setCount(0)
          }}
        >
          <RotateCcwIcon />
          Reset
        </Button>
      </div>
    </div>
  )
}
