"use client"

import { createContext, useContext } from "react"

import { cn } from "@/lib/utils"

/**
 * ANSI-ish palette for the terminal. Each color has a light value (Apple
 * Terminal "Basic" profile on white) and a dark value (on near-black).
 */
export const ansi = {
  red: "text-[#c91b00] dark:text-[#ff6e67]",
  green: "text-[#00a600] dark:text-[#5ff967]",
  yellow: "text-[#a37b00] dark:text-[#fefb67]",
  blue: "text-[#0225c7] dark:text-[#6871ff]",
  magenta: "text-[#b200b2] dark:text-[#ff77ff]",
  cyan: "text-[#00a6b2] dark:text-[#60fdff]",
  dim: "text-[#6e6e6e] dark:text-[#8e8e8e]",
} as const

export type AnsiColor = keyof typeof ansi

/** Lets output anywhere in the scrollback run a command when clicked. */
export const RunCommandContext = createContext<(command: string) => void>(
  () => {}
)

export function C({
  color,
  bold,
  className,
  children,
}: {
  color?: AnsiColor
  bold?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <span className={cn(color && ansi[color], bold && "font-bold", className)}>
      {children}
    </span>
  )
}

/** A block of output; preserves whitespace like a real terminal. */
export function Block({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("break-words whitespace-pre-wrap", className)}>
      {children}
    </div>
  )
}

export function A({
  href,
  color,
  className,
  children,
}: {
  href: string
  color?: AnsiColor
  className?: string
  children: React.ReactNode
}) {
  const external = /^(https?:|mailto:)/.test(href)

  return (
    <a
      href={href}
      target={external && !href.startsWith("mailto:") ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "underline decoration-current/30 underline-offset-[3px] transition-colors hover:decoration-current focus-visible:bg-current/15 focus-visible:outline-none",
        color && ansi[color],
        className
      )}
    >
      {children}
    </a>
  )
}

/** A command name that runs itself when clicked — for people who'd rather not type. */
export function Cmd({
  command,
  children,
  className,
}: {
  command: string
  children?: React.ReactNode
  className?: string
}) {
  const run = useContext(RunCommandContext)

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        run(command)
      }}
      className={cn(
        "cursor-pointer rounded-[2px] text-left underline decoration-current/30 decoration-dotted underline-offset-[3px] hover:bg-current/10 hover:decoration-current focus-visible:bg-current/15 focus-visible:outline-none",
        ansi.cyan,
        className
      )}
    >
      {children ?? command}
    </button>
  )
}

/** Renders the zsh prompt: `user@host dir %`. */
export function Prompt({ cwd, user }: { cwd: string; user: string }) {
  return (
    <span className="select-none">
      <C color="green" bold>
        {user}@sans
      </C>{" "}
      <C color="blue" bold>
        {cwd === "~" ? "~" : cwd}
      </C>{" "}
      <span>%</span>{" "}
    </span>
  )
}
