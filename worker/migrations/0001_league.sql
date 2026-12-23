-- The league (shared/types.ts): the players, the seasons, one result per player per season,
-- and the proof screenshots that are files of the site (public/proofs/).
CREATE TABLE players (
  id INTEGER PRIMARY KEY CHECK (id > 0),
  name_he TEXT NOT NULL CHECK (length(trim(name_he)) > 0),
  name_en TEXT NOT NULL CHECK (length(trim(name_en)) > 0),
  color TEXT NOT NULL CHECK (length(color) = 7 AND color GLOB '#*')
);

-- `id` is in the site's addresses (#/season/12), so it is never reused or changed.
CREATE TABLE seasons (
  id INTEGER PRIMARY KEY CHECK (id > 0),
  competition TEXT NOT NULL CHECK (competition IN ('ucl', 'world-cup', 'euro', 'ligat-haal')),
  year INTEGER NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  name TEXT,
  points_lost INTEGER NOT NULL DEFAULT 0 CHECK (points_lost IN (0, 1)),
  UNIQUE (competition, year)
);

-- `rank` is null when it was not recorded, `points` exactly when the season's were lost.
CREATE TABLE results (
  season_id INTEGER NOT NULL REFERENCES seasons (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players (id),
  rank INTEGER CHECK (rank > 0),
  points INTEGER CHECK (points >= 0),
  team TEXT,
  coach TEXT,
  PRIMARY KEY (season_id, player_id),
  UNIQUE (season_id, rank)
);

CREATE TABLE proofs (
  season_id INTEGER NOT NULL REFERENCES seasons (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  path TEXT NOT NULL,
  PRIMARY KEY (season_id, position)
);

-- One row. `revision` goes up with every change to the league, so a device that has the
-- latest copy is told so in a few bytes. 0 means the league was not brought in yet.
CREATE TABLE state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL
);
INSERT INTO state (id, revision) VALUES (1, 0);
