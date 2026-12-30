# Changelog

All changes a visitor or the owner would notice are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and versions follow
[Semantic Versioning](https://semver.org/): fixes and new results are patch, features are
minor, breaking changes are major.

Versions before 3.0.0 were never numbered at the time. They were reconstructed from the git
history: each one is a state of `master` that was published to the live site (a deploy on the
old `gh-pages` branch), dated by that deploy.

## [Unreleased]

## [3.19.3] - 2026-12-30

### Changed

- About has a line to privacy, and on it and on the settings the foot of the page no longer repeats it.

### Fixed

- A screen whose code did not come because the connection dropped is asked for again by itself, and opens on the next visit to it with no refresh.

### Security

- A tool of the build is updated past a known advisory (`minimatch`). It is not part of the site.

## [3.19.2] - 2026-12-29

### Changed

- The person's menu is short and in order: who it is, with their medal, at its head, then the settings, the admin's page and signing out, each with its sign. The guide, About and privacy are together in the settings.

## [3.19.1] - 2026-12-29

### Changed

- The seasons are one screen: the final table, the sharing, the proof and the reveal of the podium are right under the podium, with no button to press first. Links to a season open there as before, and going back after a walk along the seasons leads at once to where it began.
- The head of the page says “3 competitions”, the number before the word.

## [3.19.0] - 2026-12-29

### Added

- A guide to the site: five short steps that light the real buttons and say what each is for. It opens by itself once, and again from the menu.

### Changed

- The competitions counted in the legends table and in the records are chosen once, from the head of every page, where it says how many count, and no longer on each page. What was chosen before is kept.
- The end of the header is in order: the competitions counted, and the person. For a visitor the person opens the menu, with signing in first in it. Whoever is signed in has their medal in the same place; on a phone it stands without their name.
- Starting a season over in the editor asks first, since it deletes what was typed.

### Fixed

- When signing in is refused or the server fails, one comes back to the site, which says so, and no longer stays on a page of code.
- Undoing a change can no longer write over a change that another admin made at that very moment.
- The lines chart: a zoom made with two fingers stays when one of them is lifted before the other, a season that arrives while the chart is open has its place in it, and a player picked from another competition no longer dims all the lines.
- The settings no longer fail for whoever is signed in when the connection is lost, or in a page left open over a release: the part of the account says so, and the rest works.
- A name in a table, pressed with Ctrl or ⌘, opens in another tab alone, and no card opens over the page.
- A trophy that was turned by hand still opens with the keyboard.
- A window closes by a press outside it only when the press began there, so choosing text inside loses nothing that was typed.
- The share menu and a player's menu work with the arrow keys, and the focus goes back to their button.
- Naming a manager is asked like every other question, with Cancel in focus.
- After a window of the admin's page, or the film of the medal table, is closed, the keyboard goes on from the button that opened it.
- Naming a manager who is one already adds no line to the admins' log.
- On a slow connection a new version is always saved for the next visit.
- A link to the podium of a season that was just added opens on it also on a device that has yet to hear of that season, and no longer on the season before it.
- A season that was begun on the device and saved only in part no longer keeps the season editor from opening.
- The longest wait for a title counts the seasons of one year in the order they are in everywhere else. The figure changes, from 5 to 4, only when both the Champions League and the Israeli league are counted.

## [3.18.1] - 2026-12-28

### Changed

- The admins' log says what was done to players and to the site, and when, and no longer who did it or to which player, in its older lines too. Beside a change of results it shows the code of the account that made it.

### Security

- Limits on requests are counted by Cloudflare in memory, for a minute, and no longer in the database, which keeps no hash of any address.

## [3.18.0] - 2026-12-27

### Changed

- The site has a new name: היכל התהילה, and Hall of Fame in English, wherever the old one, הפנתיאון, stood. The address is the same.
- The table of all the players on the home page is called האגדות, The legends.

### Removed

- The line under the site's name, about eternal glory, from the home page, the link card and the bragging card.

## [3.17.1] - 2026-12-27

### Changed

- The language is chosen in the settings, with the look and the colour, and no longer in the menu.

## [3.17.0] - 2026-12-27

### Added

- The daily check also tells the owner when a hundred requests in a day were refused for passing a limit, which may be abuse. A sum alone, with nothing about who.
- The log also has what was done to players: added, deleted, connected, disconnected, links made or cancelled, and who manages them.

### Changed

- Disconnecting a player's account, and deleting a player who never played, ask first. The second is now called deleting and not removing, since it is for good, and only an admin can do it.

### Security

- Signing in refuses a request with a field it does not know, as every other address does.

## [3.16.0] - 2026-12-26

### Added

- A message to everyone: the admin writes one line, in Hebrew and if wanted in English, and it stands at the top of the site for a day, 3, 7 or 30.
- The admin's page shows the site in numbers (totals only) and its health: the versions of the site and the server, how full the database is, and the server's failures.
- The admin can stop signing in if something goes wrong. Whoever is signed in goes on, and an admin always comes in.
- Once a day the site checks itself for new failures and for how close it is to what is free, and tells the owner on GitHub, in numbers only.
- An error the site meets on someone's device reaches the admin's page: what failed, where in the code, and the kind of browser, with nothing about who. Kept 90 days.
- The admin sees how many visits there were in a week and in a month, and how many of them signed in. Sums alone, with nothing about who; a browser that asks not to be followed is not counted.

### Changed

- The language and signing out are in the menu, one press away from any page, and no longer in the settings.
- An account is deleted after 8 years without use, not 24 months, and never an admin's. The settings say so.
- The log of changes opens by a button, and also has what was done to the site itself.
- Adding a player asks for a nickname, not a name.
- What the site saves on a device has new names, like the owner's other sites. What was saved before is not carried over: the look, the colour and the language are chosen again, and whoever was signed in signs in again.

### Security

- The issue that says the site is down is public, and no longer holds addresses: which of the two did not answer, and its status number.

## [3.15.0] - 2026-12-26

### Added

- Milestones, for everyone and not only for winners: the jump of the season, a personal best, a return after years away, and the 5th, 10th and 20th season. They are in the final table and on the player's page.
- New records: the biggest jump, most jumps, most personal bests, the comeback, and the closest fight in the table that was not for the title.

### Changed

- The records page is designed anew: plaques of one size, opening with progress, with no giant record at the top.
- A record that is shared names everyone who holds it.

### Fixed

- On the smallest phones a player's figures, a champion's competition and the names of a duel were cut by the screen's edge.
- A screen that fails says so and leads home, instead of leaving a blank page.

### Removed

- The records of most podiums (the medal table has it), best average (newer seasons score more, so it misled) and closest title (the same season as the heartbreak).

## [3.14.0] - 2026-12-26

### Added

- The trophies in the opening picture turn too: under a mouse, with a tap, or dragged aside. The others no longer dim.
- All the league's data can be downloaded from About, as a spreadsheet and as JSON.
- A player's page has a way back to the list of players, and a season's to the seasons.
- In Seasons the years can be turned one at a time: arrows beside the button, the arrow keys, or a swipe on the podium.
- The champion stands out softly in a season's final table, in gold.
- Once a week the site and its server are checked, and the owner is told if they do not answer.

### Changed

- The Seasons room shows the years beside the podium of the one that is chosen, instead of a long list.
- Tables are saved as a real spreadsheet (`.xlsx`), right to left in Hebrew, instead of CSV.
- The filled buttons are a deeper gold, so that their words are easier to read.
- The years beside a season are buttons, and run from left to right like the years themselves: the earlier season is on the left. The arrow keys and the swipe follow.
- The card of a player is narrower and centred: the medal, the name and three equal figures. Whoever has no medal yet is shown their best place. A season's card follows it.
- The browser tab says only the site's name, and its icon has no ground, in a gold that suits a light tab or a dark one. "Fantasy League" is at the foot of the site.
- The link to the privacy page is at the foot of every page, as well as beside the sign-in.
- Deleting the account says that the name, the results and the medal stay in the league's archive.

### Fixed

- A menu near the end of the screen, such as Share on the home page, opens upwards instead of out of sight.
- A link pressed in the very moment the site opens is followed, instead of leaving the first screen in place.
- A trophy caught while it was still turning dragged its link away instead of turning.

## [3.13.0] - 2026-12-25

### Added

- Pressing a player or a season inside a page opens a card over it, with a button to the full page. Closing it, or the phone's back, stays in place.
- A page reached from another one says "Back to…" above it, and returns to the very place.
- Each trophy in the opening picture can be pressed, and says who holds it. A light passes over them as the page opens.
- The reigning champions' trophies on the home page turn when dragged aside.
- The site's colour can be gold, blue, green or burgundy, in the settings, by day and in the dark.
- On phones a swipe turns from one season to the next.
- A link to the privacy page beside the sign-in with Google and at the foot of About.

### Changed

- A season's page shows its year between the years beside it, the earlier one first. "All seasons" is gone: the Seasons room leads there.
- Whoever is signed in sees their name beside their medal at the top.
- The app icon and the browser tab's stand on ivory instead of black.
- Privacy is explained on one page, shared by all the owner's sites, and no longer in a second text on this one. The old address leads to About.
- Deleting the account is red, opens on Cancel, says exactly what goes and what stays, and says so when it is done or did not work.

## [3.12.0] - 2026-12-25

### Changed

- The logo is the trophy in a laurel wreath, in the header, the app icon and the browser tab. The sign of Home is a house.
- The site's name in English is Pantheon.
- "Sign in" is in the header. Whoever is signed in sees their own medal there, and it opens the menu.
- The menu is a small list, as wide as its words.
- The history of the medal table is a short film: a play button under the table, "How did we get here?", opens it over the whole screen. The table itself stays as it is today.
- Pressing the site's name, or the room one is in, goes back to the top of the page.
- On phones a finger that rests on a trophy or a button no longer opens the phone's menu of links and pictures. Proof screenshots can still be saved that way.
- The privacy note opens over the page, from the foot of About, instead of on a page of its own.

### Fixed

- On narrow tablets and small phones held sideways the bar at the bottom had no height.

## [3.11.0] - 2026-12-25

### Changed

- On phones the four rooms are a bar at the bottom, by the thumb, each with its own sign: a temple, a calendar, a person on a medal and a cup.
- On phones everything answers the moment it is pressed, and nothing stays lit after a tap.
- On phones a finger slides along the rank lines, and the nearest season follows it. Before, it had to land on a dot.
- On phones windows rise from the bottom, near the thumb, and the page behind them stays still.
- Small links and buttons are easier to hit, and what was said only under a mouse is said in words.
- The admin area is called מסך אדמין in Hebrew, everywhere it is named.
- A small Settings page holds the look, the language and the account: which player it is, signing out, and last of all deleting it, which now asks for a word to be typed. The menu is pages alone, About is about the site alone, and My medal and the admin area no longer carry the account.
- Each colour to choose is shown as the medal will look in it, with a stripe of the line it draws in the charts.

### Added

- Cancel, next to Save, when choosing a medal and a colour.

### Fixed

- A line picked out in the rank lines no longer draws itself again from the start.
- On phones, the page no longer shows through the row of links at the top.

## [3.10.1] - 2026-12-25

### Changed

- Choosing a medal and a colour is in two tabs, with the medal as it will look above them.
- Many more colours to choose from, in the order of the rainbow, and still any two are told apart.

### Fixed

- Choosing a medal for a player from the players' list shows the medals in rows again, not one under the other.

## [3.10.0] - 2026-12-25

### Added

- Players choose their colour too, next to their medal: it is the medal's enamel and their line in the charts. Only colours nobody has are offered, and any two are easy to tell apart.
- One link for the whole group: the admin sends it once, and each person signs in and says which player they are. It works for a week and can be cancelled.
- The admin can name a player to manage the players: to add them, send links, change medals and colours, and disconnect accounts. Results stay with the admin alone.

### Changed

- Colours for new players are deeper and further apart from each other.

### Fixed

- The check after a server deploy looks at the server's address, not at the first address in the deploy's log.

## [3.9.0] - 2026-12-24

### Changed

- The site has an address of its own: https://pantheon.mey-apps.workers.dev. The old one sends everyone on, every link to the same screen. Whoever signed in signs in once more, choices such as the dark look start over, and an icon on the home screen is best added again from the new address.

### Security

- Saved choices, signing in and the offline copy no longer share a place in the browser with the owner's other sites, and no other page can show the site inside a frame.

## [3.8.0] - 2026-12-24

### Changed

- The menu shows each person only their own pages: Admin to an admin, My medal to whoever signed in on the device. Visitors see neither, and players sign in from About.
- My medal is clear about what is missing: an account that is not a player yet is told what to open, and the owner simply says which player they are, with no link to themselves.
- Choosing a player in Head to head opens everyone's medals instead of the browser's plain list, and choosing a competition on a player's page opens in place.
- Head to head is calmer: one line a season with each player's place, the latest six first, and the rest a press away.
- In the light look, the gold, silver and bronze discs are deeper and warmer.
- The line above the records and under the medal table names the competitions that are counted, instead of the one that is not.

## [3.7.1] - 2026-12-24

### Fixed

- A new version of the site no longer deletes the offline copies of the other sites at the same address.

## [3.7.0] - 2026-12-24

### Added

- A light look, ivory marble in daylight, which is now what everyone sees first. The trophies, medals and podiums were photographed again for it, on white marble. The dark look is one press away, in the menu, and the site remembers the choice.
- A gallery of 47 medals, and players can choose theirs: with a personal link from the admin, a player signs in with Google and changes their own medal whenever they like. Nobody else's, and never the results. Their colour stays with them on any medal.
- New players are added from the admin area, with a name and a medal, and appear at once in every list and in the season being entered.
- A Players page: everyone by their medal and titles, and from it head to head, the rank lines and the quiz.
- An About page, from the menu: what the site holds, the whole archive as one file, privacy, credits and the version.

### Changed

- The site is arranged anew, in four rooms with one question each: Home (who holds the trophies), Seasons (what happened), Players (who is who) and Records (who is the most). Nothing is repeated between them, and there are far fewer buttons.
- Seasons opens as a list of champions, one line a season. A season's page has a way back to the list and to the seasons beside it, instead of the rows of competitions and years.
- A player's page shows one thing at a time: the trophy cabinet, the seasons with every team name, or the rivals.
- Records show one chapter at a time, and one line says which competitions are counted, here and on the home page.
- Every table has one Share button: send a picture, or save it as a picture or a spreadsheet.
- The header has one menu button for everything that is not the league: the look, the language, a player's medal, the admin area and About. The foot of the page is one line.

### Fixed

- On a phone, the trophy at the top of the records is no longer cut off at the edge.
- The gold line under the chosen tab is visible again.

## [3.6.1] - 2026-12-24

### Security

- Past seasons can no longer be opened for editing. One wrong value at a time can be corrected (the points, team or coach of one player), only after confirming with Google again, and the record of changes says exactly what changed instead of a typed reason.

## [3.6.0] - 2026-12-24

### Added

- New results show on the site as soon as they are entered, with no new version: the league now has a server of its own. With no connection, the site shows the last results the device got.
- What can be pressed looks it: lines that open a page end in a small gold arrow, and trophies and medals turn toward the pointer and catch the light, or light up under a finger.
- The trophy and the medals on the podium can be pressed too, and open the player.
- Head to head: any two players against each other, with the balance, titles, streaks, biggest wins and every season they shared. It opens from a player's list of rivals and from the greatest rivalry, and either side can be changed.
- "Whose team is it?": a quiz of ten team names from the league's history, with the score to send to the family.
- The hall of legends plays its history: the medal table from the first season to today, a season at a time, or dragged along the line.
- The podium of a new season is revealed third, second and then first, the first time it is opened. A button beside the table shows it again for any season with three on record.
- An admin area, for whoever updates the results: signing in with Google, adding a season or correcting one from the phone, a preview before publishing, screenshots, a record of every change with undo, and the whole league as one file. It is linked at the foot of the page.
- Past seasons are locked. A new season can be corrected for two weeks and then locks by itself; a locked one opens for an hour, only with a reason, which stays in the record of changes.
- A privacy page: what is kept, for how long and how it is deleted.
- A bragging card for every player: their medal, trophies and best record in one picture, to share or save.

### Changed

- The line under the site's name, also on the link card: "Eternal glory (bragging rights)".

## [3.5.0] - 2026-12-23

### Added

- Silver and bronze medals for second and third place, in the trophy cabinet and on the podium.
- Every team name a player has used, on their page: the higher the team finished, the larger the name, with champions in gold. A name opens its season.

### Changed

- The line under the site's name, also on the link card, says whose league it is: the family's, uncles and cousins, since 2015.
- A new logo: a pantheon with the trophy standing in it, in gold relief, in the header, on the home screen and in the browser tab.
- The trophy on the podium keeps its own metal instead of being painted gold.
- The site's name and tagline are written once, in `brand.json`; the tab, the home screen, the link card and its tags all follow them, and a check fails when the card is out of date.

## [3.4.0] - 2026-12-23

### Added

- A trophy for every competition, rendered in 3D: they open the home page and stand for each reigning champion.
- An enamel medal for every player, in their colour with a drawing of their own, wherever they are listed and in the share image.
- A trophy cabinet on every player's page, with a trophy for each title.
- A picture, a title and a line of text when the site's address is shared in a chat.
- A footer with how much the record holds and the credits for the fonts and drawings.

### Changed

- A new look throughout: new typefaces (Dorian, Hillel, Yehuda and Josefin Sans), one deep black and more space.
- The podium is black marble with gold veins, carrying the competition's trophy in gold, silver and bronze.
- The records page opens with the most titles, then the rivalry and the leap, then three chapters.
- Guy's colour is silver.
- Every trophy and medal is saved for offline use, also on screens not opened yet.

### Fixed

- The year picker on a phone opens on the season shown.
- English names inside Hebrew lines, and Hebrew names inside English ones, no longer move the commas and figures around them.

## [3.3.1] - 2026-11-21

### Fixed

- The download menu opens inside the screen, wherever its button sits; it was cut at the edge of a narrow window.
- Back returns to the right place also after opening the page already shown.

## [3.3.0] - 2026-11-21

### Changed

- A new mark: a solid gold trophy in the header, the app icon and the favicon, and set in a laurel wreath above the title on the home page.
- The mark is larger and wears its laurel wreath everywhere: in the header and as the app icon, as well as on the home page.

## [3.2.0] - 2026-11-21

### Added
- Eleven new records, so the page tells more than the leader's story: the eternal runner-up, eternal bronze, heartbreak, the best season without the title, the biggest leap, the greatest rivalry, above the champion, the steadiest, current form, the long wait and loyal to the name.
- Head to head on every player's page: the seasons above and below each rival.
- The rank lines compare several players at once: each name you pick stays lit until you pick it again.
- A turning gold arc while a proof screenshot loads, and a short message if it does not.

### Changed
- The home page shows the whole medal table again, under the hall of legends, instead of the top three; the podium stays on each season.
- Proof and download sit on a bar above the final table, next to what they act on.

### Fixed
- Back after following a link returns to the same place on the page, not only the same page.
- Opening a season from a record or a player starts at the top of the page.

### Security

- A Content Security Policy: the page runs and loads only the site's own files, with no inline script, and Trusted Types refuse any HTML or script address written from a string.
- Downloaded spreadsheets can no longer carry a formula: a cell that starts like one is kept as text.
- Saved choices, addresses and proof paths are checked strictly; a tampered value means the default view.
- Download file names cannot hide their type or point outside the downloads folder.
- No dependency runs code when it is installed, and CI no longer leaves its token on disk.

## [3.1.0] - 2026-11-20

### Added
- The podium returns, on the season page and for the hall of legends: three stone blocks of three heights, the champion in the middle under a crown and a soft light, each block with its numeral and the points or medals that earned it. It rises into place as it scrolls into view.
- Zoom on the rank lines: buttons, pinch, Ctrl and the wheel, or a double click, then drag to move along the seasons.

### Changed
- The site is now called The Pantheon, הפנתיאון in the Hebrew interface; the installed app is named The Pantheon.
- A gold trophy is the logo, the app icon and the favicon.
- The hall of legends on the home page leaves the Israeli league out by default; chips below it choose which competitions count, shared with the records page.
- The competition filter can be emptied: with nothing chosen, the page asks you to pick a competition.
- Record cards lead somewhere useful: a streak or an average opens the player on that competition, the closest title and the biggest win open the season and name the runner-up.
- The proof screenshots and downloads are small icon buttons in the corner of the page.
- Ori's name is spelled Ori in English.
- The rank lines run left to right, oldest season first, in Hebrew too, as on any chart.
- Clearer type: the serif is kept for titles and honoured names; names in lists, figures and labels use IBM Plex Sans Hebrew, with true tabular numerals.
- Lighter pages: sections appear softly as you scroll and the home page's figures count up; labels and tables lose their boxes; the home page keeps the champions, the legends and the rank lines, and the full ranking is on the records page.
- A player's career and the champions archive show one competition at a time, with tabs; a player's history shows eight seasons until you ask for all of them.

### Removed
- The note about the Israeli league on the records page.

## [3.0.0] - 2026-11-20

The third generation of the site, rebuilt from the ground up: TypeScript, its own design
system instead of a component library, tests, continuous integration and versioned releases.

### Added
- Rank lines on the home page: every player as a line through the seasons of a competition, by final rank. Pick a player to follow their path; a dot shows the season and opens it.
- English, with the whole page turning left to right. The language follows the browser and can be switched in the header.
- A page for every player: a trophy cabinet of medals, podium rate, their line in every competition and every season they played.
- The home page opens on the reigning champion of every competition and the hall of legends, the three greatest players of all time.
- New records: title streaks, the closest title race, the most one-sided title and the most seasons played.
- Every champion of every competition, with the season's high score.
- Every screen has its own address (`#/season/22`, `#/player/4`, `#/records`) to share.
- Seasons step with the arrow keys and with earlier and later buttons.
- Downloads: any table as an image to share (or straight to the share sheet on a phone), as a spreadsheet, the full archive, and the proof screenshots.
- The site works offline, fonts included, and the browser offers to install it.
- The version is shown in the header.

### Changed
- A new look, made to feel like a hall of fame in the manner of a museum catalogue: warm black, ivory type and a flat champagne gold, a light Hebrew serif (Noto Serif Hebrew) for titles, names and figures, hairlines instead of boxes, museum labels for the champions and the records, and Roman numerals for the podium. Each player keeps a quiet jewel tone.
- The final table shows the gap to first place and a bar against the leader.
- Faster: about half as much code to download (92 KB compressed instead of 169 KB), and no outside host at all (fonts are bundled).
- The old `#/stats` address opens the records page.

## [2.1.0] - 2026-07-21

### Added
- The coach of each team, read off the proof screenshots, in every season's table and in the form for adding a team.

## [2.0.3] - 2026-07-20

### Added
- World Cup 2026: the final table of eight and its proof screenshot.

## [2.0.2] - 2026-06-13

### Changed
- The statistics page loads only when it is opened, and the code is split into smaller files, so the site opens faster.
- Dependencies updated.

## [2.0.1] - 2026-06-08

### Changed
- The proof dialog shows a loading indicator and steps between several screenshots.
- The season picker shows how many seasons a competition has, and the season summary is laid out more clearly.

## [2.0.0] - 2026-06-07

The second generation: a whole new interface.

### Added
- A podium for every season, and summary cards: the champion, the number of teams and the season's points record.
- A statistics page: all-time records, the hall of fame ranked by titles, average leaders and a breakdown per competition, with a filter by competition.
- A card for every player: titles, podiums, results per competition and the full season history.
- Proof screenshots for seasons that have them.
- Champions League 24/25 and 25/26 results.
- Seasons whose points were lost are marked; their finishing order still counts, their points do not.

### Changed
- A colour identity per competition, applied to the whole page.
- The header shows the year the league began, worked out from the data.

### Removed
- The striped table colours of the first version.

## [1.0.3] - 2024-07-16

### Added
- Euro 2024 results.

## [1.0.2] - 2024-06-02

### Added
- Champions League 23/24 results.

## [1.0.1] - 2023-12-23

### Changed
- The site is built with Vite instead of Create React App. Nothing visible changed.

## [1.0.0] - 2023-10-31

The first site: published the night the project became a static site.

### Added
- A final table for every season of the Champions League, the World Cup, the Euro and the Israeli league: rank, player, points and team name, 18 seasons from 2015/16.
- A competition switch and a season picker; the last choice is remembered.
- Striped table colours per competition.

Before this release the project was a prototype with an Express and PostgreSQL server and a
form for entering results (October 2023). On launch night the data was exported from the
database into the site, and the server was dropped.
