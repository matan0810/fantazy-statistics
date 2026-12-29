import type { Language } from '../i18n/strings';

/** The page the owner's sites share (repository `matan0810.github.io`): Hebrew, then English. */
const PAGE: Record<Language, string> = {
  he: 'https://matan0810.github.io/privacy.html',
  en: 'https://matan0810.github.io/privacy.html#en',
};

export const privacyPage = (language: Language) => PAGE[language];
