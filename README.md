# sans.sansorigin.com

I'm Santhoshkumar Sakthivel (SanS), a software developer. This is the source for my portfolio and the `@sans` shadcn registry. You can explore how I built the site or install individual components in your own project.

[Visit my portfolio](https://sans.sansorigin.com) · [Browse components](https://sans.sansorigin.com/components)

## Install a component

[Scratch Reveal](https://sans.sansorigin.com/components/scratch-reveal) hides text behind a redaction bar that you scratch away with your cursor or finger. To add it to a project with shadcn/ui configured, run

```bash
npx shadcn@latest add https://sans.sansorigin.com/r/scratch-reveal.json
```

[Theme Switch](https://sans.sansorigin.com/components/theme-switch) is a square light/dark toggle whose filled half slides across when the theme changes.

```bash
npx shadcn@latest add https://sans.sansorigin.com/r/theme-switch.json
```

You can also [explore the registry source](./registry/components).

## Explore the site

I built the site with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and shadcn/ui.

- **Portfolio**: [Profile, projects, and experience](./features/portfolio/data) live in TypeScript files. Start with [user.ts](./features/portfolio/data/user.ts) to update the profile.
- **Component docs**: [MDX files](./features/doc/content/components) with live previews. Add `.md` to a component's URL for a [plain-text version](https://sans.sansorigin.com/components/scratch-reveal.md).
- **Registry**: Components are listed in [registry.json](./registry.json) and built to `public/r` by `shadcn build`.

## Run locally

You'll need [Bun](https://bun.sh). Clone the repo and install dependencies:

```bash
git clone https://github.com/sansalgo/sans.git
cd sans
bun install
```

Create a `.env` file:

```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_GITHUB_CONTRIBUTIONS_API_URL=https://github-contributions-api.jogruber.de/v4
NEXT_PUBLIC_REGISTRY_NAMESPACE=@sans
NEXT_PUBLIC_REGISTRY_NAMESPACE_URL=https://sans.sansorigin.com/r/{name}.json
```

Run `bun run dev` and open [localhost:3000](http://localhost:3000). `bun run build` builds the registry and then the site.

## License

You can reuse the code under the [MIT license](./LICENSE). If you fork this site, replace my personal details, name, logos, and portraits before publishing.

## Credits

The site's design and structure are based on [chanhdai.com](https://github.com/ncdai/chanhdai.com) by Chánh Đại, also MIT licensed.
