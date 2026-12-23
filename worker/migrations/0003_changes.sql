-- Every change to the league: who (an account's code, null once the account was deleted),
-- when, and the season as it was and as it became (shared/seasonDoc.ts; null when there was
-- none), so any change can be undone.
CREATE TABLE changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  by_code TEXT,
  season_id INTEGER NOT NULL,
  before TEXT,
  after TEXT,
  undoes INTEGER
);

-- Screenshots added from the admin screen, as base64 JPEG. `path` is what a season's proofs
-- hold ("/proof/<id>.jpg"); the older ones stay files of the site, under "/proofs/".
CREATE TABLE pictures (
  path TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- The highest season id ever given: an id is in the site's addresses, so a season that was
-- added and undone does not leave its id to the next one.
ALTER TABLE state ADD COLUMN last_season INTEGER NOT NULL DEFAULT 0;
