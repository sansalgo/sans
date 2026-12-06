"use client"

import { A, Block, C, Cmd } from "@/features/terminal/components/output"
import type { TerminalData } from "@/features/terminal/types"

/* -------------------------------------------------------------------------- */
/*                                   Context                                  */
/* -------------------------------------------------------------------------- */

export type ShellContext = {
  data: TerminalData
  cwd: string
  setCwd: (cwd: string) => void
  history: string[]
  navigate: (href: string) => void
  openUrl: (url: string) => void
  theme: string | undefined
  setTheme: (theme: string) => void
}

/** Side effects the shell itself must perform (they can't be plain output). */
export type ShellEffect = "clear" | "exit"

export type CommandResult = React.ReactNode | { effect: ShellEffect }

type Command = {
  name: string
  summary: string
  usage?: string
  group: "portfolio" | "shell"
  aliases?: string[]
  hidden?: boolean
  run: (args: string[], ctx: ShellContext) => CommandResult
  /** Candidates for the argument at `index`. */
  complete?: (ctx: ShellContext, index: number) => string[]
}

/* -------------------------------------------------------------------------- */
/*                                 Formatting                                 */
/* -------------------------------------------------------------------------- */

const HOME = "/Users"

function period(start: string, end?: string) {
  return `${start} — ${end ?? "present"}`
}

function prettyUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/** Renders the subset of Markdown the data uses: `- ` bullets and paragraphs. */
function MarkdownText({ text, indent = "" }: { text: string; indent?: string }) {
  const lines = text.trim().split("\n")

  return (
    <Block>
      {lines.map((line, i) => {
        const bullet = line.match(/^(\s*)- (.*)$/)
        return (
          <div key={i} className={bullet ? "flex" : undefined}>
            {bullet ? (
              <>
                <span className="shrink-0 whitespace-pre">
                  {indent}
                  {bullet[1]}
                  <C color="magenta">- </C>
                </span>
                <span>{bullet[2]}</span>
              </>
            ) : (
              <>
                {indent}
                {line}
              </>
            )}
          </div>
        )
      })}
    </Block>
  )
}

/** Two-column key/value layout that wraps gracefully on narrow screens. */
function Table({
  rows,
  keyColor = "yellow",
}: {
  rows: [React.ReactNode, React.ReactNode][]
  keyColor?: "yellow" | "cyan" | "dim" | "blue" | "magenta" | "green"
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-[2ch]">
      {rows.map(([key, value], i) => (
        <div key={i} className="contents">
          <C color={keyColor} className="whitespace-nowrap">
            {key}
          </C>
          <span className="break-words">{value}</span>
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  Sections                                  */
/* -------------------------------------------------------------------------- */

function About({ data }: { data: TerminalData }) {
  return (
    <div>
      <C color="magenta" bold>
        # {data.user.displayName}
      </C>
      <Block className="mb-[1lh]">
        <C color="dim">{data.user.bio}</C>
      </Block>
      <MarkdownText text={data.user.about} />
    </div>
  )
}

function Contact({ data }: { data: TerminalData }) {
  const email = decodeBase64(data.user.emailB64)
  const localTime = new Intl.DateTimeFormat("en-US", {
    timeZone: data.user.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).format(new Date())

  return (
    <Table
      rows={[
        ["email", <A key="e" href={`mailto:${email}`}>{email}</A>],
        ["web", <A key="w" href={data.user.website}>{prettyUrl(data.user.website)}</A>],
        ["location", data.user.address],
        [
          "local time",
          <span key="t">
            {localTime} <C color="dim">({data.user.timeZone})</C>
          </span>,
        ],
        ...data.user.jobs.map(
          (job): [string, React.ReactNode] => [
            "working at",
            <span key={job.company}>
              {job.title} @{" "}
              <A href={job.website}>{job.company}</A>
            </span>,
          ]
        ),
      ]}
    />
  )
}

function Links({ data }: { data: TerminalData }) {
  return (
    <Table
      keyColor="cyan"
      rows={data.socials.map((social) => [
        social.name,
        <span key={social.name}>
          <C color="dim">= </C>
          <A href={social.href}>{social.handle}</A>
        </span>,
      ])}
    />
  )
}

function Projects({ data }: { data: TerminalData }) {
  return (
    <div className="space-y-[1lh]">
      {data.projects.map((project) => (
        <div key={project.id}>
          <div className="flex flex-wrap gap-x-[2ch]">
            <Cmd command={`cat projects/${project.id}.md`} className="font-bold">
              {project.title}
            </Cmd>
            <C color="dim">{period(project.start, project.end)}</C>
          </div>
          <Block className="ps-[2ch]">{project.description}</Block>
          <Block className="ps-[2ch]">
            <C color="dim">{project.skills.join(" · ")}</C>
          </Block>
          <Block className="ps-[2ch]">
            <C color="dim">↳ </C>
            <A href={project.link} color="blue">
              {prettyUrl(project.link)}
            </A>
          </Block>
        </div>
      ))}
    </div>
  )
}

function ProjectFile({ project }: { project: TerminalData["projects"][number] }) {
  return (
    <div>
      <C color="magenta" bold>
        # {project.title}
      </C>
      <Table
        rows={[
          ["period", period(project.start, project.end)],
          ["stack", project.skills.join(", ")],
          ["link", <A key="l" href={project.link}>{prettyUrl(project.link)}</A>],
        ]}
      />
      {project.description && (
        <Block className="mt-[1lh]">{project.description}</Block>
      )}
    </div>
  )
}

function Experience({
  experiences,
}: {
  experiences: TerminalData["experiences"]
}) {
  return (
    <div className="space-y-[1lh]">
      {experiences.flatMap((experience, ei) =>
        experience.positions.map((position, pi) => (
          <div key={`${experience.id}-${position.id}`}>
            <Block>
              <C color="yellow">
                commit {hash(`${experience.id}${position.id}`)}
              </C>
              {ei === 0 && pi === 0 && experience.isCurrentEmployer && (
                <C color="yellow">
                  {" ("}
                  <C color="cyan" bold>
                    HEAD -&gt;{" "}
                  </C>
                  <C color="green" bold>
                    main
                  </C>
                  {")"}
                </C>
              )}
            </Block>
            <Block>
              Author: {position.title}{" <"}
              {experience.companyWebsite ? (
                <A href={experience.companyWebsite}>{experience.companyName}</A>
              ) : (
                experience.companyName
              )}
              &gt;
            </Block>
            <Block>
              Date:{"   "}
              {period(position.start, position.end)}
              {position.employmentType && (
                <C color="dim"> · {position.employmentType}</C>
              )}
            </Block>
            {position.description && (
              <div className="mt-[1lh]">
                <MarkdownText text={position.description} indent="    " />
              </div>
            )}
            {position.skills && position.skills.length > 0 && (
              <Block className="mt-[1lh]">
                {"    "}
                <C color="dim">Skills: {position.skills.join(", ")}</C>
              </Block>
            )}
          </div>
        ))
      )}
    </div>
  )
}

function Education({ items }: { items: TerminalData["education"] }) {
  return (
    <div className="space-y-[1lh]">
      {items.map((item) => (
        <div key={item.id}>
          <C color="magenta" bold>
            # {item.school}
          </C>
          <Table
            rows={[
              ["degree", [item.degree, item.fieldOfStudy].filter(Boolean).join(", ")],
              ["period", period(item.start, item.end)],
              ...(item.skills?.length
                ? [["skills", item.skills.join(", ")] as [string, string]]
                : []),
            ]}
          />
          {item.description && (
            <div className="mt-[1lh]">
              <MarkdownText text={item.description} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function Stack({ data }: { data: TerminalData }) {
  const groups = new Map<string, TerminalData["stack"]>()
  for (const item of data.stack) {
    for (const category of item.categories) {
      groups.set(category, [...(groups.get(category) ?? []), item])
    }
  }

  return (
    <div className="space-y-[1lh]">
      {[...groups].map(([category, items]) => (
        <div key={category}>
          <Block>
            <C color="blue" bold>
              ==&gt;
            </C>{" "}
            <C bold>{category}</C>
          </Block>
          <div className="flex flex-wrap gap-x-[3ch]">
            {items.map((item) => (
              <A key={item.key} href={item.href} className="no-underline">
                {item.title}
              </A>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Certs({ data }: { data: TerminalData }) {
  return (
    <div className="space-y-1">
      {data.certifications.map((cert) => (
        <div key={cert.credentialURL} className="flex flex-wrap gap-x-[2ch]">
          <C color="dim">{cert.issueDate}</C>
          <C color="yellow">{cert.issuer}</C>
          <A href={cert.credentialURL}>{cert.title}</A>
        </div>
      ))}
    </div>
  )
}

function DocList({
  docs,
  basePath,
  dir,
}: {
  docs: TerminalData["blog"]
  basePath: string
  dir: string
}) {
  if (docs.length === 0) {
    return <C color="dim">{dir}: nothing here yet</C>
  }

  return (
    <div className="space-y-1">
      {docs.map((doc) => (
        <div key={doc.slug}>
          <div className="flex flex-wrap gap-x-[2ch]">
            <C color="dim">{doc.createdAt}</C>
            <A href={`${basePath}/${doc.slug}`} color="blue">
              {doc.title}
            </A>
          </div>
          {doc.description && (
            <Block className="ps-[2ch]">
              <C color="dim">{doc.description}</C>
            </Block>
          )}
        </div>
      ))}
    </div>
  )
}

function Bookmarks({ data }: { data: TerminalData }) {
  return (
    <div className="space-y-1">
      {data.bookmarks.map((bookmark) => (
        <div key={bookmark.url} className="flex flex-wrap gap-x-[2ch]">
          <C color="yellow">[{bookmark.category}]</C>
          <A href={bookmark.url}>{bookmark.title}</A>
          {bookmark.author && <C color="dim">— {bookmark.author}</C>}
        </div>
      ))}
    </div>
  )
}

const ASCII_ART = String.raw`
 ___  __ _ _ __  ___
/ __|/ _' | '_ \/ __|
\__ \ (_| | | | \__ \
|___/\__,_|_| |_|___/
`.slice(1)

function Fastfetch({ data }: { data: TerminalData }) {
  const job = data.user.jobs[0]
  const firstStart = data.experiences
    .flatMap((experience) => experience.positions.map((p) => p.start))
    .map(parsePeriod)
    .sort((a, b) => a - b)[0]

  const languages = data.stack
    .filter((item) => item.categories.includes("Language"))
    .map((item) => item.title)
  const frontend = data.stack
    .filter((item) => item.categories.includes("Frontend"))
    .slice(0, 4)
    .map((item) => item.title)
  const backend = data.stack
    .filter((item) => item.categories.includes("Backend & Database"))
    .slice(0, 4)
    .map((item) => item.title)

  const title = `${data.user.username}@sans`
  const swatches: (keyof typeof SWATCH)[] = [
    "black",
    "red",
    "green",
    "yellow",
    "blue",
    "magenta",
    "cyan",
    "white",
  ]

  return (
    <div className="flex flex-wrap items-start gap-x-[3ch] gap-y-[1lh]">
      <pre className="[font-family:inherit] leading-[inherit] font-bold text-[#00a600] dark:text-[#5ff967]">
        {ASCII_ART}
      </pre>
      <div className="min-w-0 flex-1 basis-[36ch]">
        <Block>
          <C color="green" bold>
            {data.user.username}
          </C>
          @
          <C color="green" bold>
            sans
          </C>
        </Block>
        <Block>{"-".repeat(title.length)}</Block>
        <Table
          keyColor="green"
          rows={[
            ["Name", `${data.user.displayName} (${data.user.pronouns})`],
            ["Role", data.user.jobTitle],
            ...(job
              ? [
                  [
                    "Company",
                    <span key="c">
                      {job.title} @ <A href={job.website}>{job.company}</A>
                    </span>,
                  ] as [string, React.ReactNode],
                ]
              : []),
            ["Location", data.user.address],
            ...(firstStart
              ? [["Uptime", formatUptime(firstStart)] as [string, string]]
              : []),
            ["Shell", "zsh 5.9 (arm64-apple-darwin)"],
            ["Languages", languages.join(", ")],
            ["Frontend", frontend.join(", ")],
            ["Backend", backend.join(", ")],
            ["Projects", `${data.projects.length} shipped side projects`],
          ]}
        />
        <div className="mt-[1lh] flex">
          {swatches.map((swatch) => (
            <span
              key={swatch}
              className={`inline-block h-[1lh] w-[3ch] ${SWATCH[swatch]}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const SWATCH = {
  black: "bg-black dark:bg-[#666]",
  red: "bg-[#c91b00] dark:bg-[#ff6e67]",
  green: "bg-[#00a600] dark:bg-[#5ff967]",
  yellow: "bg-[#c7c400] dark:bg-[#fefb67]",
  blue: "bg-[#0225c7] dark:bg-[#6871ff]",
  magenta: "bg-[#c930c7] dark:bg-[#ff77ff]",
  cyan: "bg-[#00c5c7] dark:bg-[#60fdff]",
  white: "bg-[#c7c7c7] dark:bg-white",
} as const

/* -------------------------------------------------------------------------- */
/*                             Virtual file system                            */
/* -------------------------------------------------------------------------- */

type FsNode = {
  name: string
  kind: "file" | "dir"
  hidden?: boolean
  /** Where `open` sends you. */
  href?: string
  render?: (ctx: ShellContext) => React.ReactNode
  children?: FsNode[]
}

function buildFs(data: TerminalData): FsNode {
  const dirs: FsNode[] = [
    {
      name: "projects",
      kind: "dir",
      children: data.projects.map((project) => ({
        name: `${project.id}.md`,
        kind: "file",
        href: project.link,
        render: () => <ProjectFile project={project} />,
      })),
    },
    {
      name: "experience",
      kind: "dir",
      children: data.experiences.map((experience) => ({
        name: `${experience.id}.log`,
        kind: "file",
        href: experience.companyWebsite,
        render: () => <Experience experiences={[experience]} />,
      })),
    },
    {
      name: "education",
      kind: "dir",
      children: data.education.map((item) => ({
        name: `${item.id}.md`,
        kind: "file",
        render: () => <Education items={[item]} />,
      })),
    },
    {
      name: "certs",
      kind: "dir",
      children: data.certifications.map((cert) => ({
        name: `${slugify(cert.title)}.pdf`,
        kind: "file",
        href: cert.credentialURL,
        render: () => (
          <Table
            rows={[
              ["title", cert.title],
              ["issuer", cert.issuer],
              ["issued", cert.issueDate],
              ["verify", <A key="v" href={cert.credentialURL}>credential ↗</A>],
            ]}
          />
        ),
      })),
    },
    {
      name: "bookmarks",
      kind: "dir",
      children: data.bookmarks.map((bookmark) => ({
        name: `${slugify(bookmark.title)}.url`,
        kind: "file",
        href: bookmark.url,
        render: () => <A href={bookmark.url}>{bookmark.url}</A>,
      })),
    },
  ]

  if (data.blog.length > 0) {
    dirs.push({
      name: "blog",
      kind: "dir",
      children: data.blog.map((doc) => ({
        name: `${doc.slug}.mdx`,
        kind: "file",
        href: `/blog/${doc.slug}`,
        render: () => <DocList docs={[doc]} basePath="/blog" dir="blog" />,
      })),
    })
  }

  if (data.components.length > 0) {
    dirs.push({
      name: "components",
      kind: "dir",
      children: data.components.map((doc) => ({
        name: `${doc.slug}.mdx`,
        kind: "file",
        href: `/components/${doc.slug}`,
        render: () => (
          <DocList docs={[doc]} basePath="/components" dir="components" />
        ),
      })),
    })
  }

  return {
    name: "~",
    kind: "dir",
    children: [
      { name: ".zshrc", kind: "file", hidden: true, render: (ctx) => <Zshrc ctx={ctx} /> },
      { name: "about.md", kind: "file", render: (ctx) => <About data={ctx.data} /> },
      { name: "contact.txt", kind: "file", render: (ctx) => <Contact data={ctx.data} /> },
      { name: "links.txt", kind: "file", render: (ctx) => <Links data={ctx.data} /> },
      { name: "stack.txt", kind: "file", render: (ctx) => <Stack data={ctx.data} /> },
      ...dirs,
    ],
  }
}

const fsCache = new WeakMap<TerminalData, FsNode>()

function getFs(data: TerminalData) {
  let root = fsCache.get(data)
  if (!root) {
    root = buildFs(data)
    fsCache.set(data, root)
  }
  return root
}

/** Resolves a path against `cwd`; returns the node and its canonical path. */
function resolve(
  ctx: ShellContext,
  input: string
): { node: FsNode; path: string } | null {
  const root = getFs(ctx.data)
  const absolute = input.startsWith("~") || input.startsWith("/")
  const parts = [
    ...(absolute ? [] : ctx.cwd === "~" ? [] : ctx.cwd.split("/")),
    ...input
      .replace(/^~\/?/, "")
      .replace(new RegExp(`^${HOME}/[^/]+/?`), "")
      .replace(/^\//, "")
      .split("/"),
  ].filter((part) => part && part !== ".")

  const stack: FsNode[] = []
  for (const part of parts) {
    if (part === "..") {
      stack.pop()
      continue
    }
    const parent = stack.at(-1) ?? root
    const child = parent.children?.find((node) => node.name === part)
    if (!child) return null
    stack.push(child)
  }

  return {
    node: stack.at(-1) ?? root,
    path: stack.length ? stack.map((node) => node.name).join("/") : "~",
  }
}

function Listing({
  node,
  prefix,
  showHidden,
}: {
  node: FsNode
  prefix: string
  showHidden: boolean
}) {
  const entries = (node.children ?? []).filter(
    (child) => showHidden || !child.hidden
  )

  return (
    <div className="flex flex-wrap gap-x-[3ch]">
      {entries.map((child) =>
        child.kind === "dir" ? (
          <Cmd
            key={child.name}
            command={`ls ${prefix}${child.name}`}
            className="font-bold text-[#0225c7] dark:text-[#6871ff]"
          >
            {child.name}/
          </Cmd>
        ) : (
          <Cmd
            key={child.name}
            command={`cat ${prefix}${child.name}`}
            className="text-inherit dark:text-inherit"
          >
            {child.name}
          </Cmd>
        )
      )}
    </div>
  )
}

function Zshrc({ ctx }: { ctx: ShellContext }) {
  return (
    <Block>
      <C color="dim"># ~/.zshrc — shortcuts for the impatient</C>
      {"\n"}
      <C color="magenta">export</C> PROMPT=<C color="green">&apos;%n@%m %1~ %# &apos;</C>
      {"\n"}
      <C color="magenta">export</C> EDITOR=<C color="green">&quot;code --wait&quot;</C>
      {"\n\n"}
      {COMMANDS.filter((c) => c.group === "portfolio").map((command) => (
        <span key={command.name}>
          <C color="magenta">alias</C> {command.name}=
          <C color="green">&apos;{command.usage ?? command.name}&apos;</C>
          {"\n"}
        </span>
      ))}
      {"\n"}
      <C color="dim"># last loaded {new Date().toDateString()} for {ctx.data.user.username}</C>
    </Block>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  Commands                                  */
/* -------------------------------------------------------------------------- */

function err(message: React.ReactNode) {
  return <C color="red">{message}</C>
}

function pathCandidates(ctx: ShellContext, partial: string, dirsOnly = false) {
  const slash = partial.lastIndexOf("/")
  const base = slash >= 0 ? partial.slice(0, slash + 1) : ""
  const dir = resolve(ctx, base || ".")
  if (!dir || dir.node.kind !== "dir") return []

  return (dir.node.children ?? [])
    .filter((child) => !dirsOnly || child.kind === "dir")
    .filter((child) => !child.hidden || partial.slice(slash + 1).startsWith("."))
    .map((child) => base + child.name + (child.kind === "dir" ? "/" : ""))
}

const portfolio = (
  name: string,
  summary: string,
  usage: string,
  render: (ctx: ShellContext) => React.ReactNode,
  extra: Partial<Command> = {}
): Command => ({
  name,
  summary,
  usage,
  group: "portfolio",
  run: (_args, ctx) => render(ctx),
  ...extra,
})

export const COMMANDS: Command[] = [
  portfolio("about", "who I am", "cat ~/about.md", (ctx) => <About data={ctx.data} />, {
    aliases: ["whois"],
  }),
  portfolio("projects", "things I've built", "ls -l ~/projects", (ctx) => (
    <Projects data={ctx.data} />
  )),
  portfolio("experience", "where I've worked", "git log --work", (ctx) => (
    <Experience experiences={ctx.data.experiences} />
  ), { aliases: ["work"] }),
  portfolio("education", "where I studied", "cat ~/education/*", (ctx) => (
    <Education items={ctx.data.education} />
  )),
  portfolio("stack", "tools I use daily", "brew list", (ctx) => <Stack data={ctx.data} />, {
    aliases: ["skills"],
  }),
  portfolio("certs", "certifications", "ls ~/certs", (ctx) => <Certs data={ctx.data} />, {
    aliases: ["certifications"],
  }),
  portfolio("blog", "writing", "ls ~/blog", (ctx) => (
    <DocList docs={ctx.data.blog} basePath="/blog" dir="blog" />
  )),
  portfolio("components", "UI components I've published", "ls ~/components", (ctx) => (
    <DocList docs={ctx.data.components} basePath="/components" dir="components" />
  )),
  portfolio("bookmarks", "things worth reading", "ls ~/bookmarks", (ctx) => (
    <Bookmarks data={ctx.data} />
  )),
  portfolio("links", "find me elsewhere", "cat ~/links.txt", (ctx) => <Links data={ctx.data} />, {
    aliases: ["socials", "social"],
  }),
  portfolio("contact", "get in touch", "cat ~/contact.txt", (ctx) => (
    <Contact data={ctx.data} />
  ), { aliases: ["email"] }),
  portfolio("fastfetch", "system info, but it's me", "fastfetch", (ctx) => (
    <Fastfetch data={ctx.data} />
  ), { aliases: ["neofetch"] }),

  {
    name: "help",
    summary: "list available commands",
    group: "shell",
    run: (_args, ctx) => <Help ctx={ctx} />,
  },
  {
    name: "ls",
    summary: "list directory contents",
    usage: "ls [-a] [path]",
    group: "shell",
    run: (args, ctx) => {
      const flags = args.filter((arg) => arg.startsWith("-")).join("")
      const target = args.find((arg) => !arg.startsWith("-")) ?? "."
      const found = resolve(ctx, target)
      if (!found) {
        return err(`ls: ${target}: No such file or directory`)
      }
      if (found.node.kind === "file") return found.node.name

      // Paths in click-to-run commands must be relative to the cwd they run in.
      const prefix =
        target === "." || target === "" ? "" : target.replace(/\/?$/, "/")
      return (
        <Listing node={found.node} prefix={prefix} showHidden={flags.includes("a")} />
      )
    },
    complete: (ctx) => pathCandidates(ctx, "", false),
  },
  {
    name: "cd",
    summary: "change directory",
    usage: "cd [dir]",
    group: "shell",
    run: (args, ctx) => {
      const target = args[0] ?? "~"
      const found = resolve(ctx, target)
      if (!found) return err(`cd: no such file or directory: ${target}`)
      if (found.node.kind !== "dir") return err(`cd: not a directory: ${target}`)
      ctx.setCwd(found.path)
      return null
    },
    complete: (ctx) => pathCandidates(ctx, "", true),
  },
  {
    name: "cat",
    summary: "print a file",
    usage: "cat <file>",
    group: "shell",
    run: (args, ctx) => {
      if (args.length === 0) return err("usage: cat <file>")
      return (
        <div className="space-y-[1lh]">
          {args.map((arg) => {
            const found = resolve(ctx, arg)
            if (!found) {
              return <div key={arg}>{err(`cat: ${arg}: No such file or directory`)}</div>
            }
            if (found.node.kind === "dir") {
              return <div key={arg}>{err(`cat: ${arg}: Is a directory`)}</div>
            }
            return <div key={arg}>{found.node.render?.(ctx)}</div>
          })}
        </div>
      )
    },
    complete: (ctx) => pathCandidates(ctx, ""),
  },
  {
    name: "open",
    summary: "open a file, project or URL in your browser",
    usage: "open <file|url>",
    group: "shell",
    run: (args, ctx) => {
      const target = args[0]
      if (!target) return err("usage: open <file|url>")
      if (/^https?:\/\//.test(target)) {
        ctx.openUrl(target)
        return null
      }
      const found = resolve(ctx, target) ?? resolve(ctx, `~/projects/${target}.md`)
      if (!found) {
        return err(`The file ${target} does not exist.`)
      }
      if (found.node.kind === "dir") {
        const section = found.path.split("/")[0]
        if (section === "blog" || section === "components") {
          ctx.navigate(`/${section}`)
          return <C color="dim">Opening /{section}…</C>
        }
        return err(`open: ${target}: is a directory — try \`ls ${target}\``)
      }
      if (!found.node.href) return err(`open: ${target}: nothing to open`)
      if (found.node.href.startsWith("/")) ctx.navigate(found.node.href)
      else ctx.openUrl(found.node.href)
      return <C color="dim">Opening {prettyUrl(found.node.href)}…</C>
    },
    complete: (ctx) => pathCandidates(ctx, ""),
  },
  {
    name: "pwd",
    summary: "print working directory",
    group: "shell",
    run: (_args, ctx) =>
      `${HOME}/${ctx.data.user.username}${ctx.cwd === "~" ? "" : `/${ctx.cwd}`}`,
  },
  {
    name: "whoami",
    summary: "print your user name",
    group: "shell",
    run: (_args, ctx) => ctx.data.user.username,
  },
  {
    name: "echo",
    summary: "write arguments to output",
    group: "shell",
    run: (args, ctx) =>
      args
        .join(" ")
        .replace(/\$USER\b/g, ctx.data.user.username)
        .replace(/\$HOME\b/g, `${HOME}/${ctx.data.user.username}`)
        .replace(/\$SHELL\b/g, "/bin/zsh")
        .replace(/^(["'])(.*)\1$/, "$2"),
  },
  {
    name: "date",
    summary: "print the date",
    group: "shell",
    run: () => formatTerminalDate(new Date()),
  },
  {
    name: "uname",
    summary: "print system name",
    group: "shell",
    run: (args) =>
      args.includes("-a")
        ? "Darwin sans 25.1.0 Darwin Kernel Version 25.1.0; root:xnu~1/RELEASE_ARM64 arm64"
        : "Darwin",
  },
  {
    name: "history",
    summary: "show command history",
    group: "shell",
    run: (_args, ctx) =>
      ctx.history.length === 0 ? null : (
        <Block>
          {ctx.history.map((entry, i) => (
            <div key={i}>
              <C color="dim">{String(i + 1).padStart(5, " ")}</C>
              {"  "}
              <Cmd command={entry} className="text-inherit dark:text-inherit">
                {entry}
              </Cmd>
            </div>
          ))}
        </Block>
      ),
  },
  {
    name: "theme",
    summary: "switch color scheme",
    usage: "theme [light|dark|system]",
    group: "shell",
    run: (args, ctx) => {
      const next = args[0] ?? (ctx.theme === "dark" ? "light" : "dark")
      if (!["light", "dark", "system"].includes(next)) {
        return err(`theme: unknown theme: ${next} (try light, dark or system)`)
      }
      ctx.setTheme(next)
      return <C color="dim">Profile switched to {next}.</C>
    },
    complete: () => ["light", "dark", "system"],
  },
  {
    name: "man",
    summary: "show a command's manual",
    usage: "man <command>",
    group: "shell",
    run: (args) => {
      const command = findCommand(args[0] ?? "")
      if (!args[0]) return "What manual page do you want?"
      if (!command) return err(`No manual entry for ${args[0]}`)
      return (
        <Table
          keyColor="dim"
          rows={[
            ["NAME", `${command.name} — ${command.summary}`],
            ["SYNOPSIS", command.usage ?? command.name],
            ...(command.aliases?.length
              ? [["ALIASES", command.aliases.join(", ")] as [string, string]]
              : []),
          ]}
        />
      )
    },
    complete: () => COMMANDS.filter((c) => !c.hidden).map((c) => c.name),
  },
  {
    name: "which",
    summary: "locate a command",
    group: "shell",
    run: (args) =>
      args.map((arg) =>
        findCommand(arg) ? `${arg}: shell built-in command` : `${arg} not found`
      ).join("\n"),
  },
  {
    name: "git",
    summary: "work history, as commits",
    usage: "git log",
    group: "shell",
    run: (args, ctx) => {
      if (args[0] === "log") return <Experience experiences={ctx.data.experiences} />
      if (args[0] === "status") {
        return (
          <Block>
            On branch main{"\n"}Your career is up to date with &apos;origin/main&apos;.{"\n\n"}
            Changes not staged for commit:{"\n"}
            {"        "}
            <C color="red">modified:   {ctx.data.projects[0]?.id ?? "side-project"}/ (shipping soon)</C>
          </Block>
        )
      }
      return args[0]
        ? err(`git: '${args[0]}' is not a git command. Try \`git log\`.`)
        : "usage: git log | git status"
    },
    complete: () => ["log", "status"],
  },
  {
    name: "gui",
    summary: "back to the classic page",
    group: "shell",
    run: (_args, ctx) => {
      ctx.navigate("/")
      return <C color="dim">Launching GUI…</C>
    },
  },
  {
    name: "clear",
    summary: "clear the screen (⌃L)",
    group: "shell",
    run: () => ({ effect: "clear" }),
  },
  {
    name: "exit",
    summary: "end the session",
    group: "shell",
    run: () => ({ effect: "exit" }),
  },

  /* Easter eggs. */
  {
    name: "sudo",
    summary: "",
    group: "shell",
    hidden: true,
    run: () => "visitor is not in the sudoers file. This incident will be reported.",
  },
  {
    name: "rm",
    summary: "",
    group: "shell",
    hidden: true,
    run: (args) => err(`rm: ${args.at(-1) ?? ""}: Operation not permitted`),
  },
  {
    name: "vim",
    summary: "",
    group: "shell",
    hidden: true,
    aliases: ["vi", "nvim", "nano", "emacs"],
    run: () => <C color="dim">You&apos;d never get out. Try `cat` instead.</C>,
  },
]

export function findCommand(name: string) {
  return COMMANDS.find(
    (command) => command.name === name || command.aliases?.includes(name)
  )
}

function Help({ ctx }: { ctx: ShellContext }) {
  const visible = COMMANDS.filter((command) => {
    if (command.hidden) return false
    if (command.name === "blog") return ctx.data.blog.length > 0
    if (command.name === "components") return ctx.data.components.length > 0
    return true
  })

  const section = (title: string, group: Command["group"]) => (
    <div>
      <C bold>{title}</C>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-[2ch] ps-[2ch]">
        {visible
          .filter((command) => command.group === group)
          .map((command) => (
            <div key={command.name} className="contents">
              <Cmd command={command.name} className="justify-self-start">
                {command.name}
              </Cmd>
              <C color="dim">{command.summary}</C>
            </div>
          ))}
      </div>
    </div>
  )

  return (
    <div className="space-y-[1lh]">
      {section("Portfolio", "portfolio")}
      {section("Shell", "shell")}
      <C color="dim">
        Tab completes · ↑/↓ walks history · ⌃C cancels · ⌃L clears · click any
        underlined name to run it
      </C>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  Parsing                                   */
/* -------------------------------------------------------------------------- */

/** Splits a line into argv, honouring simple single and double quotes. */
export function tokenize(line: string) {
  const tokens: string[] = []
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(line))) {
    tokens.push(match[1] ?? match[2] ?? match[3])
  }
  return tokens
}

/** Splits `a && b; c` into individual command lines. */
export function splitChain(line: string) {
  return line
    .split(/&&|;/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function execute(line: string, ctx: ShellContext): CommandResult {
  const [name, ...args] = tokenize(line)
  if (!name) return null

  const command = findCommand(name)
  if (command) return command.run(args, ctx)

  // zsh's AUTO_CD-ish nicety: typing a directory name changes into it.
  const found = resolve(ctx, name)
  if (found?.node.kind === "dir") {
    ctx.setCwd(found.path)
    return null
  }

  return err(`zsh: command not found: ${name}`)
}

/**
 * Tab completion. Returns the new input when there's a single (or common
 * prefix) match, plus the candidate list to show when it's ambiguous.
 */
export function complete(
  input: string,
  ctx: ShellContext
): { value: string; candidates: string[] } {
  const endsWithSpace = /\s$/.test(input)
  const tokens = tokenize(input)
  const current = endsWithSpace ? "" : (tokens.at(-1) ?? "")
  const head = input.slice(0, input.length - current.length)
  const isCommand = tokens.length === 0 || (tokens.length === 1 && !endsWithSpace)

  let pool: string[]
  if (isCommand) {
    pool = COMMANDS.filter((command) => !command.hidden).flatMap((command) => [
      command.name,
    ])
  } else {
    const command = findCommand(tokens[0])
    const usesPaths = ["ls", "cd", "cat", "open"].includes(command?.name ?? "")
    pool = usesPaths
      ? pathCandidates(ctx, current, command?.name === "cd")
      : (command?.complete?.(ctx, tokens.length - 1) ?? [])
  }

  const matches = [...new Set(pool)].filter((candidate) =>
    candidate.startsWith(current)
  )

  if (matches.length === 0) return { value: input, candidates: [] }
  if (matches.length === 1) {
    const match = matches[0]
    return { value: head + match + (match.endsWith("/") ? "" : " "), candidates: [] }
  }

  const prefix = commonPrefix(matches)
  return {
    value: head + prefix,
    candidates:
      prefix.length > current.length
        ? []
        : matches.map((match) => match.slice(match.lastIndexOf("/", match.length - 2) + 1)),
  }
}

function commonPrefix(values: string[]) {
  let prefix = values[0]
  for (const value of values) {
    while (!value.startsWith(prefix)) prefix = prefix.slice(0, -1)
  }
  return prefix
}

/* -------------------------------------------------------------------------- */
/*                                   Utils                                    */
/* -------------------------------------------------------------------------- */

function decodeBase64(value: string) {
  try {
    return atob(value)
  } catch {
    return ""
  }
}

/** "MM.YYYY" or "YYYY" → epoch ms. */
function parsePeriod(value: string) {
  const [a, b] = value.split(".")
  return b
    ? new Date(Number(b), Number(a) - 1).getTime()
    : new Date(Number(a), 0).getTime()
}

function formatUptime(since: number) {
  const months = Math.max(
    0,
    Math.floor((Date.now() - since) / (1000 * 60 * 60 * 24 * 30.4375))
  )
  const years = Math.floor(months / 12)
  const rest = months % 12
  return `${years} years, ${rest} months (shipping since ${new Date(since).getFullYear()})`
}

/** Short deterministic hex "commit hash" for a string. */
function hash(value: string) {
  let h = 0x811c9dc5
  for (const char of value) {
    h ^= char.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, "0") + "a1f9c2e"
}

/** Formats like `date(1)` on macOS: `Sun Dec  6 10:24:31 IST 2026`. */
export function formatTerminalDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
    year: "numeric",
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ""

  return `${get("weekday")} ${get("month")} ${get("day").padStart(2, " ")} ${get("hour")}:${get("minute")}:${get("second")} ${get("timeZoneName")} ${get("year")}`
}

/** Formats the `Last login:` line the way Terminal.app prints it. */
export function formatLastLogin(date: Date) {
  return formatTerminalDate(date)
    .split(" ")
    .filter((_, i, all) => i !== all.length - 2 && i !== all.length - 1)
    .join(" ")
}
