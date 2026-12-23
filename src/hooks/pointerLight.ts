interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Where a pointer is over a box: the light's place in it, in percent, and how far the thing in
 * the box turns toward the pointer, from -1 to 1 each way.
 */
export function lightAt({ left, top, width, height }: Box, x: number, y: number) {
  const across = width ? clamp((x - left) / width, 0, 1) : 0.5;
  const down = height ? clamp((y - top) / height, 0, 1) : 0.5;
  return {
    '--light-x': `${(across * 100).toFixed(1)}%`,
    '--light-y': `${(down * 100).toFixed(1)}%`,
    '--turn-x': (across * 2 - 1).toFixed(2),
    '--turn-y': (down * 2 - 1).toFixed(2),
  };
}
