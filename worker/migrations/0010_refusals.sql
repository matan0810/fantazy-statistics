-- How many requests a day were refused for passing a limit (worker/src/rate.ts), so that the daily
-- check can tell the owner that someone may be abusing the server. A sum and a day: nothing of who.
CREATE TABLE refusals (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL
) WITHOUT ROWID;
