/**
 * Wraps a name that may be in the other direction (an English team in a Hebrew line, or the
 * reverse), so that the words, commas and figures around it keep their own order.
 */
export const isolate = (text: string) => `\u2068${text}\u2069`;
