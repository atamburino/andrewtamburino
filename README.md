# andrewtamburino.com

Personal site for Andrew Tamburino. Static [Astro](https://astro.build) site, built for Cloudflare Pages.

## Commands

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm install`     | Install dependencies (Node 22+)      |
| `npm run dev`     | Local dev server at localhost:4321   |
| `npm run build`   | Static build into `dist/`            |
| `npm run preview` | Serve the built site locally         |

## Layout: one folder per feature

```text
src/
  features/
    blog/
      posts/              one Markdown file per post
      schema.ts           fields every post needs (build fails if one is missing)
      posts.ts            getPosts(), URLs, date format
      components/         PostCard, PostList
      PostLayout.astro
    about/
      about.md            the About page copy
      components/         ConnectLinks
      AboutPage.astro
  shared/
    site.ts               name, nav, social links
    theme/                tokens.css (colours, type, spacing) and global.css
    layouts/Base.astro
    components/           Header, Footer
  content.config.ts       registers each feature's collection
  pages/                  thin routes only, each one imports from a feature
public/                   favicon, robots.txt, and later resume.pdf and wallpaper files
```

- **New post:** add a Markdown file to `src/features/blog/posts/`.
- **New feature (wallpapers, builds, uses):** add a folder under `src/features/` and one route in `src/pages/`.
- **New look:** change `src/shared/theme/tokens.css`. Features only use the tokens.

Posts with `placeholder: true` show a "Placeholder" badge. Posts with `draft: true` only show in `npm run dev`.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22 (see `.nvmrc`)
