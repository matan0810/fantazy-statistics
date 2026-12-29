# Security

The site is static: HTML, a script, a stylesheet, fonts and images served by Cloudflare. It
asks one small server of ours for the latest results. Visitors have no account; their devices tell it
of the site's errors and of a visit, with nothing about who (below). Two kinds of people sign in: the admins, who enter the results, and players, who change
their own medal and colour; an admin may name some of them managers of the players.
What there is to protect is small but real: the visitors' browsers (no script but ours may
run in the page), the league's record (only the owner changes it), and the path from the
repository to the live site (only reviewed work reaches it).

## What the site stores on a device

In `localStorage`, all optional (the site works without storage). The names are in `src/saved.ts`:

| Key                                 | What                                                                                                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fantazy-statistics:language`       | The language chosen in the settings                                                                                                                        |
| `fantazy-statistics:look`           | The look chosen in the settings, light or dark                                                                                                             |
| `fantazy-statistics:colour`         | The site's colour chosen in the settings                                                                                                                   |
| `fantazy-statistics:records-filter` | The competitions counted on Records and at home                                                                                                            |
| `fantazy-statistics:opened`         | The seasons already opened, so a new podium is revealed once                                                                                               |
| `fantazy-statistics:quiz-best`      | The best score in the quiz                                                                                                                                 |
| `fantazy-statistics:tour`           | That the guide was seen, so it opens by itself once                                                                                                        |
| `fantazy-statistics:league`         | The latest league from the server, to open at once and offline                                                                                             |
| `fantazy-statistics:account`        | Whoever signed in: the session's token                                                                                                                     |
| `fantazy-statistics:role`           | What whoever signed in is (admin, manager, player, neither) and which player, so the header shows their medal and pages                                    |
| `fantazy-statistics:sign-in`        | Only while signing in: a random secret that proves the same browser finished it                                                                            |
| `fantazy-statistics:sign-in-for`    | Only while signing in: the page to come back to, one of a closed list; a link to join among them                                                           |
| `fantazy-statistics:errors-sent`    | The errors of this version already told to the server (the file and the cleaned message, up to 20), so each is told once. Stays when an account is deleted |
| `fantazy-statistics:counted`        | The day, and which of `visit` and `account` were counted on it. Stays when an account is deleted                                                           |
| `fantazy-statistics:draft:<season>` | Admins only: a season being typed, until it is published                                                                                                   |

The service worker keeps a copy of the site's own files in the Cache Storage
(`hall-of-fame-v2`). Scroll positions for the back button live in memory only, per tab.

## Hosts

The site talks to its own address and to one host more: its server,
`pantheon-api.mey-apps.workers.dev` (`api` in `package.json`), for the latest results, the
screenshots added since and the admin's message to everyone. It is also told of the site's errors on a device and of a visit (`src/report/`). No request of a
visitor's carries a cookie, an identifier or a choice of theirs; as with any request,
Cloudflare sees the internet address it came from. Fonts are bundled, there are no third-party analytics and
no third-party scripts. The browser test fails on a request to any other host. A new outside
host needs a reason and a line here, and a change to the policy below. Whoever signs in is sent
to Google's own page and back; no script of Google's runs here.

## The site's address

The site has an origin of its own, which none of the account's other sites shares, so nothing
else can read or change what it saves on a device. Its security headers, the page's policy among
them, are written by the build (`_headers`).

At its first address, `matan0810.github.io/fantazy-statistics`, which shares its origin with the
account's other sites, there is only a page that goes on to the new one (`hosting/moved/`). It
removes what the site had saved there: the session, the choices and the offline copy.

## The server

The Worker `pantheon-api` (`worker/`, on Cloudflare) keeps the league in a D1 database, as the site
shows it to all, with the screenshots, the log of changes and the admins' accounts. Nothing kept says
which visitor it came from.

- **Closed by default.** Only the addresses in `worker/src/app.ts` are answered; any other
  path or method is refused.
- **Admins.** Every `/admin/` address asks `adminOf` before it reads anything: 401 without a valid
  session, 403 for an account that `ADMIN_USERS` does not name. A name taken off the list is out
  at the next deploy.
- **Players** change their own medal and colour, and nothing else (`worker/src/players.ts`). Which player an account is
  comes from the session, never from the request, and both are of a closed list and free: the
  database allows one player to a medal. Every `/admin/` address refuses them like anyone else.
- **A personal link** holds a 256-bit code in the part of the address that is not sent to any
  server. It works once, for its own player, for a week, and only for someone signed in who
  confirms; making a new one or disconnecting the player voids it. Whoever is sent it can wear that
  player's medal and no more, and the admin can disconnect them.
- **The link for everyone** holds such a code too, kept as a keyed hash, and one works at a time, for
  a week or until it is cancelled. Whoever gets hold of it can sign in as a player nobody is yet and
  wear their medal, no more; the list shows who is connected, and disconnecting undoes it. This is
  the price of one link for a family's group, and it is accepted. It never takes a player who is
  connected.
- **The log** also has what was done to the site and to players (`worker/src/log.ts`): the act and its time,
  and nothing of who did it or to whom. Only a change of results keeps the code of the account that made it, until
  that account is deleted. Admins alone read it.
- **Managers** (`managerOf` in `worker/src/session.ts`) are named by an admin alone and reach only the
  players' addresses (`worker/src/people.ts`, `players.ts`). Every address of the results, the log, deleting a player and
  naming managers asks `adminOf` and refuses them. They cannot disconnect an admin or another
  manager. The right is in the database, on the connection, so it ends at once when it is taken
  back.
- **What an admin sends** is JSON of exactly the known fields, capped in size (32 KB, or a 500 KB
  picture) and in every length and number, and checked with the whole league by `shared/parse.ts`.
  Texts with control or direction marks are refused. It is written all or nothing, only over the revision it was made on,
  logged, and can be undone.
- **Seasons of the past are locked** in the database, not only on the screen: writing one anew is
  refused (423), and nothing opens it. One value of one player can be corrected, over the value
  that is there, by a session that signed in with Google in the last ten minutes, once per sign-in
  (428 otherwise). So a stolen session cannot rewrite history: it is too old to correct anything.
- **Screenshots** must be JPEG by their first bytes. They are served as `image/jpeg`, `nosniff`,
  as an attachment and with a policy that runs nothing, so none can act as a page. The site draws
  each picture anew before sending it, which drops where and when it was taken.
- **Stopping sign-in** (`worker/src/site.ts`) keeps out all but the admins, for when something is wrong. It is
  checked on Google's way back, before an account is made.
- **Alerts are public**, as the repository is: the issues that `daily.yml` and `uptime.yml` open, and those
  runs' logs, hold fixed words and numbers alone (`scripts/watch.ts`). The query that looks for failures
  asks the database for counts and nothing else.
- **Errors on devices** (`POST /errors`): the browser's message, at most 200 characters, cleaned on both ends of quoted
  text, addresses, e-mails, long numbers and codes and every letter that is not Latin; the site's
  file, line and column; the first part of the page's address (`player`, never which); the version of the site; the browser's name, major
  version and system; and whether the screen fell. A name in Latin letters without quotes would stay (known, accepted
  by the owner, 2026-12-26). One row per error with a count of devices, deleted 90 days after it was
  first met, or by the admin.
- **Visits** (`POST /uses`): `visit` and `account`, kept as a day's sums, deleted after 400 days.
- Neither looks at a session or keeps one, so deleting an account leaves both as they are; only admins read them. Errors are
  limited to 500 a day from everyone and visits to 10,000, two plain sums in the database that end with
  the day, besides the limits by address below.
- **Errors and logs name nothing.** An unexpected error is a plain 500, counted by the address's shape and
  the kind of error alone (`worker/src/errors.ts`), until 90 days pass without it. One line is logged per
  request (method, known path, status), with no address, header or body; Cloudflare's own
  per-request log is off.
- **Too many requests.** Limits by address and by account (`shared/limits.ts`) are Cloudflare's own rate
  limiters: handed a keyed hash, they count in memory for a minute and store nothing. One that fails or is slow lets
  the request through. The database holds how many requests a day were refused: a sum for each day, with nothing of
  who, for 30 days.
- **SQL.** Outside values reach a query only as bound parameters. The first data is written with every
  quote escaped (`scripts/leagueSeed.ts`), from files that passed `shared/parse.ts`.
- **Deploying.** `CLOUDFLARE_API_TOKEN` (this account's Workers → Editor and D1 → Edit) and the
  account id are repository secrets, used only by `deploy-worker.yml`, `deploy.yml` and `daily.yml`, which run from `master`
  with read-only access to the repository's code. The token may also read the account's analytics (numbers), for `daily.yml`.

Checked by `worker/test/`.

### Signing in

The owner's one method for every site (`SERVER.md` in `project-template`, "Sign-in"), with less asked
for: the scope is `openid` alone, so Google sends no name and no email.

- **The flow** is OpenID Connect's code flow with PKCE, run by the Worker. The state works once and
  for ten minutes; the ID token's issuer, audience, expiry and nonce are checked. People are sent
  back to `SITE_URL` alone: no address can name another place.
- **The session never travels in an address.** A sign-in comes back with a one-time code, good for
  two minutes and only in the browser that began it, which trades it for a 256-bit token. The
  token is sent as a header, not a cookie, so no other site can act with it. It lasts a year or
  until signing out.
- **What is kept**: the account as `HMAC-SHA256(ACCOUNT_PEPPER, Google's id)`, when it was made and
  last used; for a player, which player they are and whether they manage the players; sessions, states, codes and links to join, each as such a hash too.
  The pepper is made by the first deploy and lives only in Cloudflare.
- **Deleted on time** by the Worker's schedule, every ten minutes: states, codes, links to join and counters when
  their time ends, sessions after a year, accounts unused for 8 years (an admin's stays), the log after a year or a thousand lines.
  "Delete the account" does it at once, and takes the account's code off the log.

## Threats and what answers them

| Threat                                                                               | Answer                                                                                                                                                                                                                                                                                                                                                                             | Checked by                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Script injection (XSS) through the data, an address or saved choices                 | Every text is rendered as React text, never as HTML; there is no `innerHTML` anywhere. A Content Security Policy allows only the site's own script, stylesheet, fonts and images, no inline script, no plugins, no forms, no `<base>`. Trusted Types make any write of HTML or of a script address from a string fail; the one policy admits only `sw.js`.                         | e2e: the policy is present, nothing is blocked in normal use, HTML and script writes are refused                                                                                                   |
| A hostile address (`#/season/<img onerror…>`)                                        | Routes are parsed into numbers and known names; anything else opens home and is rewritten.                                                                                                                                                                                                                                                                                         | unit (`routes.test.ts`), e2e                                                                                                                                                                       |
| Tampered saved choices                                                               | Each value read from `localStorage` is parsed and checked (`src/hooks/storage.ts`), never cast; a bad value means the default.                                                                                                                                                                                                                                                     | unit (`storage.test.ts`), e2e with poisoned storage                                                                                                                                                |
| Bad or hostile league data                                                           | `shared/parse.ts` validates every record, whether built in, saved on the device or sent by the server, and in the tests: ids, ranks, points, colours (`#rrggbb` only) and proof paths (images under `/proofs/`, no `..`, no query, no other scheme). A bad edit fails the checks and never ships; a bad answer or saved copy is ignored whole, and the site shows the copy it had. | unit (`parse.test.ts`, `store.test.ts`), e2e                                                                                                                                                       |
| Spreadsheet formulas in a downloaded table                                           | Every text is written to the `.xlsx` as an inline text cell, escaped for XML, and never as a formula, so a name such as `=1+1` stays those words. Numbers stay numbers.                                                                                                                                                                                                            | unit (`xlsx.test.ts`)                                                                                                                                                                              |
| A download name that hides its type or climbs folders                                | File names drop path separators, reserved characters, control and direction marks, and a leading dot.                                                                                                                                                                                                                                                                              | unit (`download.test.ts`)                                                                                                                                                                          |
| Leaking where visitors come from                                                     | `referrer` is `no-referrer`; the site links only to the shared privacy page.                                                                                                                                                                                                                                                                                                       | build                                                                                                                                                                                              |
| A compromised dependency                                                             | The site ships React and React DOM, nothing else; fonts and pictures are files in the repository. `npm audit` blocks high advisories in them on every run. No package runs code at install time (`.npmrc`: `ignore-scripts`). The lockfile pins every version (`npm ci`). Dependabot proposes updates monthly, and each is read and tested before it is merged.                    | CI                                                                                                                                                                                                 |
| A compromised workflow step stealing the token                                       | Every workflow starts from read-only permissions; only the job that publishes the old address's page (`pages`, `id-token`) and the release job (`contents: write`, no `npm install`) get more. Checkouts do not leave the token on disk. No workflow runs on `pull_request_target`, and no untrusted text is put into a shell command.                                             | review                                                                                                                                                                                             |
| A forged release                                                                     | Releases are created only by the Deploy workflow, from `package.json`, `CHANGELOG.md` and `scripts/release-history.json`; each version, commit and date is checked for its exact form before it reaches `gh`.                                                                                                                                                                      | unit (`changelog.test.ts`)                                                                                                                                                                         |
| A host error page replacing the saved copy                                           | The service worker saves a page only if it is the site (its root element and script), caches only its own origin and only `GET`.                                                                                                                                                                                                                                                   | unit (`tests/sw.test.ts`)                                                                                                                                                                          |
| Someone else entering results                                                        | Signing in and `ADMIN_USERS`, as above.                                                                                                                                                                                                                                                                                                                                            | unit (`worker/test/auth.test.ts`, `admin.test.ts`): each claim of the token wrong in turn, forged, replayed and late states and codes, every admin address without a session and without the right |
| A player changing more than their own medal and colour, or a link in the wrong hands | The player is the session's, not the request's; a personal link is for one use and one player, the group's only for players nobody is yet, both for a week and voided by the next one.                                                                                                                                                                                             | unit (`worker/test/players.test.ts`, `people.test.ts`), e2e                                                                                                                                        |
| A manager reaching the results, or making more managers                              | `adminOf` on every such address; the screens show them the players alone.                                                                                                                                                                                                                                                                                                          | unit (`worker/test/people.test.ts`, `admin.test.ts`), e2e                                                                                                                                          |
| An admin's mistake, or a lost phone                                                  | A preview, the log and undo; the league as a file. The owner takes the code off `ADMIN_USERS`, and the phone can do nothing.                                                                                                                                                                                                                                                       | unit, e2e                                                                                                                                                                                          |
| An admin tricked by a page that frames the site                                      | `frame-ancestors 'none'` and `X-Frame-Options`, sent with every file (`vite.config.ts`), and the screens behind the sign-in show nothing inside a frame.                                                                                                                                                                                                                           | unit (`hosting/hosting.test.ts`); the deploy checks the live site                                                                                                                                  |
| A flood of errors or visits, or a person's data inside them                          | Limits by address and for everyone; bodies capped, of exactly the known fields and forms, the message cleaned again by the server                                                                                                                                                                                                                                                  | unit (`worker/test/devices.test.ts`, `errorReport.test.ts`), e2e                                                                                                                                   |
| Secrets in the repository                                                            | None. The Cloudflare and Google keys are GitHub Actions secrets, handed to the steps that use them; the hashing key is made in Cloudflare and never leaves it.                                                                                                                                                                                                                     | review; GitHub secret scanning (below)                                                                                                                                                             |

## Known limits, accepted

- **Trusted Types** are enforced by Chromium browsers; Safari and Firefox rely on the rest
  of the policy and on React.

## Repository settings

Set by the owner in the repository's settings on GitHub (November 2026):

- **Advanced Security**: Dependabot alerts and security updates, CodeQL code scanning
  (default setup) with Copilot Autofix suggestions. Dependabot's security pull requests
  target the default branch, `master`: they are never merged from GitHub, but merged into
  `dev` locally and tested like any other update (CLAUDE.md, section 9).
- **Rules**: a ruleset on `master` and `dev` blocks force pushes and deletion.
- **Actions**: workflows get read-only permissions unless they ask for more, and cannot
  create or approve pull requests.
- **The account**: two-factor authentication.
- **Secret scanning** runs on every public repository; push protection, which refuses a push
  that contains a key, is turned on under Secret Protection when the settings page offers it.

## Reporting

Open an issue on the repository, or tell the owner directly.
