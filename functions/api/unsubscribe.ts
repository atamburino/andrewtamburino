// Cloudflare Pages Function: /api/unsubscribe?token=...
// GET: from the link in an email. Marks the subscriber unsubscribed, then shows /unsubscribed/.
// POST: one-click unsubscribe from mail apps (the List-Unsubscribe-Post header, used in phase 2).

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<{ meta?: { changes?: number } }>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
}

interface Env {
  DB?: D1Database;
}

interface Context {
  request: Request;
  env: Env;
}

async function unsubscribe(env: Env, token: string): Promise<'done' | 'invalid' | 'error'> {
  if (!env.DB || !/^[0-9a-f]{64}$/.test(token)) return 'invalid';
  try {
    const result = await env.DB.prepare(
      `UPDATE subscribers
         SET status = 'unsubscribed', unsubscribed_at = datetime('now')
       WHERE unsubscribe_token = ?1`,
    )
      .bind(token)
      .run();
    return (result.meta?.changes ?? 0) > 0 ? 'done' : 'invalid';
  } catch (error) {
    console.error('Unsubscribe failed', error);
    return 'error';
  }
}

export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const url = new URL(request.url);
  const outcome = await unsubscribe(env, url.searchParams.get('token') ?? '');
  const target = new URL('/unsubscribed/', url);
  if (outcome !== 'done') target.searchParams.set('status', outcome);
  return Response.redirect(target.toString(), 303);
}

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const url = new URL(request.url);
  const outcome = await unsubscribe(env, url.searchParams.get('token') ?? '');
  return new Response(outcome === 'error' ? 'Error' : 'OK', { status: outcome === 'error' ? 500 : 200 });
}
