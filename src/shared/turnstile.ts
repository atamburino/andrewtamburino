// Cloudflare Turnstile site key. It's public by design; the secret lives in the TURNSTILE_SECRET_KEY setting.
// Set PUBLIC_TURNSTILE_SITE_KEY at build time to override it.
export const turnstileSiteKey =
  (import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined) || '0x4AAAAAAHIuPxA2EY0qWZWZ';
