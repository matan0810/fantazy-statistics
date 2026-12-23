-- A season can be changed only until this time (shared/lock.ts). Null means locked, as every
-- season of the past is: opening one takes a reason, which the log keeps.
ALTER TABLE seasons ADD COLUMN open_until INTEGER;

-- Only on the line of an opening: such a line changed nothing in the league.
ALTER TABLE changes ADD COLUMN reason TEXT;
