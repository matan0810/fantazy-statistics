-- One link for the whole group: whoever opens it says which player they are. One at a time, and
-- like a personal link only its code's keyed hash is kept, for a week.
CREATE TABLE group_invite (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Whether the player may manage the players (never the results). Goes with the connection.
ALTER TABLE members ADD COLUMN manager INTEGER NOT NULL DEFAULT 0;
