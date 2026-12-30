// Cloudflare Pages Function: POST /api/contact
// Checks Cloudflare Turnstile and a honeypot, then emails the message to Andrew through Cloudflare Email Service.
//
// Settings (Cloudflare Pages > Settings), none of them in the code:
//   TURNSTILE_SECRET_KEY  Turnstile secret key (encrypted)
//
// Sending uses the first of these that is set up:
//   CONTACT_MAILER        a service binding to a small Worker that owns a send_email binding locked to Andrew's
//                         verified address. It gets POST { subject, text, replyTo } and answers 2xx when sent.
//   EMAIL                 a send_email binding, if the Pages project ever accepts one (needs CONTACT_TO_EMAIL)
//   CF_ACCOUNT_ID + CF_EMAIL_API_TOKEN
//                         the Email Sending REST API with an "Email Sending: Edit" token (needs CONTACT_TO_EMAIL)
//   CONTACT_FROM_EMAIL    optional sender for the last two, defaults to contact@andrewtamburino.com

import { EMAIL_PATTERN, json, readBody } from '../../server/http';
import { verifyTurnstile } from '../../server/turnstile';

interface SendEmailBinding {
  send(message: {
    from: string | { email: string; name: string };
    to: string;
    replyTo?: string;
    subject: string;
    text: string;
  }): Promise<{ messageId: string }>;
}

interface Fetcher {
  fetch(input: string | Request, init?: RequestInit): Promise<Response>;
}

interface Env {
  TURNSTILE_SECRET_KEY?: string;
  CONTACT_MAILER?: Fetcher;
  EMAIL?: SendEmailBinding;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  CF_ACCOUNT_ID?: string;
  CF_EMAIL_API_TOKEN?: string;
}

interface Context {
  request: Request;
  env: Env;
}

const DEFAULT_FROM = 'contact@andrewtamburino.com';
const NOT_SET_UP = "The contact form isn't set up yet. Please reach out on LinkedIn instead.";
const SEND_FAILED = "Your message didn't send. Please try again in a bit.";

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const data = await readBody(request);
  if (!data) return json({ error: "That didn't look like a message. Please try again." }, 400);

  const name = String(data.name ?? '').trim().slice(0, 100);
  const email = String(data.email ?? '').trim().slice(0, 200);
  const message = String(data.message ?? '').trim().slice(0, 5000);

  // A filled honeypot means a bot: answer as if it worked and send nothing.
  if (String(data.company ?? '').trim()) return json({ ok: true });

  if (!name || !EMAIL_PATTERN.test(email) || !message) {
    return json({ error: 'Add your name, a valid email and a message, then try again.' }, 400);
  }

  const token = String(data['cf-turnstile-response'] ?? '');
  if (!(await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, request.headers.get('CF-Connecting-IP')))) {
    return json({ error: "The spam check didn't pass. Please refresh the page and try again." }, 403);
  }

  const subject = `Website message from ${name}`;
  const text = `${message}\n\n${name} <${email}>`;
  const from = env.CONTACT_FROM_EMAIL || DEFAULT_FROM;
  const to = env.CONTACT_TO_EMAIL;

  try {
    if (env.CONTACT_MAILER) {
      const sent = await env.CONTACT_MAILER.fetch('https://contact-mailer/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, text, replyTo: email }),
      });
      if (!sent.ok) {
        console.error('Contact mailer failed', sent.status, await sent.text().catch(() => ''));
        return json({ error: SEND_FAILED }, 502);
      }
      return json({ ok: true });
    }
    if (env.EMAIL && to) {
      await env.EMAIL.send({ from: { email: from, name: 'andrewtamburino.com' }, to, replyTo: email, subject, text });
      return json({ ok: true });
    }
    if (env.CF_ACCOUNT_ID && env.CF_EMAIL_API_TOKEN && to) {
      const sent = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CF_EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: { address: from, name: 'andrewtamburino.com' }, to, reply_to: email, subject, text }),
      });
      if (!sent.ok) {
        console.error('Email Sending failed', sent.status, await sent.text().catch(() => ''));
        return json({ error: SEND_FAILED }, 502);
      }
      return json({ ok: true });
    }
  } catch (error) {
    console.error('Contact send failed', error);
    return json({ error: SEND_FAILED }, 502);
  }

  return json({ error: NOT_SET_UP }, 503);
}
