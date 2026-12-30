# Hall of Fame · היכל התהילה

The name is היכל התהילה in Hebrew and Hall of Fame in English, which is also the installed app's name. It was
הפנתיאון, Pantheon, until 2026-12-27: the address, the Worker and the database on Cloudflare keep that name.

The record of our family's fantasy league, uncles and cousins: every season of the Champions League, the World Cup, the
Euro and the Israeli league, with its podium and final table, a page for every player, and
the all-time records. Hebrew and English, the page direction following the language.

Live at https://pantheon.mey-apps.workers.dev

## Features

- **Home**: the reigning champions with their trophies, and the legends, the medal table,
  which plays its history season by season.
- **Seasons**: the years of each competition beside the podium of the one that is chosen, and a page for every season: a marble
  podium with the competition's trophy, title margin and average, and the final table with the gap
  to first (the arrow keys step through seasons).
- **Players**: a medal and a colour of their own, which they can change with a link from the admin, a trophy cabinet with every title, podium rate, every season and team name, their line in every competition, and head to head against
  every rival.
- **Rank lines**: every player is a line through the seasons, by final rank. Pick a player to
  follow their path, zoom in on a stretch of seasons, and open a season from its dot.
- **Records**: jumps of the season, personal bests and comebacks, the closest fights, the
  greatest rivalry, the league's stories, and the podium's: most titles, seconds and thirds.
  Choose which competitions count (the Israeli league is off by default); the home page's legends
  follow the same choice.
- **Downloads**: any table as an image to share or a spreadsheet, all the data as a spreadsheet
  or JSON, and the proof screenshots.
- **Every screen has an address** (`#/season/22`, `#/player/4`, `#/records`), so it can be
  shared.
- **Works offline** and can be installed from the browser menu ("Add to Home Screen").

## Next

Planned work is in the repository's
[open issues](https://github.com/matan0810/fantazy-statistics/issues), one per topic.

## History

| Generation | Since         | What it was                                                                 |
| ---------- | ------------- | --------------------------------------------------------------------------- |
| Prototype  | October 2023  | An Express and PostgreSQL server with a form for entering results           |
| 1.x        | October 2023  | A static site: one table per season, data exported from the database        |
| 2.x        | June 2026     | A new interface: podiums, statistics, player cards, proof screenshots       |
| 3.x        | November 2026 | This rebuild: TypeScript, its own design system, tests, CI, releases, he/en |

Every version, with what changed, is in [CHANGELOG.md](CHANGELOG.md) and on the
[releases page](https://github.com/matan0810/fantazy-statistics/releases).

## Running locally

Needs Node 22.18 or newer.

```bash
npm install
npm run dev
```

| Command                 | What it does                                                     |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | Dev server on http://localhost:5173/                             |
| `npm run build`         | Type check, then build into `dist/`                              |
| `npm run check`         | Types, ESLint, Prettier and unit tests; must pass before a push  |
| `npm run e2e`           | Browser smoke test (needs a prior `npm run build`)               |
| `npm run size`          | What a first visit downloads, against its budget (after a build) |
| `npm run worker:dev`    | The server on this machine (see Server below)                    |
| `npm run format`        | Rewrite files with Prettier                                      |
| `npm run bump -- minor` | Prepare a release: version and CHANGELOG (see CLAUDE.md)         |

## Data

The league is on the server (below). The site has a copy built in, five JSON files in
[`src/data/`](src/data), and every device keeps the latest it got. All of them pass
[`shared/parse.ts`](shared/parse.ts). See [CLAUDE.md](CLAUDE.md#updating-results) for the fields
and [DESIGN.md](DESIGN.md) for which copy is shown when.

## Server

A Cloudflare Worker with a D1 database, `worker/`. It answers `GET /league`, the whole league
with its revision, `GET /health`, the screenshots added since it exists, and the calls of admins and players
(`worker/src/app.ts` lists every address). Its address is `api` in
`package.json`; `API_URL=http://localhost:8787 npm run dev` uses one on this machine.

`.github/workflows/deploy-worker.yml` deploys it from `master` once two repository secrets
exist: `CLOUDFLARE_API_TOKEN` (an account token with the repository's name: Workers →
Editor, D1 → Edit, and Account Analytics → Read for the daily check) and `CLOUDFLARE_ACCOUNT_ID`. The first run makes the database,
applies `worker/migrations/` and brings `src/data/` in; later runs never touch the league.

`.github/workflows/daily.yml` looks once a day for new failures and for how close the site is to
Cloudflare's free limits, and `uptime.yml` once a week that it answers; both tell the owner by an issue.

Results and players are entered at `#/admin` on the site. For signing in, set up once, in a browser:

1. In the Google Cloud project of the owner's apps, a client for this site (Google Auth Platform →
   Clients → Create client → Web application), with one redirect address:
   `https://pantheon-api.mey-apps.workers.dev/auth/google/callback`.
2. Its id and secret as two more repository secrets, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`,
   then a run of the Deploy Worker workflow. Until then signing in says it is not set up.
3. Sign in at `#/admin`: the page shows the account's code. Put it in the repository's Actions
   **variable** `ADMIN_USERS` (several are separated by commas) and run the workflow again.

To run it locally, with a database of its own:

```bash
npx wrangler d1 migrations apply DB --local --config worker/wrangler.jsonc
node scripts/seed-league.ts league.local.sql
npx wrangler d1 execute DB --local --file league.local.sql --config worker/wrangler.jsonc
npm run worker:dev
```

Signing in there needs `worker/.dev.vars` (ignored by git) with `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, an `ACCOUNT_PEPPER` of 32 characters or more, `ADMIN_USERS` and `SITE_URL`. The tests use a
stand-in for Google (`worker/test/google.ts`, `tests/e2e/api.mjs`) and need none of it.

## Layout

```
index.html, vite.config.ts   Vite entry page and build settings
public/                      icons, manifest, service worker (sw.js), proofs/ screenshots,
                             medals/ the gallery, spins/ the trophies turning, licences
brand.json                   the site's name and tagline, in both languages
src/data/                    players, seasons, results, proofs (JSON)
src/domain/                  pure logic, no React: statistics, records, routes
src/storage.ts, saved.ts     what the site keeps on the device, and its names
src/server.ts, signal.ts     asking the server what is open to all, and telling the screens of a change
src/hooks/                   what the screens share: the address, saved choices, windows, swipes
src/layout/                  the header, the bar of rooms, the person's menu, the foot
src/look/                    light or dark, and the site's colour
src/league/                  which copy of the league is shown, and asking the server
src/report/                  a device's errors and visits, told to the server
src/news/                    the admin's message to everyone
src/later/                   a part downloaded when it is opened, and asked for again when it does not come
src/tour/                    the guide over the home page
src/admin/                   the session, and asking the server as whoever is signed in
src/i18n/                    Hebrew and English strings, language provider
src/charts/                  the rank lines chart (SVG), its geometry, zoom and gestures
src/screens/                 one file per screen, its parts in a folder of its name
src/peek/                    the card of a player or a season, over the page
src/components/              podium, medal table, champion's trophy, competition filter, share menu
src/ui/                      buttons, segmented control, dialog, menu, badges, icons
src/export/                  share image (canvas), spreadsheets, JSON, file download
src/security/                Trusted Types policy for the one script loaded by hand
src/styles/                  design tokens and base rules (global.css), the site's colours
                             (colours.css), typefaces (fonts.css)
src/assets/                  fonts and the rendered trophies and podiums
shared/                      what the site and the server both use: the league's types and checks
hosting/                     the site on Cloudflare: its config, and the page left at the old address
worker/                      the server: src/, migrations/ (append-only), test/
art/                         how those pictures are made, and how to add a medal to the gallery
scripts/                     version bump, release plan, check after a deploy, app icons and link
                             card (brand.ts), the server's database, first data and the way back
                             (ensure-d1.ts, seed-league.ts, pull-league.ts), the daily and weekly checks
                             (failures.ts, usage.ts, uptime.ts), and reading the project's own files
                             (project.ts)
tests/                       service worker tests; e2e/ browser test on the real server code, a file
                             for each flow in steps/
.github/workflows/           checks.yml (shared), ci.yml, deploy.yml, deploy-worker.yml, daily.yml, uptime.yml
```

## Credits

Fonts: Dorian, Hillel and Yehuda from the Culmus project (GPL-2), Josefin Sans (OFL).
Medal drawings: game-icons.net (CC BY 3.0). The full texts are in
[public/licenses.txt](public/licenses.txt).

## Branches, versions and deploying

- `dev`: all work lands here, and CI checks every push.
- `master`: the live site. It moves only on a release, by fast-forwarding to `dev`.

Every push to `master` runs all checks and publishes the site to Cloudflare
(`.github/workflows/deploy.yml`), with the two secrets named under Server. It is files only, a
Worker of its own with no code (`hosting/wrangler.jsonc`), which is free without a limit on
visits. The first address, `matan0810.github.io/fantazy-statistics`, holds only a page that sends
everyone on (`hosting/moved/`); it is on GitHub Pages, whose source in the repository settings
must be **GitHub Actions**. When the version in `package.json` is new, the same run
tags the commit and publishes a GitHub release with its CHANGELOG notes. The version is
shown at the foot of the site.

See [CLAUDE.md](CLAUDE.md) for the working procedure, [DESIGN.md](DESIGN.md) for how the
site looks and why, [SECURITY.md](SECURITY.md) for what is stored, and
[CHANGELOG.md](CHANGELOG.md) for what changed.
