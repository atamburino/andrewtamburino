// Cloudflare Pages Function: POST /api/contact
// Verifies Cloudflare Turnstile, then emails the message to Andrew through Resend.
// Settings (Cloudflare Pages > Settings > Environment variables), none of them in the code:
//   CONTACT_TO_EMAIL       where messages go
//   CONTACT_FROM_EMAIL     a sender on a domain verified in Resend, e.g. "Website <hello@yourdomain>"
//   RESEND_API_KEY         Resend API key (secret)
//   TURNSTILE_SECRET_KEY   Turnstile secret key (secret); skip it only while testing

interface Env {
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

interface Context {
  request: Request;
  env: Env;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL || !env.CONTACT_FROM_EMAIL) {
    return json({ error: "The contact form isn't set up yet. Please reach out on LinkedIn instead." }, 503);
  }

  const send = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL,
      to: [env.CONTACT_TO_EMAIL],
      reply_to: email,
      subject: `Website message from ${name}`,
      text: `${message}\n\n— ${name} <${email}>`,
    }),
  });

  if (!send.ok) {
    return json({ error: "Your message didn't send. Please try again in a bit." }, 502);
  }
  return json({ ok: true });
}
