// Cloudflare Pages Function: POST /api/contact
// Checks Cloudflare Turnstile and a honeypot, then emails the message to Andrew through Cloudflare Email Service.
//
// Settings (Cloudflare Pages > Settings), none of them in the code:
//   CONTACT_TO_EMAIL      where messages go (must be a verified destination address on the Workers Free plan)
//   TURNSTILE_SECRET_KEY  Turnstile secret key (encrypted)
//   CONTACT_FROM_EMAIL    optional sender, defaults to contact@andrewtamburino.com (the domain must be onboarded for Email Sending)
//
// Sending uses whichever of these is set up:
//   EMAIL                 a send_email binding, if the Pages project accepts one
//   CF_ACCOUNT_ID + CF_EMAIL_API_TOKEN
//                         otherwise, the Email Sending REST API with an API token that has "Email Sending: Edit" (encrypted)

interface SendEmailBinding {
  send(message: {
    from: string | { email: string; name: string };
    to: string;
    replyTo?: string;
    subject: string;
    text: string;
  }): Promise<{ messageId: string }>;
}

interface Env {
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  EMAIL?: SendEmailBinding;
  CF_ACCOUNT_ID?: string;
  CF_EMAIL_API_TOKEN?: string;
}

interface Context {
  request: Request;
  env: Env;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_FROM = 'contact@andrewtamburino.com';
const NOT_SET_UP = "The contact form isn't set up yet. Please reach out on LinkedIn instead.";

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  let data: Record<string, unknown>;
  try {
    const type = request.headers.get('Content-Type') ?? '';
    data = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());
  } catch {
    return json({ error: "That didn't look like a message. Please try again." }, 400);
  }

  const name = String(data.name ?? '').trim().slice(0, 100);
  const email = String(data.email ?? '').trim().slice(0, 200);
  const message = String(data.message ?? '').trim().slice(0, 5000);
  const honeypot = String(data.company ?? '').trim();
  const token = String(data['cf-turnstile-response'] ?? '');

  // A filled honeypot means a bot: answer as if it worked and send nothing.
  if (honeypot) return json({ ok: true });

  if (!name || !EMAIL.test(email) || !message) {
    return json({ error: 'Add your name, a valid email and a message, then try again.' }, 400);
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const form = new FormData();
    form.append('secret', env.TURNSTILE_SECRET_KEY);
    form.append('response', token);
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) form.append('remoteip', ip);
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const outcome = (await check.json()) as { success?: boolean };
    if (!outcome.success) {
      return json({ error: "The spam check didn't pass. Please refresh the page and try again." }, 403);
    }
  }

  const to = env.CONTACT_TO_EMAIL;
  const from = env.CONTACT_FROM_EMAIL || DEFAULT_FROM;
  if (!to) return json({ error: NOT_SET_UP }, 503);

  const subject = `Website message from ${name}`;
  const text = `${message}\n\n${name} <${email}>`;

  try {
    if (env.EMAIL) {
      await env.EMAIL.send({ from: { email: from, name: 'andrewtamburino.com' }, to, replyTo: email, subject, text });
      return json({ ok: true });
    }
    if (env.CF_ACCOUNT_ID && env.CF_EMAIL_API_TOKEN) {
      const send = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CF_EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: { address: from, name: 'andrewtamburino.com' },
          to,
          reply_to: email,
          subject,
          text,
        }),
      });
      if (!send.ok) {
        console.error('Email Sending failed', send.status, await send.text().catch(() => ''));
        return json({ error: "Your message didn't send. Please try again in a bit." }, 502);
      }
      return json({ ok: true });
    }
  } catch (error) {
    console.error('Email Sending failed', error);
    return json({ error: "Your message didn't send. Please try again in a bit." }, 502);
  }

  return json({ error: NOT_SET_UP }, 503);
}
