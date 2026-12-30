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
    contact/
      ContactPage.astro
      components/         ContactForm (posts to functions/api/contact.ts)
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
- **Post shape:** a short `title` (the hook), a one-line `description` with the takeaway that doesn't restate the title (it shows under the title, on the home card, in the Writing list, RSS and link previews), then plain `##` headings that each say something new.
- **New feature (wallpapers, builds, uses):** add a folder under `src/features/` and one route in `src/pages/`.
- **New look:** change `src/shared/theme/tokens.css`. Features only use the tokens.

Posts with `placeholder: true` show a "Draft" badge. Posts with `draft: true` only show in `npm run dev`.

## Contact form

`/contact/` posts to a Cloudflare Pages Function in `functions/api/contact.ts`, which checks Cloudflare Turnstile and emails the message through [Resend](https://resend.com). Nothing secret is in the code. Set these in Cloudflare Pages > Settings > Environment variables:

| Variable                     | What it is                                                        |
| ---------------------------- | ----------------------------------------------------------------- |
| `PUBLIC_TURNSTILE_SITE_KEY`  | Optional. Turnstile site key; the live key is already the default in `ContactForm.astro` |
| `TURNSTILE_SECRET_KEY`       | Turnstile secret key (encrypt it)                                 |
| `RESEND_API_KEY`             | Resend API key (encrypt it)                                       |
| `CONTACT_TO_EMAIL`           | The inbox messages go to                                          |
| `CONTACT_FROM_EMAIL`         | Sender on a domain verified in Resend, like `Website <hello@andrewtamburino.com>` |

Until they're set, the form shows a friendly "not set up yet" message instead of sending. A hidden honeypot field also drops simple bots.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22 (see `.nvmrc`)
