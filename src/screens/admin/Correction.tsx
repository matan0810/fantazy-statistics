import { askOverview } from '../../admin/api';
import { useAnswer } from '../../hooks/useAnswer';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Locked } from './Locked';
import { Problem } from './Problem';
import { SeasonEditor } from './SeasonEditor';

/** A season that is there: open to correct, or locked but for one value at a time. */
export function Correction({ token, id }: { token: string; id: number }) {
  const { t } = useI18n();
  const { answer: overview, error, load } = useAnswer(askOverview, token);
  if (error !== null)
    return (
      <>
        <Problem error={error} />
        <Button onClick={() => void load()}>{t.admin.retry}</Button>
      </>
    );
  if (!overview) return <p role="status">{t.loading}</p>;
  const until = overview.open.find((o) => o.season === id)?.until;
  if (until === undefined)
    return <Locked key={overview.confirmed} token={token} id={id} until={overview.confirmed} />;
  return <SeasonEditor token={token} id={id} until={until} />;
}
