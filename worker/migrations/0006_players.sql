-- Players of the family can be added, and each chooses their own medal (shared/medals.ts).
ALTER TABLE players ADD COLUMN medal TEXT;
UPDATE players SET medal = CASE id
  WHEN 1 THEN 'shark-fin' WHEN 2 THEN 'trident' WHEN 3 THEN 'slingshot'
  WHEN 4 THEN 'cook' WHEN 5 THEN 'thunder-struck' WHEN 6 THEN 'crown'
  WHEN 7 THEN 'juggler' WHEN 8 THEN 'galaxy' WHEN 9 THEN 'tiger-head' END;
-- One medal is one player's.
CREATE UNIQUE INDEX players_medal ON players (medal);

-- The highest player id ever given: like a season's, it is in the site's addresses.
ALTER TABLE state ADD COLUMN last_player INTEGER NOT NULL DEFAULT 0;
-- Every device brings the league again, now with the medals. Not an empty one.
UPDATE state SET revision = revision + 1 WHERE revision > 0;

-- Which account is which player: one each way.
CREATE TABLE members (
  user TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL UNIQUE REFERENCES players (id) ON DELETE CASCADE
);

-- The personal link that connects them, once: only its code's keyed hash is kept.
CREATE TABLE invites (
  player_id INTEGER PRIMARY KEY REFERENCES players (id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
