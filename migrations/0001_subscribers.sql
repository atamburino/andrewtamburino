-- Subscriber list for "Get new posts by email". Lives in the D1 database andrewtamburino-subscribers,
-- bound to the Pages project as DB. Already applied in production; kept here as the record of the schema.
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | confirmed | unsubscribed
  confirm_token TEXT,
  unsubscribe_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  confirmed_at TEXT,
  unsubscribed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON subscribers(status);

-- Posts already emailed, so the phase 2 sender never sends the same post twice.
CREATE TABLE IF NOT EXISTS sent_posts (
  url TEXT PRIMARY KEY,
  sent_at TEXT NOT NULL DEFAULT (datetime('now'))
);
