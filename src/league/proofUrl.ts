import { PICTURE_PATH } from '../../shared/parse';

const site = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Where a season's screenshot is: on the server if it was added there, else a file of the site. */
export const proofUrl = (path: string): string =>
  (PICTURE_PATH.test(path) ? __API_ORIGIN__ : site) + path;
