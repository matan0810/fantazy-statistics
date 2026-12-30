# Hall of Fame: design

## 1. Scope

| In                                                | Out                             |
| ------------------------------------------------- | ------------------------------- |
| Four competitions, every season since 2015        | Live scores during a season     |
| Final tables, podiums, players, records           | Comments, accounts for visitors |
| Hebrew (RTL) and English                          | Other languages                 |
| Downloads: share image, spreadsheet, JSON, proofs | PDF                             |
| Offline copy, installable from the browser        | An install button of our own    |

## 2. Look

A hall of fame in which the trophies and the medals are the only things that shine. Around
them everything is quiet: one ground, one gold used sparingly, hairlines instead of boxes,
sharp corners and a great deal of space.

- **Two looks.** _Light_, ivory marble in daylight, is what everyone sees first; _dark_, the
  gallery of warm black, is a choice in the settings, remembered on the device (`src/look/`). The
  choice is read before the page is drawn (`public/look.js`), so nobody sees the other look
  flash by. The light look is not the dark one inverted: its trophies, medals and podiums are
  rendered again in daylight, with white marble and shadows of their own. The app icons
  stand on the light look's ivory; the link card and the pictures a visitor shares are always the
  dark gallery.
- **Four colours.** The site's one accent is gold; blue, green or burgundy can be chosen instead in
  the settings, in either look (`src/styles/colours.css`), and are remembered on the device. The
  ground takes a trace of the colour. The trophies, the medals, the logo and the pictures a visitor
  shares stay as they are.
- **Type.** Four faces with clear roles, one weight each, so the browser never fakes a bold;
  the roles are the tokens `--title`, `--label` and `--body`, the faces are in
  `src/styles/fonts.css`.
  - _Dorian_: the brand, page and main section titles, the player's name on their page, and the
    figures that head a page.
  - _Hillel_: names in lists, menus, sub-headings and every other figure that counts.
  - _Yehuda Light_: sentences, team names and small text.
  - _Josefin Sans Light_: everything in Latin letters, in both languages.

  Signed figures and scores are written with a plain hyphen (`-17`, `8-7`), the only dash
  here as narrow as the digits. A name that may be in the other direction (an English team in
  a Hebrew line) is isolated, so the text around it keeps its order (`src/i18n/isolate.ts`).

- **Colour.** The tokens are in `src/styles/global.css`, once per look. The dark page's black is
  exactly the dark pictures' background, so a picture has no visible edge; change one and the
  other must be rendered again. The light pictures have a transparent ground. Gold is for the champion, the active tab and the key figures. Each player
  has their own colour, used for their medal, their line and their dot. On the light page a
  line or a dot is deepened just enough to be seen (`src/look/tint.ts`).
- **Trophies.** One per competition: a large-eared silver cup for the Champions League, a
  golden ball on a twisted column for the World Cup, a slender silver amphora for the Euro, a
  golden plate for the Israeli league. They are the league's own designs, in the spirit of
  each competition and deliberately not a copy of any federation's trophy. A trophy stands
  for a title: on the home page for each reigning champion, in the trophy cabinet of a
  player's page once per title, and on the podium. It always keeps its own metal.
- **Place medals.** Second and third place get a medal, not a trophy, as in the real finals: a
  silver or bronze disc with the competition's trophy in relief, on a ribbon in the
  competition's colour. They stand on the podium and, once per finish, on the second shelf of
  the trophy cabinet.
- **Every name.** A player's page shows every team name they have used, once each and newest
  first, sized by its best finish: champions in gold and the title font, then second, third and
  the rest. A name leads to that season.
- **Player medals.** A gallery of drawings (`shared/medals.ts`), each worn by one player at most,
  who can change theirs (section 7). It appears wherever the player is listed. The colour is the
  player's, not the medal's: the pictures are gold alone, over enamel tinted by the page
  (`src/ui/enamel.ts`), so a player keeps their colour on any medal. A grey colour gives black
  onyx, since grey enamel would look unfinished.
- **Podium.** Each season's first three: the champion's trophy between the silver and the
  bronze medal, on blocks of marble with gold veins (white by day, black in the dark), laid out second, first, third (it is a picture,
  so it does not mirror in Hebrew). Names are on the blocks, or under them on a phone. Old
  seasons with only a champion or only the first two on record hide the missing medals.
  Used for seasons only; the home page's legends table is the full medal table.
- **The pictures** are rendered in 3D; their sources and how to make another medal are in
  [art/README.md](art/README.md).
- **Logo.** The trophy in a winner's laurel wreath, a star above it, in the gold relief of the
  medals. No temple or other sign of worship: it is a hall of fame (the owner, 2026-12-25). It stands beside the brand in the header and is the app icon. A browser tab shows a
  simpler flat drawing of it, since the fine lines run together at 16 pixels, with no ground and in the gold of
  the browser's look; the tab's title is the site's name alone. Rendered by
  `art/logo.py`; `node scripts/brand.ts` writes the icons and the favicon.
- **Link card.** What a chat shows for the site's address: `public/icons/card.jpg`, 1200 x 630,
  the opening picture with the name. No tagline, here or on the site (the owner, 2026-12-27).
- **Brand facts.** The name and the description a chat shows are in `brand.json`, the colours in the tokens, the
  address in `package.json`. The build writes the page's title, description and link tags from
  them, and `node scripts/brand.ts` draws the icons, the manifest and the link card. The
  drawings are committed; a unit test fails when one no longer matches what it was drawn from.
- **Four rooms.** The header leads to four rooms, each with one question. _Home_: who holds the
  trophies now, and everyone who ever did. _Seasons_: what happened, the champions of one
  competition and how each season ended. _Players_: who is who, every medal, and under them the ways to set
  players against each other (head to head, the rank lines, the quiz). _Records_: what the league is proud of.
  A season's page keeps Seasons lit; a player's, a duel's, the rank lines' and the quiz's keep
  Players lit (`roomOf` in `src/domain/routes.ts`). Nothing is shown in two rooms.
- **The rooms on a phone** are a bar at the bottom, by the thumb, that stays while the page scrolls
  (`--rooms` is its height, and whatever sticks to the bottom sits above it). Each has a sign from
  the site's own world: a home, a calendar with the final marked, a person on a medal,
  the cup. The room the reader is in has its sign filled, in gold. A wide screen keeps the words alone, in
  the header.
- **Menu.** The end of the header holds two things, with a thin line between them: the competitions counted, and the
  person (the owner, 2026-12-29). A visitor finds the sign of a person, and whoever is signed in their own medal
  in the same place, with their name beside it on a wide screen. It opens a short menu of what is the person's own, each line
  with its sign (the owner, 2026-12-29): at its head who they are, their medal and name, which leads to My medal, or for a visitor
  signing in, as a button; then Settings; the admin area for an admin (`src/admin/role.ts`); and signing out last and apart.
  It is a small list under its button, on a phone too. What it shows is only a hint; the server asks who it is at every request.
- **Competitions counted.** On every page: two sliders and how many are counted, and where there is room
  the word after the number (“3 competitions”). It opens their window (the owner, 2026-12-29).
- **The guide** (`#/how-to-use`, led to from the settings; the owner, 2026-12-29), and no written page beside it: a tour over the home page itself,
  in five steps: who holds the trophy, the seasons, the players, the records and the competitions counted. Each lights one real control and
  says in a sentence what it is for; the last opens their window. It opens by itself once on a device, the
  first time it is at home, and can be left at any step.
- **Settings** (`#/settings`) is what each person sets for themselves: _Display_, the language, each by its own name, the look and the
  colour; _The site_, the ways to the guide, About and privacy (the owner, 2026-12-29); _Account_, which player it is, that an account unused for 8 years is deleted, and last of all deleting it. The account is there only
  for whoever is signed in. **About** is about the site alone: what it holds, all the data as
  a file, the credits the fonts and drawings require, with their full texts in
  `public/licenses.txt`, and its version. The foot of every page has the
  version, which leads there, and a link to the privacy page; the settings and About have a line to it instead, so it is on a page once. That page is one for all the owner's sites (`src/ui/privacyPage.ts`); the site has no text of its own on
  privacy, so the two cannot disagree. The same link is beside every sign-in.
- **A card first, then the page.** Pressing a player or a season in the middle of something else
  (a table, a podium, a record, a trophy on the shelf) opens a card over the page, not another
  page (`src/peek/`): who the player is, how they did in the season one is looking at and what
  they won; or how the season ended, with the player whose page it is marked. The card has no
  title row: a player's is a medal, a name and three figures in equal columns, centred, 400 px wide. It has
  one button, to the full page. It is a sheet on a phone and a window on a wide screen, and the phone's
  back closes it. The rooms' own lists, Seasons and Players, open the page at once, since that is
  what one came to them for. So do the ways to set players against each other.
- **The way back.** A page reached from the middle of another one says so in a line above it, "Back
  to Champions League 25/26", and returns to the very place, also after a walk along the seasons. A player
  reached from the list, or by the address, has the way to the list there: "Back to Players".
- **The Seasons room.** The years of a competition, each with its champion, beside the one that is
  chosen: its podium, the year between arrows to the ones beside it, and the final table with all that stands
  behind it, with no other page to open (the owner, 2026-12-29). The arrow keys and a swipe on the season do what the arrows do.
  The years are a column at the side where reading ends, so in Hebrew at the left (the owner, 2026-12-25), and stay in sight while the table is read.
  Under 1000px they are a strip over the podium that a finger moves, the newest at the right and in sight.
  Time runs from left to right in both languages, as in the lines of the seasons and as the
  digits of a year do: the earlier one is on the left.
- **The opening picture.** A mouse over a trophy turns it once round and the lines beside it name
  its holder; a press opens the season. A finger does the first with one tap and the second with
  another. Dragged aside, it turns. Nothing dims. A light passes over the trophies once as the page
  opens, which says that they are not only a picture. Their outlines (`src/assets/art/mask/`) are
  rendered with it. Each picture of a turn is the part around the trophy, drawn with the whole
  scene in place (`src/domain/heroSpots.json`) and melting into the still; it is fetched when the
  trophy is first pointed at.
- **Actions.** A table has one button, Share: send it as a picture, or save it as a picture or a
  spreadsheet. What stands behind a season's table, the proof and the reveal of the podium, comes
  quietly after it. A proof screenshot shows a fine turning gold arc until it has loaded, and a
  short line if it fails.
- **Readable by everyone.** Every screen passes axe-core in the browser test, by day and in the dark. A
  filled button is a deeper gold (`--fill`) than the lines, so that its words can be read.
- **What can be pressed.** Said in two ways, both in `src/styles/interaction.css`. A line that
  opens something (tables, records, seasons, rivals) ends in a
  small gold arrow; under the pointer a soft light follows along it. A trophy or a medal has no
  arrow, which would clutter the shelf: it turns toward the pointer and catches the light where
  the pointer is, and the line above the shelf says that pressing opens the season. On the
  podium the trophy and the name are one: either lights both. Among the team names the one
  under the pointer stays lit and the rest step back. With
  reduced motion there is light and no movement.
- **On a phone.** Whatever is pressed answers at once: a line is washed in gold, a trophy sinks
  and shines, everything else dims, and all of it ends with the press, so every `:hover` is only for
  screens with a pointer (a test checks). What can be pressed is at least 44px high. Windows are
  sheets from the bottom, and the page behind them does not scroll; a press outside closes one if it began there. Nothing is said
  only in a tooltip. A finger that rests on a trophy, a line or a button opens nothing of the phone's
  own (`src/hooks/useLongPress.ts`); a proof can still be saved that way, and text copied.
- **To the top.** The site's name and the room one is in lead to the top of the page when pressed
  on it.
- **A trophy that turns.** On the home page each reigning champion's trophy turns under a finger or
  a mouse that drags it aside, and comes back to rest; a press still opens the season. Each turns
  once by itself when it first comes into view, which says that it can. The salver, whose back is
  plain, only swings. The turn is drawn in advance (`art/spins.py`, `public/spins/`) and fetched only
  then, some 250 KB a trophy.
- **Restraint.** Each page shows one thing at a time, behind tabs that are in its address: the
  seasons of one competition, a chapter of the records, a player's trophies, seasons or rivals. A
  player's seasons show eight until asked for all.
- **Motion.** Quiet, and only to guide the eye: the opening picture fades in, each section
  rises a few pixels as it scrolls into view, and the rank lines draw themselves. All of it is
  off with reduced motion.
- **Footer.** One line: the name, since when, and the version, which opens the page about the site.

Layout follows the reading direction through logical CSS properties. Charts are the
exception: time runs left to right in both languages, as on any chart. The home page's opening picture mirrors in
English, so the title always has the quiet side.

## 3. Rank lines

The chart at `#/lines`, and the one of a player in one competition, show one competition at a
time:

- x: the competition's seasons in time order, oldest on the left, in both languages.
- y: final rank, first at the top. The axis ends at the largest field of that competition.
- A line joins seasons in a row as a smooth curve (level at every season). A season the
  player missed leaves a gap, bridged by a faint dashed curve.
- Champion seasons are gold dots in the player's colour.
- **Zoom** on the time axis: the − / + / all-seasons buttons, Ctrl (or ⌘) with the wheel, a
  trackpad or two-finger pinch, and a double click. The view keeps the point under the
  pointer (or between the fingers) in place, never shows fewer than three seasons, and pans
  by dragging once zoomed. Vertical swipes still scroll the page. A drag never counts as a
  click on a dot. The logic is in `src/charts/zoom.ts` and `gesture.ts`, tested on its own.
- Hovering a line or a name picks out that line and fades the rest. Names can be chosen
  together to compare several lines; each stays lit until chosen again, and "All" clears
  them. On
  a mouse a dot opens its season. A finger slides along the chart, and the nearest result of the
  lines that stand out follows it, in words and
  with a link to its season, on a line under the chart that hides none of it; a tap does the same.
- The lines draw in when the chart scrolls into view, dots follow. With reduced motion they
  appear at once.
- A visually hidden table carries the same data for screen readers.

## 4. Statistics

Points are compared only within one competition: each has a different number of game weeks.
Across competitions the site uses titles, podiums and per-competition averages.

- **Medal table**: titles, then seconds, then thirds, then fewer seasons.
- **Average**: only seasons with known points.
- **Title streak**: champions of one competition in consecutive seasons.
- **Biggest win**: largest gap between first and second, as a percentage of second's points,
  so it compares across competitions.
- Seasons whose points were lost keep their order, medals and appearances, and are left out
  of everything based on points.
- **Which competitions count.** The records page and the home page's legends share one
  choice, made once at the head of the site and remembered on the device (the owner, 2026-12-29); the pages themselves
  have no filter. By default the Israeli league is left out (a full-year season). A player's own page and
  the Players room count all four, and say so. Every competition may be turned off, and then the
  page shows only a button that opens their window. That window
  has a whole line for each, with its trophy, a switch and a word
  that says if it counts, and a way back to the default.
- **Records of the rest of the league**, so the page tells more than the leader's story:
  - _Eternal runner-up_: most second places (fewer seasons first on a tie).
  - _Biggest leap_: most places gained between a player's two consecutive seasons of one
    competition, at least two (on a tie, the one that lands higher, then the later).
  - _Greatest rivalry_: of the pairs that met in at least half as many seasons as the most
    frequent pair, the most even record, then the most meetings. Shown from the side that
    leads.
  - _Eternal bronze_: most third places.
  - _Heartbreak_: the title lost by the fewest points, named with its champion.
  - _Best season without the title_: the most points above the season's average by
    someone who did not win it (seasons of at least three scored players).
  - _Above the champion_: most seasons finishing above the reigning champion of that
    competition (fewer seasons first on a tie).
  - _Steadiest_: the smallest spread of places relative to the field, over at least five
    seasons; shown as the spread in places.
  - _Current form_: the best average place over the last four seasons, at least three
    played. Within a year the club seasons (May) come before the summer tournaments.
  - _The long wait_: most seasons played before a first title (the later on a tie).
  - _Loyal to the name_: the same team name for the most seasons, at least two.
- **Milestones** (`src/domain/milestones.ts`): what a season was to someone who did not win it.
  They stand under the name in the final table, in the player's seasons, and under the trophies in
  the cabinet. All competitions count, in the order they ended.
  - A player's _level_ in a season is their points as a percentage above or below the season's
    average. It is measured against the average and not against the champion, since one runaway
    winner would seem to set everyone else back; and as a percentage, since points differ from
    year to year. Seasons of fewer than four players, or with points missing, have no levels.
  - _Jump of the season_: the greatest rise from the average of a player's earlier levels, at least
    3 points of percentage. One a season at most. The champion has the trophy already, and praise for
    the last place would read as mockery, so neither gets it.
  - _Personal best_: a level above all of one's earlier ones, from the third such season on; not
    for the last place.
  - _Back after n years_: three years or more since the season before.
  - _Season no. 5, 10, 20, 30…_: of all the competitions together.
- **Records from the milestones**: the latest jump, the biggest one, the most jumps, the most
  personal bests, the longest time away, and _Every point counts_: the fewest points between two
  neighbours in a table, the title aside (the later on a tie). Where a tie is not broken, all who
  share the record are named.
- **The records page** has no record larger than another: plaques of one size, a chapter at a
  time (`src/screens/records/chapters.ts`), opening with progress and ending with the podium, so
  that it is about the whole league and not whoever wins most (the owner, 2026-12-26). A test holds
  it to that: no player has a third of the records. On a phone a plaque lies down. A record nobody
  holds is left out.
- **Head to head**, on each player's page: for every rival they shared a ranked season
  with, the seasons above and below, as "above - below" and a hairline split in gold from
  the reading start. All competitions count, as on the rest of the player's page.
- **Where a record leads.** Titles, podiums and seasons played open the player. A streak opens
  the player on that competition. A jump, a comeback, a close fight and the biggest win
  open the season, and name the runner-up they were won against. The leap opens its season;
  the runner-up and the rivalry open the player.

### To play with

- **Duel** (`src/domain/duel.ts`). Two players over every season in which both have a known
  place, all competitions included. The winner of a season is whoever finished higher. The
  biggest win is in points, only from seasons whose points were kept; a streak runs over shared
  seasons in the order they ended (`src/domain/timeline.ts`). The list of seasons says each
  one's place and nothing more; the points are on the season's page. Choosing the rival's name for
  one's own side swaps the two.
- **Whose team is it?** (`src/domain/quiz.ts`). Ten team names, four players each. A name used
  by two players, or that contains its owner's name, is never asked; a player is the answer at
  most twice a round, so it is not all about whoever played most. The best score stays on the device.
- **History of the medal table** (`src/domain/medalHistory.ts`). The table as it stood after each
  season of the chosen competitions, 1.1 seconds a season, rows sliding to their new place and
  the season's champion lit. Whoever has yet to play is dimmed at the end. The last step is
  exactly today's table. The table on the
  page is always today's; under it a card with a play button, "How did we get here?", shows the
  film over the whole screen, with the season's year and champion over the table. It plays at once,
  stops at any season along its line, and nothing in it is a link.
- **The ceremony** (`src/hooks/usePodiumReveal.ts`). The first time a device opens a season that
  is new to it, the podium is uncovered third, second and, after a pause, first; the table and
  the champion's name in the list of years wait until it ends. For a device with nothing saved only the season entered last is new. A press or
  a key ends it, reduced motion skips it, and seasons with fewer than three on record have none.
- **Bragging card** (`src/export/bragCard.ts`). 1080 x 1350: the medal, the name, every trophy
  (place medals for whoever has no title), the places won, and the best record held over all
  competitions. Records nobody would show off are left out, and before a first podium the card
  counts seasons, best place and names.

## 5. Addresses

- Home: `#/`.
- Seasons: `#/seasons`, `#/seasons/<competition>`, or `#/seasons/<competition>/<id>` open on that year. `#/season/<id>` is the same
  screen for a season opened from elsewhere, with the way back there.
- Players: `#/players`; a player is `#/player/<id>`, open on `/trophies` (the seasons while there is
  no podium yet), `/seasons`, `/rivals` or the seasons of
  one competition (`#/player/4/ucl`); `#/duel/<id>/<id>`, `#/lines` or `#/lines/<competition>`,
  `#/quiz`.
- Records: `#/records`, or `#/records/<chapter>`. `#/stats` (the old statistics address) opens it.
- From the menu and the settings: `#/about` (which `#/privacy`, an old address, opens), `#/how-to-use`, `#/my-medal`, `#/settings`, `#/admin` (with `/new`, `/players` or a
  season's id to edit it). `#/signed-in/<code>` is where a sign-in comes back to, and
  `#/join/<id>/<code>` a personal link, `#/join/group/<code>` the one for everyone.

The site's first address (GitHub Pages) sends every link on with its `#/…`, and a device that
keeps an offline copy from there is moved on its next visit with a connection.

Unknown addresses show home and are rewritten. A tab writes itself into the address in place, so
back leaves the page rather than walking through its tabs. A card opened over a page is a history entry of its own at the page's address; going on to the full page
takes that entry's place, so back returns to the page and not to the card.

Back and forward return to the place on the page where the reader left it: each history
entry gets an id in its state, and the scroll position is kept per id for the tab. A new page
opens at the top. The entry also
holds the page the reader came from, for the way back; a walk along the seasons is a change of tab, and stays one entry.

## 6. Downloads

- **Share image**: a 1080-pixel-wide PNG drawn on a canvas in the site's look, in the page's
  language and direction: title, every row with its rank ring, the player's medal, team and coach, points, gap
  to first and a bar against the leader. On phones that can share files, "Share" opens the
  system share sheet.
- **A spreadsheet** (`.xlsx`): made on the device with no library (`src/export/xlsx.ts`): right to
  left in Hebrew, headings that stay in sight, and text written as text, so no name becomes a formula.
- **All the data**: in About, as a spreadsheet (every result, and the medal table) and as JSON (the
  same results, people by name). The file is named after the site and the day.

## 7. Where the results come from

The server holds the league, and the site shows it from three places in turn
(`src/league/store.ts`): the copy saved on the device, or the one built into the site when that
is newer; then the server's, as soon as it answers. So the site opens at once, works with no
connection, and shows a new result with no release. There is no sign of loading and no message
when the server is down: the page is right as of the last visit. It asks again whenever the
reader comes back to it. The address of a season newer than the copy on the device waits up to 4
seconds for the server, and opens home if it does not know it either.

Every change raises the league's `revision`, so a device that has the latest gets a bare "not
modified". An answer older than
the copy built into the site is ignored: the server is then about to be brought up to the release.
A medal this copy of the site does not have yet shows as the player's initial.

### Entering results

- **Who.** Admins alone, by the account codes in `ADMIN_USERS`; visitors have no accounts. The
  screens behind the sign-in are a file of their own, loaded only when opened.
- **A season** is entered whole (`shared/seasonDoc.ts`): competition, year, an optional name, the
  results and the screenshots. Every player has a line, and an empty line did not play. Places
  follow the points as they are typed; a tie keeps the order it was given by hand. When the points
  were lost only the places are asked for.
- **What is typed is kept on the device** at every key, one draft per season, since a phone may
  close the page while its owner looks up a result. A draft of a season that was changed
  meanwhile cannot be published, only started over. Starting over deletes what was typed, so it
  asks first (the owner, 2026-12-29).
- **A preview** with the site's own podium and table comes before every publish.
- **Publishing** checks the season with the whole league on the server, by the rules of
  `shared/parse.ts`, and only over the revision it was made on: two admins at once get one change
  and one "changed meanwhile". A new season gets the next id, never one used before.
- **The lock** (`shared/lock.ts`, enforced by the server). A new season is open for corrections for
  14 days and then locks for good; the seasons the league came with are locked from the start. A
  locked season is never opened. What can be corrected in it (`shared/correction.ts`) is one value
  at a time, of those on record: the points, team or coach of one player. New points move the
  places by themselves. Each correction takes signing in with Google again, up to ten minutes
  before, and shows exactly what will change before it is made. It can be taken back for a day, and
  that is final. The log says what changed, value by value, and the code of the account that changed it;
  nobody types a reason.
- **The log** keeps each change with the season before and after it, for a year or the last
  thousand. A change can be undone while its season is open (or as above) and still as it left it; undoing is a change
  too, and can be undone.
- **Screenshots** are shrunk on the device to 1800 pixels at most and under 500 KB, as JPEG, up to
  ten a season. One that no season and no change in the log holds is deleted after a day.

### The site as a whole

The admin's page (`src/screens/admin/AdminHome.tsx`) follows the order of all the owner's sites
(`SERVER.md` in `project-template`, "The admin's page"): what the league needs, then these.

- **The site in numbers**: accounts, connected players and seasons open for corrections. Totals only,
  never a name.
- **A message to everyone** (`shared/site.ts`): one line of up to 120 characters under the header, in Hebrew and, if
  wanted, in English, for a day, 3, 7 or 30. It goes by itself, and can be taken down sooner. The
  site asks for it on opening and on coming back to it; with no answer nothing is shown.
- **Health**: the versions of the site and of the server and when each was published, how much of the
  free database is used, and the server's failures: where, what kind, how many times and when last. One not seen for 90 days is deleted.
- **Errors on devices** (`shared/errorReport.ts`, `src/report/`): an error of the site's own code, whether a whole
  screen fell or not, is told to the server once per device and version, up to 20 different ones. Errors of
  the network, an extension, a page the browser translated or a browser too old are not sent. The
  same error is one row with a count, for 90 days; under Health the admin reads them and marks one
  as dealt with, and it comes back if met again. It is maintenance and not following, so it does
  not depend on the browser's "do not track" (the owner, 2026-12-26).
- **Visits** (`shared/usage.ts`): a device counts once a day that it came, and that it was signed in.
  An admin's and those of a browser that asks not to be followed are not counted. The page shows sums of a week and of a
  month; a day's sums are kept 400 days.
- **The log** has a line for each of these acts too, and for what is done to players: added, deleted, a personal
  link made, an account connected or disconnected, managing given or ended, and the link for everyone made or
  cancelled. It says what and when, and nothing of who did it or to whom; admins alone read it, and there is
  nothing to undo in it (the owner, 2026-12-28).
- **Stopping sign-in** is folded away in red, and asks first. Nobody but an admin can sign in until it is
  allowed again; whoever is signed in goes on.
- **Once a day** (`daily.yml`) the site is checked for failures of the server not told of before, and for
  passing 50% or 80% of what Cloudflare gives for free: the database, and the day's requests, rows read
  and rows written, of the whole account; and for 100 requests in a day refused for passing a limit of
  the server's own, which may be abuse. Each opens one issue. The issues are public, so they hold
  fixed words and numbers alone; what failed is on the admin's page.

### Players, their medals and colours

- **A new player** is added at `#/admin/players`: a nickname in both languages and a free medal. Their
  colour is the first one nobody has. From then on they have a line in every season being entered.
  Up to 40 players. One with no result can be deleted, for good, by an admin alone; one with a result is part of the league's
  history and cannot. Names are not changed on the site.
- **The link for everyone** (`#/join/group/<code>`) is sent once, to the group. Whoever opens it signs
  in with Google and says which player they are, of those nobody is yet. It works for a week, for
  any number of people; a new one replaces it, and it can be cancelled. Whoever chose a wrong name
  is disconnected from the list and chooses again. Disconnecting, like deleting a player, asks first.
- **A personal link** (`#/join/<id>/<code>`) is for one player. It works once, for a week, and a new one
  replaces it. Opening it is not enough: the player signs in and confirms it is them, so whoever
  sends it can look at it first.
- One account is one player, and one player one account. The admin needs no link: at `#/my-medal`
  they say which player they are.
- **What a connected player can do** is change their own medal and colour (`#/my-medal`), to ones
  nobody else has; the change shows for everyone at once. Nothing else is theirs to change. The way
  there is in the menu.
- **The colours** are a closed list (`shared/medals.ts`), any two of them told apart on both pages, so
  two lines of a chart never look the same. The colour is the medal's enamel, the line and the dot. The enamel is
  deeper than the line, so the gallery shows both: the medal in each colour, over its line.
- **Deleting an account** follows the one procedure of all the owner's sites
  ([project-template#5](https://github.com/matan0810/project-template/issues/5)): the last line of the
  settings, in red, a window that opens on Cancel, and a word to type. The window says what goes and what stays. It says "nothing
  was deleted" only when the server said so.
- **Nobody is hidden.** Whoever is disconnected, or deletes their account, stays in the league's history in
  sight, by their nickname; a player with no result who is deleted is gone at once.
- **A manager** is a connected player whom an admin named. A manager does everything on the players'
  page: adds players, sends and cancels links, gives medals and colours to whoever does not sign
  in, and disconnects accounts. Never the results, the log, deleting a player or naming managers, and never
  disconnecting an admin or another manager. Disconnecting a manager, or their account's
  deletion, ends it.

## 8. Offline copy

`public/sw.js` saves the page, its script, its stylesheet and every font and picture they name,
so screens not yet opened are complete offline too. Players' medals and proof screenshots are saved
the first time they are seen. A new release fetches only the files that
changed. The page comes from the network when it answers within 2.5 seconds, so a release shows on
the next visit, and from the saved copy otherwise. Proof screenshots are saved the first time
they are opened. A page is saved only if it really is the site, so a host error page never
replaces it. Cache lookups ignore `Vary`: a module script asks with an `Origin` header the
saved copy was not fetched with, and the saved files never change.
