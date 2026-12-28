-- The log says what was done to the site or to a player, and when, and nothing of who (SERVER.md in
-- project-template, "Two logs, kept apart"). The lines from before lose it too. `player_id` is left
-- empty from now on. A change of results keeps the code of whoever made it (CLAUDE.md, section 10).
UPDATE changes SET by_code = NULL, player_id = NULL WHERE site IS NOT NULL;
