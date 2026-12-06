"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"
import {
  Block,
  C,
  Cmd,
  Prompt,
  RunCommandContext,
} from "@/features/terminal/components/output"
import {
  complete,
  execute,
  formatLastLogin,
  splitChain,
  type ShellContext,
} from "@/features/terminal/lib/commands"
import type { TerminalData } from "@/features/terminal/types"

type Entry = {
  id: number
  /** The prompt line the command was typed at; absent for plain output. */
  prompt?: { cwd: string; input: string; interrupted?: boolean }
  output?: React.ReactNode
}

type Phase = "booting" | "ready" | "exited"
type WindowMode = "normal" | "minimized" | "fullscreen"

const HISTORY_KEY = "zsh_history"
const LAST_LOGIN_KEY = "zsh_last_login"
const BOOT_COMMANDS = ["fastfetch", "cat about.md"]

let nextId = 0

export function Terminal({ data }: { data: TerminalData }) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()

  const [entries, setEntries] = useState<Entry[]>([])
  const [input, setInput] = useState("")
  const [caret, setCaret] = useState(0)
  const [cwd, setCwd] = useState("~")
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)
  const [candidates, setCandidates] = useState<string[]>([])
  const [phase, setPhase] = useState<Phase>("booting")
  const [mode, setMode] = useState<WindowMode>("normal")
  const [focused, setFocused] = useState(false)
  const [size, setSize] = useState({ cols: 80, rows: 24 })

  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const skipBootRef = useRef(false)
  const cwdRef = useRef(cwd)
  const draftRef = useRef("")

  const username = data.user.username

  const push = useCallback((entry: Omit<Entry, "id">) => {
    setEntries((current) => [...current, { ...entry, id: nextId++ }])
  }, [])

  /* ------------------------------- Running ------------------------------- */

  const run = useCallback(
    (line: string, { record = true }: { record?: boolean } = {}) => {
      const trimmed = line.trim()
      setCandidates([])

      if (record && trimmed) {
        setHistory((current) => {
          const next = [...current.filter((item) => item !== trimmed), trimmed].slice(-200)
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
          } catch {}
          return next
        })
      }

      const startCwd = cwdRef.current
      const outputs: React.ReactNode[] = []
      let effect: "clear" | "exit" | null = null

      for (const part of splitChain(trimmed)) {
        const ctx: ShellContext = {
          data,
          cwd: cwdRef.current,
          setCwd: (next) => {
            cwdRef.current = next
            setCwd(next)
          },
          history: record && trimmed ? [...history, trimmed] : history,
          navigate: (href) => router.push(href),
          openUrl: (url) => window.open(url, "_blank", "noopener,noreferrer"),
          theme: resolvedTheme,
          setTheme,
        }
        const result = execute(part, ctx)
        if (result && typeof result === "object" && "effect" in result) {
          effect = result.effect
          break
        }
        if (result !== null && result !== undefined && result !== "") {
          outputs.push(result)
        }
      }

      if (effect === "clear") {
        setEntries([])
        return
      }

      push({
        prompt: { cwd: startCwd, input: line },
        output: outputs.length ? (
          <div className="space-y-[1lh]">
            {outputs.map((output, i) => (
              <div key={i}>{output}</div>
            ))}
          </div>
        ) : undefined,
      })

      if (effect === "exit") {
        push({
          output: (
            <Block>
              {"\nSaving session...\n...copying shared history...\n...saving history...truncating history files...\n...completed.\n\n"}
              <C bold>[Process completed]</C>
            </Block>
          ),
        })
        setPhase("exited")
      }
    },
    [data, history, push, resolvedTheme, router, setTheme]
  )

  /** Runs a clicked command as if it were typed. */
  const runFromClick = useCallback(
    (command: string) => {
      if (phase === "booting") {
        skipBootRef.current = true
        return
      }
      if (phase !== "ready") return
      setInput("")
      setCaret(0)
      setHistoryIndex(null)
      run(command)
      focusInput()
    },
    [phase, run]
  )

  /* -------------------------------- Boot --------------------------------- */

  const boot = useCallback(
    async (signal: { cancelled: boolean }) => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      skipBootRef.current = reduceMotion

      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          if (skipBootRef.current) return resolve()
          const start = performance.now()
          const tick = () => {
            if (skipBootRef.current || performance.now() - start >= ms) resolve()
            else requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })

      let lastLogin = new Date()
      try {
        const stored = localStorage.getItem(LAST_LOGIN_KEY)
        if (stored) lastLogin = new Date(stored)
        localStorage.setItem(LAST_LOGIN_KEY, new Date().toISOString())
        setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]"))
      } catch {}

      setPhase("booting")
      setEntries([])
      setInput("")
      setCaret(0)
      cwdRef.current = "~"
      setCwd("~")

      push({ output: `Last login: ${formatLastLogin(lastLogin)} on ttys000` })
      await wait(500)

      for (const command of BOOT_COMMANDS) {
        for (let i = 1; i <= command.length; i++) {
          if (signal.cancelled) return
          setInput(command.slice(0, i))
          setCaret(i)
          await wait(45 + Math.random() * 45)
        }
        await wait(260)
        if (signal.cancelled) return
        setInput("")
        setCaret(0)
        run(command, { record: false })
        await wait(700)
      }

      if (signal.cancelled) return
      push({
        output: (
          <Block>
            <C color="dim">Type </C>
            <Cmd command="help" />
            <C color="dim"> to see what&apos;s here, or try </C>
            <Cmd command="projects" />
            <C color="dim">, </C>
            <Cmd command="experience" />
            <C color="dim">, </C>
            <Cmd command="stack" />
            <C color="dim"> or </C>
            <Cmd command="contact" />
            <C color="dim">.</C>
          </Block>
        ),
      })
      setPhase("ready")
    },
    // `run` changes with history/theme; boot only needs its first version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [push]
  )

  const bootSignalRef = useRef<{ cancelled: boolean } | null>(null)

  const startSession = useCallback(() => {
    if (bootSignalRef.current) bootSignalRef.current.cancelled = true
    const signal = { cancelled: false }
    bootSignalRef.current = signal
    void boot(signal)
  }, [boot])

  useEffect(() => {
    const frame = requestAnimationFrame(startSession)
    return () => {
      cancelAnimationFrame(frame)
      if (bootSignalRef.current) bootSignalRef.current.cancelled = true
    }
  }, [startSession])

  /* ------------------------------ Behaviour ------------------------------ */

  function focusInput() {
    inputRef.current?.focus({ preventScroll: true })
  }

  // Focus once ready, but don't pop the on-screen keyboard on touch devices.
  useEffect(() => {
    if (phase === "ready" && window.matchMedia("(pointer: fine)").matches) {
      focusInput()
    }
  }, [phase])

  // Keep the newest output in view, like a real terminal.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [entries, input, candidates, phase])

  // Window size in character cells, for the title bar.
  useEffect(() => {
    const el = scrollRef.current
    const probe = measureRef.current
    if (!el || !probe) return
    const observer = new ResizeObserver(() => {
      const rect = probe.getBoundingClientRect()
      const charWidth = rect.width / 10
      const lineHeight = rect.height
      if (!charWidth || !lineHeight) return
      setSize({
        cols: Math.max(20, Math.floor(el.clientWidth / charWidth)),
        rows: Math.max(5, Math.floor(el.clientHeight / lineHeight)),
      })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [mode])

  // Fullscreen: lock page scroll and let Escape leave.
  useEffect(() => {
    if (mode !== "fullscreen") return
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMode("normal")
    }
    window.addEventListener("keydown", onKey)
    return () => {
      root.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [mode])

  // Any key skips the boot animation.
  useEffect(() => {
    if (phase !== "booting") return
    const skip = () => {
      skipBootRef.current = true
    }
    window.addEventListener("keydown", skip)
    return () => window.removeEventListener("keydown", skip)
  }, [phase])

  function syncCaret() {
    const el = inputRef.current
    if (el) setCaret(el.selectionStart ?? el.value.length)
  }

  function setInputValue(value: string) {
    setInput(value)
    setCaret(value.length)
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (el) el.setSelectionRange(value.length, value.length)
    })
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (phase === "exited") {
      event.preventDefault()
      startSession()
      return
    }
    if (phase !== "ready") return

    const ctrl = event.ctrlKey && !event.metaKey && !event.altKey

    if (event.key === "Enter") {
      event.preventDefault()
      const value = input
      setInputValue("")
      setHistoryIndex(null)
      run(value)
      return
    }

    if (event.key === "Tab") {
      event.preventDefault()
      const ctx: ShellContext = {
        data,
        cwd: cwdRef.current,
        setCwd: () => {},
        history,
        navigate: () => {},
        openUrl: () => {},
        theme: resolvedTheme,
        setTheme: () => {},
      }
      const result = complete(input.slice(0, caret), ctx)
      setInputValue(result.value + input.slice(caret))
      setCandidates(result.candidates)
      return
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (history.length === 0) return
      event.preventDefault()
      const up = event.key === "ArrowUp"
      if (historyIndex === null) {
        if (!up) return
        draftRef.current = input
        setHistoryIndex(history.length - 1)
        setInputValue(history[history.length - 1])
        return
      }
      const next = historyIndex + (up ? -1 : 1)
      if (next < 0) return
      if (next >= history.length) {
        setHistoryIndex(null)
        setInputValue(draftRef.current)
        return
      }
      setHistoryIndex(next)
      setInputValue(history[next])
      return
    }

    if (ctrl && event.key.toLowerCase() === "c") {
      // Let a real text selection copy as usual.
      if (window.getSelection()?.toString()) return
      event.preventDefault()
      push({ prompt: { cwd: cwdRef.current, input, interrupted: true } })
      setInputValue("")
      setHistoryIndex(null)
      setCandidates([])
      return
    }

    if (ctrl && event.key.toLowerCase() === "l") {
      event.preventDefault()
      setEntries([])
      setCandidates([])
      return
    }

    if (ctrl && event.key.toLowerCase() === "u") {
      event.preventDefault()
      setInputValue(input.slice(caret))
      setCaret(0)
      return
    }

    if (candidates.length) setCandidates([])
  }

  function handleSurfaceClick() {
    if (window.getSelection()?.toString()) return
    if (phase === "booting") {
      skipBootRef.current = true
      return
    }
    focusInput()
  }

  /* ------------------------------- Render -------------------------------- */

  const title = `${username} — ${cwd === "~" ? "" : `${cwd} — `}-zsh — ${size.cols}×${size.rows}`
  const acceptsInput = phase !== "exited"
  const before = input.slice(0, caret)
  const atCaret = input.slice(caret, caret + 1)
  const after = input.slice(caret + 1)

  const contextValue = useMemo(() => runFromClick, [runFromClick])

  return (
    <RunCommandContext.Provider value={contextValue}>
      {mode === "fullscreen" && (
        <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm" aria-hidden />
      )}
      <section
        aria-label="Terminal"
        className={cn(
          "flex flex-col overflow-hidden bg-white text-[#1d1d1f] dark:bg-[#1e1e1e] dark:text-[#e6e6e6]",
          "[font-family:ui-monospace,'SF_Mono',SFMono-Regular,Menlo,var(--font-geist-mono),monospace] text-[12px] leading-[1.45] sm:text-[13px]",
          "ring-1 ring-black/15 dark:ring-white/12",
          mode === "fullscreen"
            ? "fixed inset-3 z-[61] rounded-[12px] shadow-2xl sm:inset-6"
            : "relative rounded-[10px] shadow-[0_22px_70px_4px_rgba(0,0,0,0.22)] dark:shadow-[0_22px_70px_4px_rgba(0,0,0,0.7)]",
          mode === "normal" && "h-[min(760px,calc(100svh-var(--header-height)-5rem))] min-h-[420px]"
        )}
      >
        {/* Title bar */}
        <div
          className={cn(
            "relative flex h-[28px] shrink-0 items-center justify-center select-none",
            "bg-[#ececec] dark:bg-[#2b2b2b]",
            mode !== "minimized" && "border-b border-black/10 dark:border-black/60"
          )}
          onDoubleClick={() => setMode((m) => (m === "minimized" ? "normal" : "minimized"))}
        >
          <div className="group/lights absolute left-[9px] flex items-center gap-[8px]">
            <TrafficLight
              color="close"
              label="Close session"
              onClick={() => {
                if (phase === "exited") return
                if (phase === "booting") skipBootRef.current = true
                setMode("normal")
                setTimeout(() => run("exit"), phase === "booting" ? 50 : 0)
              }}
            />
            <TrafficLight
              color="minimize"
              label={mode === "minimized" ? "Restore window" : "Minimize window"}
              onClick={() => setMode((m) => (m === "minimized" ? "normal" : "minimized"))}
            />
            <TrafficLight
              color="zoom"
              label={mode === "fullscreen" ? "Exit full screen" : "Enter full screen"}
              onClick={() => setMode((m) => (m === "fullscreen" ? "normal" : "fullscreen"))}
            />
          </div>
          <div className="flex min-w-0 items-center gap-1.5 px-20 font-sans text-[13px] font-semibold text-black/70 dark:text-white/65">
            <FolderIcon />
            <span className="truncate">{title}</span>
          </div>
        </div>

        {/* Scrollback */}
        <div
          ref={scrollRef}
          onClick={handleSurfaceClick}
          className={cn(
            "relative min-h-0 flex-1 cursor-text overflow-y-auto overscroll-contain px-[7px] py-[5px]",
            "selection:bg-[#b4d7ff] dark:selection:bg-[#3f638b]",
            "[scrollbar-width:thin]",
            mode === "minimized" && "hidden"
          )}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          <span
            ref={measureRef}
            className="pointer-events-none invisible absolute whitespace-pre"
            aria-hidden
          >
            MMMMMMMMMM
          </span>

          {entries.map((entry) => (
            <div key={entry.id}>
              {entry.prompt && (
                <Block>
                  <Prompt cwd={entry.prompt.cwd} user={username} />
                  {entry.prompt.input}
                  {entry.prompt.interrupted && <span>^C</span>}
                </Block>
              )}
              {entry.output !== undefined && entry.output !== null && (
                <div className="mb-[0.25lh]">
                  {typeof entry.output === "string" ? (
                    <Block>{entry.output}</Block>
                  ) : (
                    entry.output
                  )}
                </div>
              )}
            </div>
          ))}

          {acceptsInput && (
            <div className="relative">
              <Block>
                <Prompt cwd={cwd} user={username} />
                <span>{before}</span>
                <span
                  className={cn(
                    "inline-block min-w-[1ch]",
                    focused || phase === "booting"
                      ? "bg-[#1d1d1f] text-white dark:bg-[#e6e6e6] dark:text-[#1e1e1e]"
                      : "outline outline-1 -outline-offset-1 outline-current",
                    focused && phase === "ready" && "animate-[terminal-blink_1.06s_steps(1)_infinite]"
                  )}
                  aria-hidden
                >
                  {atCaret || " "}
                </span>
                <span>{after}</span>
              </Block>

              <input
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value)
                  setCaret(event.target.selectionStart ?? event.target.value.length)
                  setHistoryIndex(null)
                }}
                onKeyDown={handleKeyDown}
                onKeyUp={syncCaret}
                onSelect={syncCaret}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                readOnly={phase !== "ready"}
                aria-label="Terminal command input"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                // 16px stops iOS zooming on focus; the field itself is invisible.
                className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent opacity-0 outline-none"
              />
            </div>
          )}

          {candidates.length > 0 && (
            <div className="flex flex-wrap gap-x-[3ch]">
              {candidates.map((candidate) => (
                <span
                  key={candidate}
                  className={candidate.endsWith("/") ? "font-bold text-[#0225c7] dark:text-[#6871ff]" : undefined}
                >
                  {candidate}
                </span>
              ))}
            </div>
          )}

          {phase === "exited" && (
            <div className="mt-[1lh]">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  startSession()
                }}
                className="cursor-pointer rounded-[4px] bg-black/5 px-2 py-0.5 font-sans text-[12px] font-medium hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
              >
                New session
              </button>
            </div>
          )}
        </div>
      </section>
    </RunCommandContext.Provider>
  )
}

const LIGHT_COLORS = {
  close: "bg-[#ff5f57] border-[#e2463f]",
  minimize: "bg-[#febc2e] border-[#e1a116]",
  zoom: "bg-[#28c840] border-[#14ae2c]",
} as const

function TrafficLight({
  color,
  label,
  onClick,
}: {
  color: keyof typeof LIGHT_COLORS
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
      onDoubleClick={(event) => event.stopPropagation()}
      className={cn(
        "relative flex size-[12px] cursor-default items-center justify-center rounded-full border-[0.5px] focus-visible:ring-2 focus-visible:ring-[#0a84ff] focus-visible:outline-none",
        LIGHT_COLORS[color]
      )}
    >
      <svg
        viewBox="0 0 12 12"
        className="size-[8px] stroke-black/55 opacity-0 transition-opacity group-hover/lights:opacity-100"
        fill="none"
        strokeWidth={1.4}
        strokeLinecap="round"
        aria-hidden
      >
        {color === "close" && <path d="M3 3l6 6M9 3l-6 6" />}
        {color === "minimize" && <path d="M2.5 6h7" />}
        {color === "zoom" && (
          <path d="M3.5 8.5V4.6L7.4 8.5H3.5zM8.5 3.5v3.9L4.6 3.5h3.9z" className="fill-black/55 stroke-none" />
        )}
      </svg>
    </button>
  )
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-[14px] shrink-0" aria-hidden>
      <path
        d="M1.5 4A1.5 1.5 0 0 1 3 2.5h3.1l1.5 1.5H13A1.5 1.5 0 0 1 14.5 5.5V12A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V4z"
        className="fill-[#6aaef0] dark:fill-[#4a90d9]"
      />
      <path
        d="M1.5 6h13v6A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V6z"
        className="fill-[#8cc4fa] dark:fill-[#62a6ea]"
      />
    </svg>
  )
}
