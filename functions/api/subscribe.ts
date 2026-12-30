// Cloudflare Pages Function: POST /api/subscribe
// Saves an email to the subscriber list (D1, bound as DB) with status "pending".
// Same answer for new, repeat and returning emails, so the form never reveals who is on the list.
//
// TODO(phase 2, needs the Workers Paid plan to email arbitrary addresses):
//   send a "click to confirm" email with confirm_token, and only mail subscribers whose status is "confirmed".
//   See "Newsletter" in the README.

import { EMAIL_PATTERN, json, randomToken, readBody } from '../../server/http';
import { verifyTurnstile } from '../../server/turnstile';

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
}

interface Env {
  DB?: D1Database;
  TURNSTILE_SECRET_KEY?: string;
}

interface Context {
  request: Request;
  env: Env;
}

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const data = await readBody(request);
  if (!data) return json({ error: "That didn't look right. Please try again." }, 400);

  // A filled honeypot means a bot: answer as if it worked and save nothing.
  if (String(data.company ?? '').trim()) return json({ ok: true });

  const email = String(data.email ?? '').trim().toLowerCase().slice(0, 200);
  if (!EMAIL_PATTERN.test(email)) return json({ error: 'Add a valid email address, then try again.' }, 400);

  const token = String(data['cf-turnstile-response'] ?? '');
  if (!(await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, request.headers.get('CF-Connecting-IP')))) {
    return json({ error: "The spam check didn't pass. Please refresh the page and try again." }, 403);
  }

  if (!env.DB) return json({ error: "Email signup isn't set up yet. Please check back soon." }, 503);

  try {
    // New email: insert. Someone who unsubscribed and signs up again: back to pending with fresh tokens.
    // Already pending or confirmed: leave it alone.
    await env.DB.prepare(
      `INSERT INTO subscribers (email, status, confirm_token, unsubscribe_token)
       VALUES (?1, 'pending', ?2, ?3)
       ON CONFLICT(email) DO UPDATE SET
         status = 'pending',
         confirm_token = excluded.confirm_token,
         unsubscribe_token = excluded.unsubscribe_token,
         confirmed_at = NULL,
         unsubscribed_at = NULL
       WHERE subscribers.status = 'unsubscribed'`,
    )
      .bind(email, randomToken(), randomToken())
      .run();
  } catch (error) {
    console.error('Subscribe failed', error);
    return json({ error: "Something went wrong and you weren't added. Please try again." }, 500);
  }

  return json({ ok: true });
}
