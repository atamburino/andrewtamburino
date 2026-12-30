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

`/contact/` posts to a Cloudflare Pages Function in `functions/api/contact.ts`. It checks Cloudflare Turnstile and a hidden honeypot field, then emails the message through Cloudflare Email Service, with the visitor's address as reply-to. Nothing secret is in the code. Set these in Cloudflare Pages > Settings:

| Setting                      | What it is                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `TURNSTILE_SECRET_KEY`       | Turnstile secret key (encrypt it). The public site key is already in `ContactForm.astro`. |
| `CONTACT_TO_EMAIL`           | The inbox messages go to. On the Workers Free plan it must be a verified destination address. |
| `CONTACT_FROM_EMAIL`         | Optional. Defaults to `contact@andrewtamburino.com`; the domain must be onboarded for Email Sending. |
| `EMAIL` (binding)            | A `send_email` binding, if Pages offers one for the project. Used first when present.    |
| `CF_ACCOUNT_ID`              | Cloudflare account ID, for the REST fallback when there's no `EMAIL` binding.            |
| `CF_EMAIL_API_TOKEN`         | API token with **Email Sending: Edit** (encrypt it), for the REST fallback.              |

Until `CONTACT_TO_EMAIL` and one way to send are set, the form shows a friendly "not set up yet" note instead of sending.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22 (see `.nvmrc`)
