# Hall of Fame: working procedure

Hall of Fame (היכל התהילה in Hebrew; repository `fantazy-statistics`) is the record of our fantasy league: every
season of four competitions, its podium and final table, player pages and all-time
records, in Hebrew and English. A static React site on Cloudflare.
Live at https://pantheon.mey-apps.workers.dev.

This file is binding. Follow it on every task, in every session.

## 1. Ground rules

- The owner writes in Hebrew. Answer in Hebrew.
- The standard of all the owner's projects is `CLAUDE.md` and `SERVER.md` in `project-template`. What this
  project does otherwise is written in section 10.
- Everything in the repository is in English: docs, code comments, commit messages. The only
  Hebrew is interface text (`src/i18n/strings.ts`) and the league's data (names, teams).
- Keep the site simple. A new feature earns a control only if it cannot be a default.
- **No cost unless the owner agrees.** No paid service or API without the owner's yes.
- Single source of truth: every fact lives in one place, and everywhere else links to it.
  Planned work is in the issues, versions in `package.json`, changes in `CHANGELOG.md`,
  rules and numbers in `DESIGN.md`, league data on the server (section 3, Updating results). Never copy one into another.
- `master` is production: every push to it deploys the site. **Nothing reaches `master`
  until the owner says to release** ("תעלה גרסה", "תמזג", "release", or the like). A request
  to fix or build something is not a request to release it.
- Never rewrite published history: no force push, no rebase of `dev` or `master`.
- No model names or IDs in commits, docs or code.
- No secrets in the repository.

### Working with the owner

- **Decisions are the owner's.** Look, wording, scope and what counts as a feature: when a
  request leaves one of these open, ask before building. Offer two to four options with a
  recommendation, not a survey.
- **Ideas first, then building.** When asked for ideas (features, names, statistics, a logo),
  present a numbered list, each with what it is and why, checked against the real data where
  that applies, and build only what the owner picks.
- **Show, don't describe, a visual choice.** For a look decision, render the options and send
  screenshots before touching the product: always both a desktop (1280×800) and a phone
  (390px), and say in plain words what each picture shows.
- **One question at a time.** A question about a wording and a question about a release are
  asked apart: a yes to one is not a yes to the other.
- **Words that speak for the owner are the owner's:** the privacy page's above all. A change to
  it is shown word for word and approved before it ships, and every fact in it is checked
  against the code first (what is stored, where, for how long, what deletes it).
- **Check, then claim.** A number or a claim about the product is checked against the code
  or the data before it is said. **Say when you were wrong.** If a number, a claim or an
  earlier recommendation turns out wrong, say so plainly in the report and correct it.
- **The owner often works from a phone.** Instructions for them are steps in a browser
  (a settings page, a workflow run), with the exact link, never terminal commands.
- **Report** after every task, in Hebrew: what changed, how it was tested, what was not
  tested, what the owner must do by hand, and whether it is on `dev` or live. Never call
  something live without having checked the deploy.

## 2. Branches

| Branch         | Role                                                                                                                            | Who writes                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `dev`          | Integration. Every task lands here. CI runs every check on every push.                                                          | Claude                          |
| `master`       | Production. Every push deploys the site and, with a new version, tags a release.                                                | Claude, only on a release order |
| `dependabot/*` | Dependency updates, opened as pull requests against `dev`.                                                                      | Dependabot                      |
| other          | A session's own working branch, when the environment gives it one. It is fast-forwarded into `dev` and is otherwise disposable. | Claude                          |

`master` is always an ancestor of `dev`: work flows `dev` → `master` by fast-forward only.
(`gh-pages` is an old deploy target, left untouched.)

Start every session with:

```
git fetch origin dev master
git checkout dev                 # or the session's working branch, reset to origin/dev
git pull --ff-only origin dev
git log --oneline -5 origin/master
git log --oneline origin/master..origin/dev   # what is waiting for the next release
```

If `master` has commits that `dev` lacks, stop and tell the owner; that should never happen.

## 3. Doing a task

1. **Understand.** Restate the request in one or two lines. If something is genuinely the
   owner's decision (look, scope, what counts as a record), ask before building.
2. **Plan.** For anything bigger than a small fix, outline the change and the files it
   touches. Update `DESIGN.md` when a rule, number or behaviour changes.
3. **Build** on `dev` (or a working branch based on it), in small commits that each leave the
   checks green.
4. **Test.** All of these, every time:
   - `npm run check` passes (types, ESLint, Prettier, unit tests).
   - New logic gets a unit test next to it (`*.test.ts`). Statistics are checked against the
     real data in `src/domain/stats.test.ts`.
   - Any UI change is checked in a real browser: `npm run build && npm run e2e` (a new flow
     is a file in `tests/e2e/steps/`, and a new screen is added to `screens.mjs` there), and look at screenshots: desktop
     1280×800 and a 390px phone, Hebrew and English, no page errors and no sideways scroll.
   - A bug fix starts with a test that fails without the fix.
   - The smallest phones too, 320px and 360px wide (the owner, 2026-12-26): no sideways scroll, and in the
     bar nothing is cut and nothing covers anything else. The browser test checks it.
   - Speed is measured, not assumed: a change made for speed, or one that may cost it, is
     measured before and after on a slow connection. An "optimisation" that splits files can
     easily make the first screen slower.
   - Browser tests wait for a condition, never for a fixed time, and fail in seconds, not
     after a long default timeout.
5. **Record.** Add a line under `## [Unreleased]` in `CHANGELOG.md` for every change a visitor
   or the owner would notice, under Added, Changed, Fixed, Removed or Security. Update
   `README.md` when setup, commands or layout change, `SECURITY.md` when what is stored or
   which hosts the site talks to changes.
6. **Commit and push to `dev`.** From a working branch: push it, then
   `git push origin HEAD:dev` (a fast-forward; if `dev` moved, merge `origin/dev` first).
7. **Report** to the owner in Hebrew: what changed, what was tested and how, what was not
   tested, and anything they need to do by hand. Say plainly that it is on `dev` and not live.

### Updating results

League data lives in `src/data/` and is validated by `shared/parse.ts` when the site
loads and in the tests, so a bad edit fails the checks and never ships:

- `seasons.json`: one line per season: `id` (permanent, used in addresses), `competition`,
  `year` (the year it ended), optional `name`, and `pointsLost: true` when only the order is known.
- `results.json`: one line per player per season: `rank` (null if unknown), `points` (null
  exactly when the season's points were lost), `team`, `coach`.
- `players.json`: names in Hebrew and English, the player's colour, and the medal they wear, a
  name from the gallery in `shared/medals.ts` (`art/README.md` says how to add to it).
- `proofs.json`: screenshots per season id, files in `public/proofs/`.

The server's database is filled from these files once, on its first deploy. From then
on results and players are entered at `#/admin` on the site (DESIGN.md, section 7), the server is the league's source and the files are the copy built into the site: they change
only by `node scripts/pull-league.ts`, never by hand. `revision.json` is the server's count of
changes. Until that first deploy, edit the files.

A new season is a new `id`; never renumber one, since addresses (`#/season/12`) use it.

### Deferred work and ideas

Postponed work and ideas are GitHub issues, not TODO comments: one issue per topic, with what
was found and the options. Close the issue when the work ships, with the version.

**Before opening an issue, read the open ones.** A topic that touches an existing issue goes
there, as a section or a comment, never as a new one (the owner, 2026-12-18); a new issue is
only for a topic no open issue covers.

### Definition of done

Checks green, browser checked when the UI changed, CHANGELOG updated, pushed to `dev`, CI on
`dev` green, owner told.

### Commits

- Imperative subject under 72 characters: `Add title streak record`, `Fix podium on phones`.
- A blank line and a short body when the reason is not obvious.
- One topic per commit. Release commits are exactly `Release vX.Y.Z`.

## 4. Code

- TypeScript in strict mode. No `any`, no non-null assertions; validate data from outside
  (the JSON files, `localStorage`) instead of casting it.
- Code layout is whatever Prettier produces. Comments say why, not what.
- One component per file, named like the file. Split a component that grows past about 150
  lines. Logic lives in `src/domain/` (pure, no React, no DOM) and in hooks, not in components.
- `shared/` is what the site and the server both use; it stays free of DOM and Worker APIs.
- Styles are CSS Modules using the tokens in `src/styles/global.css`, with logical properties
  (`inline-start`, not `left`) so right-to-left works without special cases.
- Every text a visitor reads is in `src/i18n/strings.ts`, in both languages; a test checks
  that English has every Hebrew key.
- Buttons have a visible label or an `aria-label`; interactive elements are real `<button>`s
  and `<a>`s. Every screen has its own address.
- **What can be pressed looks it and answers** (the owner, 2026-12-25): with a mouse and with a
  finger alike, at once, and quietly. One way of showing it across the whole site, light movement
  where it fits the site and none for those who ask their device for less, and nothing that can be done or
  learned only with a mouse. How it looks here is in `DESIGN.md`.
- **A picture that answers a drag is not dragged away** (the owner, 2026-12-25), and only such a one:
  something the visitor turns, swipes, moves or draws on. The browser's own drag of a picture or a
  link carries out a ghost of it instead, so both the picture and any link around it get
  `draggable={false}`, and a browser test drags it, also while it is still moving. Every other picture and
  link keeps the browser's own ways: saving, copying, dragging to another tab.
- A screen that fails says so and offers a way home (`src/ui/ErrorBoundary.tsx`), never a blank page.
- **The site asks in its own window** (the owner, 2026-12-26), never in the browser's `alert`, `confirm`
  or `prompt` (the linter refuses them): the question, a button that says what it does and not "OK", and
  _Cancel_, which has the focus. What cannot be undone is red, and what deletes other people's things
  waits for a typed word. The working example is `src/ui/AskProvider.tsx` in
  `matan0810/douze`.
- The server (`worker/`) follows `SERVER.md` in `project-template`. `worker/src/index.ts`
  exports only the handlers, the logic is in `app.ts`; every address is in its `ROUTES`, and
  anything else is refused, with a test. Migrations are numbered and never edited once on
  `master`. A change is tried in the real runtime (`npm run worker:dev`) before a release.
- No new runtime dependency without a reason in the commit body: the site ships React,
  nothing else.

## 5. What CI runs

`.github/workflows/checks.yml`, on every push to `dev` (and any working branch), every pull
request, and again on `master` before a deploy (`ci.yml` and `deploy.yml` both call it):

| Job                                    | What it proves                                                                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Types, lint, format, audit, unit tests | `npm audit --omit=dev` (high and up), `npm run check`, the Worker builds                                                                |
| Browser smoke test                     | `npm run size`: the first download stays within its budget; `npm run e2e` in Chromium: desktop and phone, he/en, offline, accessibility |

A new check belongs in `checks.yml`, so `dev` and `master` can never drift apart.

## 6. Versions

Semantic versioning, `MAJOR.MINOR.PATCH`:

| Bump    | When                                         | Example                          |
| ------- | -------------------------------------------- | -------------------------------- |
| `patch` | Fixes only, or new results in the data       | a season's results added, a typo |
| `minor` | Anything new or changed that visitors notice | a new record, a new screen       |
| `major` | A break with the past                        | old addresses stop working       |

**The bump is the owner's call.** Propose one by the table and say why; what the owner says wins, and an
order that names a bump ("תעלה פאץ׳") is followed without arguing.

The version lives in `package.json` and `package-lock.json` (kept in step by `npm run bump`
and checked by a test) and is shown at the foot of the site.

Versions before 3.0.0 were reconstructed from the git history (see the note at the top of
`CHANGELOG.md`); `scripts/release-history.json` lists them with the commit each one was. A
new entry is added there only for a release whose tag the Deploy workflow could not create
at the time.

### Privacy protocol

You are NOT a privacy advisor. Never give legal opinions, never decide whether a change "needs to be mentioned" in the privacy policy, and never draft privacy policy wording or edit `privacy.html` on your own.

The shared policy (`matan0810.github.io/privacy.html`) already covers general server data (keyed Google ID hash, hashed session token, created/last-used dates, normal user-created app content, ≤1-day hashed IP, ≤7-day IP-free logs, deletion of unused accounts within up to 8 years, automatic technical error reports kept ≤90 days with no link to an account, aggregate visit counts, 30-day Cloudflare backups) and local device storage (UI preferences, sign-in state, drafts, offline cache). Its text comes from the owner and goes in word for word; a sentence that does not match the code is reported with the code's facts, not rewritten.

**Unused accounts:** the standard is 8 years (the template's `SERVER.md`, "Sign-in"; the owner, 2026-12-26). The page's general part says "within up to 8 years" (the owner, 2026-12-26).

**Ignore (do not flag):** new `localStorage`/`sessionStorage` UI preferences/drafts/cache, anonymous aggregate counters (no user/IP link), new views/stats over data already visible to the same group, normal non-sensitive user-created game fields, or shorter retention.

**Stop and surface a factual brief (no opinions/wording) before implementing or releasing any change that:**

1. Stores a new category of personal data (email, phone, real name, photos/uploads, push tokens, device/error reports, raw IP) or extends retention.
2. Changes what is kept, anonymized, or deleted on account deletion, or changes links/placement of the privacy policy near sign-in or home footer.
3. Sends user data to or loads runtime assets from a new third party (analytics, error tracker, AI API, email/push, external font/CDN, new host/DB).
4. Changes visibility (private/group → public, admin inspection UI) or stores data about people who didn't sign up, beyond a nickname a group's manager adds (approved as the standard by the owner, 2026-12-26; a site's part of the page has to say so before it ships).
5. Adds tracking cookies/storage, ads/payments, sensitive data, or features aimed at children under 13.

**Format when flagging:** list only facts from code — (a) exact data/fields touched, (b) retention/TTL, (c) who can see it, (d) what happens on account deletion, (e) open questions for privacy review.

## 7. Releasing (only on the owner's order)

A release is a push to `master` whose `package.json` version has no tag yet. Once the site is
deployed, `deploy.yml` tags that commit `vX.Y.Z` and publishes a GitHub release with the
version's CHANGELOG section. It also creates any missing tag from
`scripts/release-history.json`. Tags are created only by that workflow: cloud sessions cannot
push tags, so never try.

### Before

- [ ] `dev` is pushed and CI on `dev` is green.
- [ ] Once the server is live: `node scripts/pull-league.ts`, and commit what changed
      (`Bring the league from the server`), so a first visit and an offline one are up to date.
- [ ] The first release with the server only: its Cloudflare secrets are set (README, Server).
      Without them the site works on its built-in copy, but asks a server that is not there.
      Without the Google ones it works too, and only signing in is unavailable.
- [ ] `## [Unreleased]` in `CHANGELOG.md` describes everything in
      `git log origin/master..origin/dev`, plus any lines marked live without a version. If it
      is empty there is nothing to release: say so.
- [ ] Propose the bump by section 6, or take the one the owner named, and tell them which one and why.
- [ ] First release (3.0.0) only: the owner switches **Settings → Pages → Source** to
      **GitHub Actions**, and `{ "version": "2.1.0", "commit": "438600c7a278ce732ac8458aa40274b235b22581" }`
      is appended to `scripts/release-history.json` (the version now in `package.json` is the
      live one, 2.1.0; after `npm run bump -- major` it is history). The Deploy run then tags
      and publishes every past version, 1.0.0 to 2.1.0, at the commit that was live.

### Release

```
npm run bump -- patch|minor|major     # version files + CHANGELOG section dated today
npm run check
git commit -am "Release vX.Y.Z"
git push origin HEAD:dev              # wait for CI on dev to pass
git push origin dev:master            # must fast-forward; if it is refused, stop and report
```

### After

- [ ] The Deploy run on `master` passed every job, including `release`.
- [ ] https://github.com/matan0810/fantazy-statistics/releases shows `vX.Y.Z` as the latest.
- [ ] The live site shows `vX.Y.Z` at its foot. Cloud sessions may not reach it: ask the owner.
- [ ] Tell the owner: the version, the release link, what is in it, and what to check by hand.

### Changes with nothing for visitors

Docs, workflows and tooling can reach `master` without a bump, still only on the owner's
order: fast-forward `master` to `dev` as above and skip `npm run bump`. The site redeploys and
no tag is created.

The owner may also ask for a change visitors do see to go live without a version. Then, before
pushing, mark its line under `## [Unreleased]` with
`_(Live since YYYY-MM-DD, published without a version at the owner's request.)_`. The line
stays under Unreleased and ships in the next versioned release, where `npm run bump` drops the
mark so the version's notes read as usual. So `CHANGELOG.md` alone always tells what is live: the
latest version plus every Unreleased line marked live.

## 8. Something is wrong in production

- _How it is found:_ `uptime.yml` asks the site and the server for the league once a week, or when run
  by hand from the Actions tab, and opens an issue labelled `site-down`, which it closes once all is well.
  `daily.yml` opens one labelled `failures` or `usage`; what failed is on the admin's page, under Health.
  **The repository is public: an alert holds fixed words and numbers only** (the owner, 2026-12-26), no
  address, no id and no text of an error (`scripts/watch.ts`).
- _Rollback first:_ in the repository's Actions tab the owner can re-run the Deploy run of the
  previous release, which publishes that version again.
- _Hotfix:_ fix on `dev` with a test that reproduces the bug, add a `Fixed` line to the
  CHANGELOG, then ask the owner for a `patch` release.
- _Undo a release:_ `git revert` the offending commits on `dev`, then a `patch` release.
- Never reset or force-push `master` or `dev`.
- The owner often works from a phone. Instructions for them must work in a browser: GitHub
  settings pages and workflow runs. No terminal steps.

## 9. Dependency updates

Dependabot opens at most two pull requests a month against `dev`: one with every npm update,
one with every GitHub Actions update. When the owner asks to handle them: read the changelog
of each update, merge the branch into `dev` locally, run `npm run check` and `npm run e2e`,
push `dev`, and note it in the CHANGELOG if it matters to visitors. An update that breaks the
build is not merged: add an `ignore` for it in `dependabot.yml` with the reason, and tell the
owner. `playwright` is pinned to the version preinstalled in cloud sessions; do not upgrade it
alone.

## 10. Exemptions from the standard

A rule of the standard that is neither followed nor listed here is a gap to close, not a choice; such
gaps are in the open issues.

- **Hosting:** the site is on Cloudflare, not GitHub Pages, at a free address and so an origin of its own (the
  owner, 2026-12-24).
- **Sign-in** asks Google for `openid` alone, without `profile`: a person here is one of the league's players,
  so no name is needed from Google. It is stricter than the standard.
- **Light first:** everyone sees the light look until they choose the dark one, whatever the device says (the
  owner, 2026-12-26).
- **Deleting one person for good on request:** the admin's page has none for a player with results. Players and
  their results stay in the archive, and a request that comes by email is handled by hand (the owner, 2026-12-26).
- **The admins' log** keeps, beside a change of results alone, the code of the account that made it: such a change can
  be undone, and it helps to know whose it was (the owner, 2026-12-28).
- **Real people's data in the repository:** the league's own is here (`src/data/`): its players by their first
  names, their teams and their results. It is the site's content, open to every visitor, and the copy built into the
  site lets it open at once and with no connection (the owner, 2026-12-30). No other detail about a person is added.
- **The person's menu** holds only what is the person's own: who they are, the settings, the admin's page and
  signing out. The guide and About are in the settings, beside privacy (the owner, 2026-12-29).
- **Report a problem:** the site has none. It is one family's, and whoever meets a problem writes to the owner (the
  owner, 2026-12-28).
