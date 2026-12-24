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

/** How long a personal link connects whoever opens it to their player. */
export const INVITE_MS = 7 * 24 * 60 * 60 * 1000;

/** More would not fit a season's form, or a screen. */
export const MAX_PLAYERS = 40;

/** Colours for players to come, apart from those of the first nine. */
export const COLOURS = [
  '#e58bb5',
  '#b98468',
  '#8fd9bd',
  '#f0806a',
  '#8790e8',
  '#a9b85a',
  '#d0a3e8',
  '#5f9ea8',
  '#e8b48c',
  '#7fb8e8',
  '#c97fa0',
  '#9fae8f',
] as const;

/** The first colour nobody has; when all are taken they go round again. */
export function nextColour(taken: readonly string[]): string {
  const free = COLOURS.find((c) => !taken.some((t) => t.toLowerCase() === c));
  return free ?? COLOURS[taken.length % COLOURS.length] ?? COLOURS[0];
}
