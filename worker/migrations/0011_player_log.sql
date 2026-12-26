-- What was done to a player has a line in the log too: `site` says what (shared/site.ts), and this
-- which player, by id alone. Null on every other line, and for the link for everyone.
ALTER TABLE changes ADD COLUMN player_id INTEGER;
