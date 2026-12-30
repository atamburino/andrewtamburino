// Small helpers shared by the Pages Functions in /functions.

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads a JSON or form-encoded body into a plain object. Returns null if it can't. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const type = request.headers.get('Content-Type') ?? '';
    return type.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());
  } catch {
    return null;
  }
}

/** A random, URL-safe token (32 bytes, hex). */
export function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
