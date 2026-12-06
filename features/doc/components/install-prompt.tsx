import { CopyButton } from "@/components/copy-button"
import { getIconForLanguageExtension } from "@/components/icons"
import { getInstallPrompt } from "@/features/doc/lib/install-prompt"

export function InstallPrompt({ name }: { name: string }) {
  const prompt = getInstallPrompt(name)

  if (!prompt) {
    return null
  }

  return (
    <figure data-rehype-pretty-code-figure="" className="not-prose">
      <figcaption data-rehype-pretty-code-title="" data-language="md">
        {getIconForLanguageExtension("md")}
        <span className="min-w-0 flex-1 truncate">Prompt</span>
      </figcaption>

      <div className="group/pre rounded-[9px] border bg-code">
        <pre className="px-4 text-sm wrap-break-word whitespace-pre-wrap">
          <code>{prompt}</code>
        </pre>

        <CopyButton
          data-slot="copy-button"
          className="absolute top-1.5 right-1.5 z-10 size-7 rounded-md border-none text-muted-foreground [&_svg:not([class*='size-'])]:size-4"
          variant="ghost"
          size="icon-xs"
          text={prompt}
          event="copy_install_prompt"
        />
      </div>
    </figure>
  )
}
