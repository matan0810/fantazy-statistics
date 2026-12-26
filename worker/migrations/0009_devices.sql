-- Errors the site met on visitors' devices (shared/errorReport.ts): one row per error, counted by
-- device. Nothing says whose device it was.
CREATE TABLE device_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version TEXT NOT NULL,
  message TEXT NOT NULL,
  file TEXT NOT NULL,
  -- Where it was first met: the line and column, and the screen.
  at TEXT NOT NULL,
  screen TEXT NOT NULL,
  -- The different browsers it was met in, parted by commas.
  browsers TEXT NOT NULL,
  -- 1 when the whole screen fell on any device.
  crash INTEGER NOT NULL,
  devices INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  UNIQUE (version, message, file)
);

-- How much the site is used (shared/usage.ts): for each day and thing, how many devices. Sums only.
CREATE TABLE uses (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  devices INTEGER NOT NULL,
  PRIMARY KEY (day, event)
) WITHOUT ROWID;
