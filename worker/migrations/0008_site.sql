-- What an admin sets for the whole site (shared/site.ts): the message to everyone, and signing in
-- being stopped. One row each; the message goes once `until` has passed.
CREATE TABLE site_state (
  key TEXT PRIMARY KEY CHECK (key IN ('message', 'pause')),
  -- As JSON, checked when written and when read.
  body TEXT NOT NULL,
  -- Null for what stays until an admin changes it.
  until INTEGER
);

-- The server's own failures, counted: the address's shape and the kind of error. Never who met
-- one, or with what.
CREATE TABLE server_errors (
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  PRIMARY KEY (path, kind)
);

-- Only on a line of something done to the site and not to a season: what it was, one of a closed
-- list (shared/site.ts). Such a line has season 0, which no season is.
ALTER TABLE changes ADD COLUMN site TEXT;
