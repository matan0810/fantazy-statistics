import type { CSSProperties } from 'react';

/** Values for a style sheet, as the custom properties of an element. */
export const cssVars = (vars: Record<`--${string}`, string | number>): CSSProperties => vars;
