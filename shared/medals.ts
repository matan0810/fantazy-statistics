import { DAY_MS } from './time.ts';

/** The medals there are to wear: each is a drawing in art/masks/ and a picture in public/medals/. */
export const MEDALS = [
  'shark-fin',
  'trident',
  'slingshot',
  'cook',
  'thunder-struck',
  'crown',
  'juggler',
  'galaxy',
  'tiger-head',
  'lion',
  'eagle-head',
  'wolf-head',
  'owl',
  'charging-bull',
  'dragon-head',
  'scorpion',
  'octopus',
  'elephant-head',
  'fox-head',
  'bear-head',
  'stag-head',
  'horse-head',
  'rooster',
  'sea-turtle',
  'penguin',
  'gorilla',
  'raven',
  'dolphin',
  'pegasus',
  'medusa-head',
  'minotaur',
  'spartan-helmet',
  'trojan-horse',
  'griffin-symbol',
  'thor-hammer',
  'soccer-ball',
  'soccer-kick',
  'pizza-slice',
  'hamburger',
  'rocket',
  'astronaut-helmet',
  'guitar',
  'chess-queen',
  'pirate-skull',
  'samurai-helmet',
  'viking-head',
  'volcano',
] as const;
export type MedalName = (typeof MEDALS)[number];
export const isMedal = (v: unknown): v is MedalName => MEDALS.some((name) => name === v);

/** How long a link connects whoever opens it to a player: a personal one, or the group's. */
export const INVITE_MS = 7 * DAY_MS;

/** More would not fit a season's form, or a screen. */
export const MAX_PLAYERS = 40;

/**
 * The colours there are: first those of players to come, then those the first nine began with. Any two
 * are told apart on the light page and on the dark one (a test measures it).
 */
export const COLOURS = [
  '#a73ab2',
  '#6558e0',
  '#87604c',
  '#0172a8',
  '#168021',
  '#f06dd5',
  '#7d6597',
  '#d88caa',
  '#f6600c',
  '#437668',
  '#c22879',
  '#c43b10',
  '#6f93e6',
  '#d9566b',
  '#9cc463',
  '#a785e0',
  '#e09a52',
  '#45b48a',
  '#c3cad4',
  '#dcc25e',
  '#5fbfd0',
  '#f41028',
  '#a06410',
  '#64641c',
  '#40b810',
  '#347040',
  '#108858',
  '#108888',
  '#107cf4',
  '#1c4cf4',
  '#9410f4',
  '#dc10f4',
  '#f410b8',
  '#58647c',
  '#ac4c64',
  '#a04c28',
  '#647c10',
  '#c4dcac',
  '#58f47c',
  '#10707c',
  '#1c64d0',
  '#5858ac',
  '#ac58f4',
  '#b810dc',
  '#f4107c',
  '#a07064',
  '#d0284c',
  '#c46440',
] as const;
export type Colour = (typeof COLOURS)[number];
export const isColour = (v: unknown): v is Colour => COLOURS.some((c) => c === v);

/** The colours nobody has. */
export const freeColours = (taken: readonly string[]): Colour[] =>
  COLOURS.filter((c) => !taken.some((t) => t.toLowerCase() === c));

/** The first colour nobody has; when all are taken they go round again. */
export const nextColour = (taken: readonly string[]): string =>
  freeColours(taken)[0] ?? COLOURS[taken.length % COLOURS.length] ?? COLOURS[0];
