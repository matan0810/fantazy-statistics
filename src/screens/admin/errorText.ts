import { ApiError } from '../../admin/api';
import type { Strings } from '../../i18n/strings';

/** What went wrong with a call to the server, in words. */
export function errorText(
  t: Strings,
  error: unknown,
  /** What a refusal means here, where it means something closer. */
  here: Partial<Record<number, string>> = {},
): string {
  const status = error instanceof ApiError ? error.status : -1;
  const said = here[status];
  if (said !== undefined) return said;
  if (status === 0) return t.admin.errors.offline;
  if (status === 401 || status === 403) return t.admin.errors.refused;
  if (status === 409) return t.admin.errors.changed;
  if (status === 423) return t.admin.errors.locked;
  if (status === 428) return t.admin.errors.confirm;
  if (status === 429) return t.admin.errors.wait;
  return t.admin.errors.failed;
}
