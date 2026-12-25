const hue = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  // Greys have no place in the rainbow: they come last.
  if (span < 0.12) return 360;
  const sixth = max === r ? (g - b) / span : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  // Turned a little, so that the reds do not split between the two ends.
  return (sixth * 60 + 380) % 360;
};

/** Colours in the order of the rainbow, so that a long gallery can be searched by eye. */
export const byHue = <T extends string>(colours: readonly T[]): T[] =>
  [...colours].sort((a, b) => hue(a) - hue(b));
