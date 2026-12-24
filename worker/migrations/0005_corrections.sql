-- Seasons of the past are no longer opened for a while: one value of one is corrected at a time
-- (shared/correction.ts), and only right after signing in with Google once more.
ALTER TABLE sessions ADD COLUMN confirmed_until INTEGER NOT NULL DEFAULT 0;

-- What the old way opened is locked again.
UPDATE seasons SET open_until = NULL
  WHERE id IN (SELECT season_id FROM changes WHERE reason IS NOT NULL);
