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
    newsletter/
      components/         SubscribeForm (posts to functions/api/subscribe.ts)
      UnsubscribedPage.astro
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

`/contact/` posts to a Cloudflare Pages Function in `functions/api/contact.ts`. It checks Cloudflare Turnstile and a hidden honeypot field, then emails the message with the visitor's address as reply-to. Nothing secret is in the code. Set these in Cloudflare Pages > Settings:

| Setting                      | What it is                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `TURNSTILE_SECRET_KEY`       | Turnstile secret key (encrypt it). The public site key is in `src/shared/turnstile.ts`. |
| `CONTACT_MAILER` (service binding) | Preferred. A small Worker with a `send_email` binding locked to the verified inbox. The function sends it `POST { subject, text, replyTo }` and expects a 2xx when the mail went out. |
| `EMAIL` (binding)            | Fallback, if Pages ever accepts a `send_email` binding. Needs `CONTACT_TO_EMAIL`.        |
| `CF_ACCOUNT_ID` + `CF_EMAIL_API_TOKEN` | Fallback through the Email Sending REST API (token needs **Email Sending: Edit**). Needs `CONTACT_TO_EMAIL`. |
| `CONTACT_FROM_EMAIL`         | Optional sender for the fallbacks. Defaults to `contact@andrewtamburino.com`.           |

Until one way to send is set, the form shows a friendly "not set up yet" note instead of sending.

## Newsletter ("Get new posts by email")

Phase 1 (live, free): a signup box at the end of every post and on the Writing page (`src/features/newsletter/`). It posts to `functions/api/subscribe.ts`, which checks Turnstile and a honeypot, then saves the address to the D1 database `andrewtamburino-subscribers` (bound to the Pages project as `DB`) with status `pending` and random tokens. Signing up twice changes nothing; signing up again after unsubscribing sets the address back to `pending` with new tokens. `functions/api/unsubscribe.ts?token=...` marks an address `unsubscribed` and shows `/unsubscribed/` (GET from an email link, POST for one-click unsubscribe in mail apps). The schema is in `migrations/0001_subscribers.sql`.

No email goes out yet. On the Workers Free plan, Cloudflare Email Service only sends to your own verified addresses.

Phase 2 (needs the Workers Paid plan, $5 a month, which includes 3,000 emails a month):

1. **Confirm emails:** after signup, send a "click to confirm" email with `confirm_token`, add `functions/api/confirm.ts` to set `status = 'confirmed'` and `confirmed_at`, and change the success message to "Check your inbox to confirm."
2. **Send new posts:** a cron Worker reads `/rss.xml`, finds posts not in `sent_posts`, emails every `confirmed` subscriber (at most 50 recipients per message, so send one message per subscriber), then records the post URL in `sent_posts`.
3. **Unsubscribe headers:** every newsletter email carries `List-Unsubscribe: <https://andrewtamburino.com/api/unsubscribe?token=...>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, plus the unsubscribe link in the body.
4. **Mailing address:** add a postal address (a PO box is fine) to the email footer, as US anti-spam law requires for newsletters.

## Deploy (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22 (see `.nvmrc`)
