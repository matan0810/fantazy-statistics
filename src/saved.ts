/**
 * The names the site saves under on the device. Every one starts with the repository's name, as on
 * all the owner's sites. A name that changes loses what people saved under it.
 */
const saved = (name: string) => `fantazy-statistics:${name}`;

export const SAVED = {
  language: saved('language'),
  /** This one and the colour are also read by public/look.js, before the page is drawn. */
  look: saved('look'),
  colour: saved('colour'),
  recordsFilter: saved('records-filter'),
  /** The seasons already opened, so a new podium is revealed once. */
  opened: saved('opened'),
  quizBest: saved('quiz-best'),
  /** The tour of the site was seen, so it opens by itself once. */
  tour: saved('tour'),
  /** The latest league from the server. */
  league: saved('league'),
  /** The session of whoever signed in, and who they are, so the header shows their medal. */
  account: saved('account'),
  role: saved('role'),
  /** Only while signing in: proof that this browser is the one that began, and the page to come back to. */
  signIn: saved('sign-in'),
  signInFor: saved('sign-in-for'),
  /** The errors this device already told the server, so each is counted once. */
  errorsSent: saved('errors-sent'),
  /** What this device already counted today, so each is counted once. */
  counted: saved('counted'),
  /** A season being typed; the season's id, or `new`, comes after it. */
  draft: saved('draft'),
};
