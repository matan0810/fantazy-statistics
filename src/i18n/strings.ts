import brand from '../../brand.json' with { type: 'json' };
import type { CompetitionId } from '../../shared/types';
import { isolate } from './isolate.ts';
import type { ChapterId } from '../screens/records/chapters';

export const LANGUAGES = ['he', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

const plural = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);

/** Every piece of interface text, in Hebrew. English must provide the same keys. */
const he = {
  dir: 'rtl',
  brand: brand.name.he,
  tagline: brand.tagline.he,
  league: 'פנטזי ליג',
  switchLanguage: 'English',
  switchLanguageLabel: 'Switch to English',
  version: (v: string) => `גרסה ${v}`,
  nav: { home: 'בית', seasons: 'עונות', records: 'שיאים' },
  navLabel: 'ניווט ראשי',
  competition: {
    ucl: 'ליגת האלופות',
    'world-cup': 'מונדיאל',
    euro: 'יורו',
    'ligat-haal': 'ליגת העל',
  } satisfies Record<CompetitionId, string>,
  competitionShort: {
    ucl: 'אלופות',
    'world-cup': 'מונדיאל',
    euro: 'יורו',
    'ligat-haal': 'ליגת העל',
  } satisfies Record<CompetitionId, string>,

  // home
  reigning: (season: string) => `אלוף ${season}`,
  aheadOfSecond: (n: number) => (n === 0 ? 'בשוויון נקודות' : `${n} לפני השני`),
  linesTitle: 'קווי הדירוג',
  linesHint:
    'כל קו הוא שחקן לאורך העונות. למעלה זה מקום ראשון. בחרו שחקן אחד או כמה כדי להשוות את הדרך שלהם.',
  linesLabel: (competition: string) => `גרף מקומות הסיום ב${competition} לאורך העונות`,
  showAll: 'כולם',
  zoomIn: 'הגדלה',
  zoomOut: 'הקטנה',
  zoomReset: 'כל העונות',
  zoomHint: 'הגדלה: צביטה או Ctrl+גלגלת · גרירה להזזה',
  medalTable: 'טבלת המדליות',
  medalTableHint: 'לפי אליפויות, אחר כך מקומות שני ושלישי',
  allRecords: 'לכל השיאים',

  founded: (year: number) => `נוסד ${year}`,
  wallTitle: 'האלופים המכהנים',
  legendsTitle: 'היכל האגדות',
  legendsHint: 'כל השחקנים: אליפויות, ואחריהן מקומות שניים ושלישיים',
  memberSince: (season: string) => `בליגה מאז ${season}`,
  trophyCabinet: 'ארון הגביעים',
  trophyHint: 'גביע לאליפות, מדליה למקום שני ושלישי. לחיצה פותחת עונה',
  teamNames: 'כל השמות',
  teamNamesHint: 'ככל שהמקום גבוה יותר, השם גדול יותר. לחיצה פותחת עונה',
  noTrophies: 'הגביע הראשון עוד מחכה.',
  podiumShare: (podiums: number, rate: number) =>
    `${podiums === 1 ? 'פודיום אחד' : `${podiums} פודיומים`}, ${rate}% מהעונות`,

  // shared
  rank: 'מקום',
  player: 'שחקן',
  team: 'קבוצה',
  coach: 'מאמן',
  points: 'נקודות',
  pointsShort: 'נק׳',
  seasons: 'עונות',
  titles: 'אליפויות',
  seconds: 'מקום שני',
  thirds: 'מקום שלישי',
  podiums: 'פודיומים',
  average: 'ממוצע',
  best: 'שיא',
  seasonCount: (n: number) => plural(n, 'עונה אחת', 'עונות'),
  titleCount: (n: number) => plural(n, 'אליפות אחת', 'אליפויות'),
  pointsValue: (n: number) => `${n} נקודות`,
  rankValue: (n: number) => `מקום ${n}`,
  unknownRank: 'מקום לא ידוע',
  ofField: (n: number) => `מתוך ${n}`,
  noTeamName: 'שם הקבוצה לא נשמר',
  tie: 'שוויון',

  // season
  pickCompetition: 'תחרות',
  pickSeason: 'בחירת עונה',
  earlier: 'עונה קודמת',
  later: 'עונה הבאה',
  fieldCount: (n: number) => `${n} משתתפים`,
  titleMargin: (n: number) => (n === 0 ? 'אליפות בשוויון נקודות' : `פער אליפות ${n}`),
  averageOf: (n: number) => `ממוצע ${n}`,
  openPlayer: (name: string) => `לכרטיס של ${name}`,
  podium: 'פודיום',
  pointsLost: 'נקודות לא נשמרו',
  pointsLostNote:
    'הנקודות של העונה הזו לא נשמרו. מוצג סדר הסיום בלבד, והעונה לא נכנסת לחישובי נקודות.',
  proof: 'הוכחה',
  proofTitle: (season: string) => `הוכחה · ${season}`,
  proofOf: (i: number, n: number) => `${i} מתוך ${n}`,
  loading: 'טוען',
  imageFailed: 'התמונה לא נטענה. נסו שוב כשיש חיבור.',
  previousImage: 'התמונה הקודמת',
  nextImage: 'התמונה הבאה',
  downloadImage: 'הורדת התמונה',
  close: 'סגירה',
  keyboardHint: 'אפשר לעבור בין עונות עם החצים במקלדת',

  // downloads
  download: 'הורדה',
  downloadPng: 'תמונה לשיתוף',
  downloadPngHint: 'PNG · מוכנה לוואטסאפ',
  share: 'שיתוף',
  shareHint: 'שליחה ישירה מהטלפון',
  downloadCsv: 'טבלה לאקסל',
  downloadCsvHint: 'CSV · נפתח ב-Excel וב-Sheets',
  downloadArchive: 'הארכיון המלא',
  downloadArchiveHint: 'כל העונות וכל התחרויות · CSV',
  downloaded: 'הקובץ ירד',
  downloadFailed: 'ההורדה נכשלה. נסו שוב.',
  finalStandings: 'טבלה סופית',
  csv: {
    competition: 'תחרות',
    season: 'עונה',
    leagueName: 'שם הליגה',
    rank: 'מקום',
    player: 'שחקן',
    team: 'קבוצה',
    coach: 'מאמן',
    points: 'נקודות',
    gap: 'פער מהראשון',
    seasons: 'עונות',
    titles: 'אליפויות',
    seconds: 'מקום שני',
    thirds: 'מקום שלישי',
    podiums: 'פודיומים',
  },

  // player
  career: 'הדרך',
  careerHint: 'מקום הסיום בכל עונה, בכל תחרות',
  history: 'כל העונות',
  otherPlayers: 'שחקנים נוספים',
  headToHead: 'ראש בראש',
  headToHeadHint: 'בכמה עונות סיים מעל כל יריב, ובכמה מתחתיו',
  above: 'מעל',
  below: 'מתחת',
  together: 'עונות משותפות',
  showAllSeasons: (n: number) => `כל ${n} העונות`,
  showFewer: 'פחות',

  // records
  recordsTitle: 'ספר השיאים',
  recordChapter: {
    leaders: 'השליטים',
    margins: 'על קוצו של יוד',
    stories: 'סיפורי הליגה',
  } satisfies Record<ChapterId, string>,
  filterLabel: 'תחרויות בחישוב',
  mostTitles: 'הכי הרבה אליפויות',
  mostPodiums: 'הכי הרבה פודיומים',
  mostSeasons: 'הכי הרבה עונות',
  longestStreak: 'רצף אליפויות',
  streakValue: (n: number, competition: string) => `${n} ברצף ב${competition}`,
  bestAverage: 'הממוצע הגבוה',
  averageValue: (competition: string, seasons: number) => `${competition} · ${seasons} עונות`,
  closestTitle: 'האליפות הצמודה',
  closestValue: (n: number, rival: string) =>
    n === 0 ? `בשוויון נקודות מול ${rival}` : `${n} נק׳ לפני ${rival}`,
  biggestWin: 'הניצחון הגדול',
  biggestValue: (pct: number, rival: string) => `${pct}% לפני ${rival}`,
  mostSeconds: 'הסגן הנצחי',
  secondsValue: (n: number) => `${n} פעמים במקום השני`,
  biggestLeap: 'הזינוק הגדול',
  leapValue: (season: string, from: number, to: number) => `${season} · ממקום ${from} למקום ${to}`,
  rivalry: 'היריבות הגדולה',
  rivalryValue: (rival: string, meetings: number) => `מול ${rival} · ${meetings} עונות משותפות`,
  mostThirds: 'הברונזה הנצחית',
  thirdsValue: (n: number) => `${n} פעמים במקום השלישי`,
  heartbreak: 'הלב השבור',
  heartbreakValue: (season: string, gap: number, champion: string) =>
    gap === 0
      ? `${season} · שני בשוויון נקודות עם ${champion}`
      : `${season} · ${gap} נק׳ מאחורי ${champion}`,
  bestWithoutTitle: 'העונה הגדולה בלי תואר',
  bestWithoutTitleValue: (season: string, rank: number, pct: number) =>
    `${season} · מקום ${rank}, ${pct}% מעל ממוצע העונה`,
  steadiest: 'היציב',
  steadyValue: (seasons: number, spread: number) =>
    `${seasons} עונות · המקום זז בממוצע ${spread} בלבד`,
  aboveChampion: 'מעל האלוף',
  aboveChampionValue: (n: number) => `${n} פעמים סיים מעל האלוף המכהן`,
  form: 'הכושר הנוכחי',
  formValue: (played: number, of: number) =>
    played === of
      ? `מקום ממוצע ב-${of} העונות האחרונות`
      : `מקום ממוצע · ${played} מתוך ${of} העונות האחרונות`,
  longestWait: 'ההמתנה הארוכה',
  waitValue: (n: number, season: string) => `${n} עונות עד האליפות הראשונה · ${season}`,
  loyalName: 'נאמן לשם',
  loyalValue: (team: string, n: number) => `„${isolate(team)}” · ${n} עונות`,
  highScores: 'שיא נקודות בעונה',
  championsRoll: 'כל האלופים',
  noCompetitions: 'בחרו תחרות כדי לראות כאן נתונים.',

  // duel
  duelTitle: 'ראש בראש',
  duelPick: (n: 1 | 2): string => (n === 1 ? 'השחקן הראשון' : 'השחקן השני'),
  duelOpen: (a: string, b: string) => `${a} מול ${b}`,
  duelScore: 'עונות מעל היריב',
  duelTitles: 'אליפויות במפגשים',
  duelBiggest: 'הניצחון הגדול',
  duelStreak: 'רצף ניצחונות',
  duelMeetings: 'כל המפגשים',
  duelNever: 'השניים עוד לא נפגשו באותה עונה.',

  // quiz
  quizTitle: 'של מי הקבוצה?',
  quizHint: 'עשרה שמות מההיסטוריה של הליגה. מי עמד מאחורי כל אחד?',
  quizStart: 'לחידון',
  quizCount: (i: number, n: number) => `שאלה ${i} מתוך ${n}`,
  quizRight: 'נכון!',
  quizWrong: (name: string) => `זו הקבוצה של ${name}`,
  quizNext: 'הבאה',
  quizFinish: 'לתוצאה',
  quizScore: (score: number, n: number) => `${score} מתוך ${n}`,
  quizVerdict: {
    high: 'תהילת עולם. הזכות להשוויץ שלך.',
    middle: 'לא רע. עוד קצת וזה פודיום.',
    low: 'נראה שמישהו ישב כל השנים על הספסל.',
  },
  quizBest: (n: number) => `השיא שלך: ${n}`,
  quizAgain: 'סיבוב נוסף',
  quizShare: 'שליחה למשפחה',
  quizShareText: (score: number, n: number) =>
    `${score} מתוך ${n} בחידון „של מי הקבוצה?” של הפנתיאון. מי עובר אותי?`,
  copied: 'הטקסט הועתק',
  shareFailed: 'השליחה נכשלה. נסו שוב.',

  // history player, podium reveal, card
  historyPlay: 'ניגון ההיסטוריה',
  historyPause: 'עצירה',
  historySeek: 'עונה בהיסטוריה',
  historyNow: 'כל ההיסטוריה, עונה אחר עונה',
  historyChampion: (season: string, name: string) => `${season}: ${name}`,
  revealAgain: 'חשיפת הפודיום',
  brag: 'כרטיס להשוויץ',
  bestPlace: 'המקום הטוב ביותר',
  teamCount: 'שמות קבוצה',
  bragOf: (name: string) => `הכרטיס של ${name}`,

  counts: (seasons: number, players: number, competitions: number) =>
    `${seasons} עונות, ${players} שחקנים, ${competitions} תחרויות`,
  medalCredit: 'ציורי המדליות: game-icons.net, CC BY 3.0 ·',
  licenses: 'רישיונות',
};

export type Strings = typeof he;

const en: Strings = {
  dir: 'ltr',
  brand: brand.name.en,
  tagline: brand.tagline.en,
  league: 'Fantasy League',
  switchLanguage: 'עברית',
  switchLanguageLabel: 'החלפה לעברית',
  version: (v) => `Version ${v}`,
  nav: { home: 'Home', seasons: 'Seasons', records: 'Records' },
  navLabel: 'Main navigation',
  competition: {
    ucl: 'Champions League',
    'world-cup': 'World Cup',
    euro: 'Euro',
    'ligat-haal': 'Israeli Premier League',
  },
  competitionShort: {
    ucl: 'UCL',
    'world-cup': 'World Cup',
    euro: 'Euro',
    'ligat-haal': 'Israel',
  },

  reigning: (season) => `${season} champion`,
  aheadOfSecond: (n) => (n === 0 ? 'level on points' : `${n} ahead of second`),
  linesTitle: 'Rank lines',
  linesHint:
    'Each line is a player across the seasons. Top is first place. Pick one player or several to compare their paths.',
  linesLabel: (competition) => `Finishing positions in the ${competition} across the seasons`,
  showAll: 'Everyone',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'All seasons',
  zoomHint: 'Zoom: pinch or Ctrl+scroll · drag to move',
  medalTable: 'Medal table',
  medalTableHint: 'By titles, then second and third places',
  allRecords: 'All records',

  founded: (year) => `Est. ${year}`,
  wallTitle: 'Reigning champions',
  legendsTitle: 'Hall of legends',
  legendsHint: 'Every player: titles first, then seconds and thirds',
  memberSince: (season) => `In the league since ${season}`,
  trophyCabinet: 'Trophy cabinet',
  trophyHint:
    'A trophy for every title, a medal for second and third. Press one to open its season',
  teamNames: 'Every name',
  teamNamesHint: 'The higher the team finished, the larger its name. Press one to open its season',
  noTrophies: 'The first trophy is still to come.',
  podiumShare: (podiums, rate) =>
    `${podiums} ${podiums === 1 ? 'podium' : 'podiums'}, ${rate}% of seasons`,

  rank: 'Rank',
  player: 'Player',
  team: 'Team',
  coach: 'Coach',
  points: 'Points',
  pointsShort: 'pts',
  seasons: 'Seasons',
  titles: 'Titles',
  seconds: 'Second',
  thirds: 'Third',
  podiums: 'Podiums',
  average: 'Average',
  best: 'Best',
  seasonCount: (n) => plural(n, 'one season', 'seasons'),
  titleCount: (n) => plural(n, 'one title', 'titles'),
  pointsValue: (n) => `${n} points`,
  rankValue: (n) => `#${n}`,
  unknownRank: 'Rank unknown',
  ofField: (n) => `of ${n}`,
  noTeamName: 'Team name not kept',
  tie: 'Tie',

  pickCompetition: 'Competition',
  pickSeason: 'Choose a season',
  earlier: 'Earlier season',
  later: 'Later season',
  fieldCount: (n) => `${n} players`,
  titleMargin: (n) => (n === 0 ? 'title won level on points' : `title margin ${n}`),
  averageOf: (n) => `average ${n}`,
  openPlayer: (name) => `Open ${name}'s card`,
  podium: 'Podium',
  pointsLost: 'Points not kept',
  pointsLostNote:
    "This season's points were not kept. Only the finishing order is shown, and the season is left out of points statistics.",
  proof: 'Proof',
  proofTitle: (season) => `Proof · ${season}`,
  proofOf: (i, n) => `${i} of ${n}`,
  loading: 'Loading',
  imageFailed: 'The image did not load. Try again when you are online.',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  downloadImage: 'Download the image',
  close: 'Close',
  keyboardHint: 'Use the arrow keys to move between seasons',

  download: 'Download',
  downloadPng: 'Image to share',
  downloadPngHint: 'PNG · ready for WhatsApp',
  share: 'Share',
  shareHint: 'Send it straight from your phone',
  downloadCsv: 'Spreadsheet',
  downloadCsvHint: 'CSV · opens in Excel and Sheets',
  downloadArchive: 'Full archive',
  downloadArchiveHint: 'Every season of every competition · CSV',
  downloaded: 'Downloaded',
  downloadFailed: 'The download failed. Please try again.',
  finalStandings: 'Final standings',
  csv: {
    competition: 'Competition',
    season: 'Season',
    leagueName: 'League name',
    rank: 'Rank',
    player: 'Player',
    team: 'Team',
    coach: 'Coach',
    points: 'Points',
    gap: 'Behind first',
    seasons: 'Seasons',
    titles: 'Titles',
    seconds: 'Second',
    thirds: 'Third',
    podiums: 'Podiums',
  },

  career: 'The path',
  careerHint: 'Finishing position in every season of every competition',
  history: 'Every season',
  otherPlayers: 'Other players',
  headToHead: 'Head to head',
  headToHeadHint: 'In how many seasons they finished above each rival, and below',
  above: 'Above',
  below: 'Below',
  together: 'Seasons together',
  showAllSeasons: (n) => `All ${n} seasons`,
  showFewer: 'Show fewer',

  recordsTitle: 'Book of records',
  recordChapter: { leaders: 'The leaders', margins: 'By a hair', stories: 'League stories' },
  filterLabel: 'Competitions counted',
  mostTitles: 'Most titles',
  mostPodiums: 'Most podiums',
  mostSeasons: 'Most seasons',
  longestStreak: 'Title streak',
  streakValue: (n, competition) => `${n} in a row in the ${competition}`,
  bestAverage: 'Best average',
  averageValue: (competition, seasons) => `${competition} · ${seasons} seasons`,
  closestTitle: 'Closest title race',
  closestValue: (n, rival) =>
    n === 0 ? `level on points with ${rival}` : `${n} pts ahead of ${rival}`,
  biggestWin: 'Biggest win',
  biggestValue: (pct, rival) => `${pct}% ahead of ${rival}`,
  mostSeconds: 'Eternal runner-up',
  secondsValue: (n) => `${n} times second`,
  biggestLeap: 'Biggest leap',
  leapValue: (season, from, to) => `${season} · from ${from} up to ${to}`,
  rivalry: 'Greatest rivalry',
  rivalryValue: (rival, meetings) => `against ${rival} · ${meetings} seasons together`,
  mostThirds: 'Eternal bronze',
  thirdsValue: (n) => `${n} times third`,
  heartbreak: 'Heartbreak',
  heartbreakValue: (season, gap, champion) =>
    gap === 0
      ? `${season} · second, level on points with ${champion}`
      : `${season} · ${gap} pts behind ${champion}`,
  bestWithoutTitle: 'Best season without the title',
  bestWithoutTitleValue: (season, rank, pct) =>
    `${season} · finished ${rank}, ${pct}% above the season average`,
  steadiest: 'Steadiest',
  steadyValue: (seasons, spread) => `${seasons} seasons · a spread of only ${spread} places`,
  aboveChampion: 'Above the champion',
  aboveChampionValue: (n) => `${n} times finished above the reigning champion`,
  form: 'Current form',
  formValue: (played, of) =>
    played === of
      ? `average place over the last ${of} seasons`
      : `average place · ${played} of the last ${of} seasons`,
  longestWait: 'The long wait',
  waitValue: (n, season) => `${n} seasons before the first title · ${season}`,
  loyalName: 'Loyal to the name',
  loyalValue: (team, n) => `“${isolate(team)}” · ${n} seasons`,
  highScores: 'Season high score',
  championsRoll: 'Every champion',
  noCompetitions: 'Choose a competition to see the figures here.',

  duelTitle: 'Head to head',
  duelPick: (n) => (n === 1 ? 'First player' : 'Second player'),
  duelOpen: (a, b) => `${a} against ${b}`,
  duelScore: 'Seasons above the other',
  duelTitles: 'Titles when they met',
  duelBiggest: 'Biggest win',
  duelStreak: 'Winning streak',
  duelMeetings: 'Every meeting',
  duelNever: 'These two have yet to share a season.',

  quizTitle: 'Whose team is it?',
  quizHint: "Ten names from the league's history. Who was behind each one?",
  quizStart: 'Play',
  quizCount: (i, n) => `Question ${i} of ${n}`,
  quizRight: 'Correct!',
  quizWrong: (name) => `That was ${name}'s team`,
  quizNext: 'Next',
  quizFinish: 'See the result',
  quizScore: (score, n) => `${score} of ${n}`,
  quizVerdict: {
    high: 'Eternal glory. The bragging rights are yours.',
    middle: 'Not bad. A little more and it is a podium.',
    low: 'Someone spent all these years on the bench.',
  },
  quizBest: (n) => `Your best: ${n}`,
  quizAgain: 'Another round',
  quizShare: 'Send to the family',
  quizShareText: (score, n) =>
    `${score} of ${n} in The Pantheon's “Whose team is it?”. Who can beat me?`,
  copied: 'Text copied',
  shareFailed: 'Sending failed. Please try again.',

  historyPlay: 'Play the history',
  historyPause: 'Pause',
  historySeek: 'Season in history',
  historyNow: 'The whole history, season by season',
  historyChampion: (season, name) => `${season}: ${name}`,
  revealAgain: 'Reveal the podium',
  brag: 'Bragging card',
  bestPlace: 'Best place',
  teamCount: 'Team names',
  bragOf: (name) => `${name}'s card`,

  counts: (seasons, players, competitions) =>
    `${seasons} seasons, ${players} players, ${competitions} competitions`,
  medalCredit: 'Medal drawings: game-icons.net, CC BY 3.0 ·',
  licenses: 'Licences',
};

export const STRINGS: Record<Language, Strings> = { he, en };

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** Hebrew for Hebrew browsers or clocks set to Israel, English for everyone else. */
export function defaultLanguage(browserLanguages: readonly string[], timeZone = ''): Language {
  if (
    browserLanguages.some(
      (l) => l.toLowerCase().startsWith('he') || l.toLowerCase().startsWith('iw'),
    )
  )
    return 'he';
  return timeZone === 'Asia/Jerusalem' || timeZone === 'Asia/Tel_Aviv' ? 'he' : 'en';
}
