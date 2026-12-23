-- Sign-in for the admins (SERVER.md in project-template, "Sign-in"). Nothing here names a
-- person: a user is the keyed hash of Google's id for them, and every token, state, code and
-- address is kept as a keyed hash too. worker/src/cleanup.ts deletes each row on time.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions (user);

-- A sign-in under way, until Google sends the browser back. `device` is the SHA-256 of a
-- secret the browser that began it keeps, and only that browser can finish it.
CREATE TABLE sign_ins (
  state_hash TEXT PRIMARY KEY,
  verifier TEXT NOT NULL,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- The one-time code a finished sign-in gives the site, which it trades for the session.
CREATE TABLE sign_in_codes (
  code_hash TEXT PRIMARY KEY,
  user TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX sign_in_codes_user ON sign_in_codes (user);

-- Attempts counted against a limit, until the end of their window.
CREATE TABLE counters (
  key TEXT PRIMARY KEY,
  until INTEGER NOT NULL,
  count INTEGER NOT NULL
);
