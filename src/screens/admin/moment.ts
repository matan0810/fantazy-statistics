import type { Language } from '../../i18n/strings';

/** A day and an hour, as the reader's language writes them. */
export const momentOf = (language: Language, at: number): string =>
  new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(at);
