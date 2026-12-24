import type { Player } from '../../shared/types';

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const encoded = (v: number) =>
  Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));

/** How deep the glass is, and how much richer than the flat colour: measured from renders. */
const DEPTH = 0.14;
const RICHNESS = 1.25;

/**
 * The glass of a player's medal, in their colour. The pictures of the medals are gold alone,
 * with this showing through, so a player keeps their colour whichever medal they choose.
 */
export function enamel(colour: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(colour)) return '#0a0a0b';
  const rgb = [1, 3, 5].map((i) => linear(parseInt(colour.slice(i, i + 2), 16) / 255));
  const grey = rgb.reduce((a, b) => a + b, 0) / 3;
  const most = Math.max(...rgb);
  // Glass of no colour would look like dust: a grey becomes black onyx.
  const colourful = most ? Math.min(1, (most - Math.min(...rgb)) / most / 0.5) : 0;
  const depth = DEPTH * colourful ** 2;
  return `#${rgb
    .map((v) => Math.min(1, Math.max(0, grey + (v - grey) * RICHNESS)) * depth)
    .map((v) => encoded(v).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** The gold of the player's medal (art/README.md); undefined until they have one. */
export const medalOf = ({ medal }: Pick<Player, 'medal'>): string | undefined =>
  medal ? `${import.meta.env.BASE_URL}medals/${medal}.webp` : undefined;
