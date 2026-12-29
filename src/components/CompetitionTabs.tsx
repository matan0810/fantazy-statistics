import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS } from '../domain/competitions';
import { useI18n } from '../i18n/context';
import { Segmented } from '../ui/Segmented';

interface Props {
  value: CompetitionId;
  onChange: (id: CompetitionId) => void;
}

/** One competition at a time. */
export function CompetitionTabs({ value, onChange }: Props) {
  const { t } = useI18n();
  return (
    <Segmented
      label={t.pickCompetition}
      value={value}
      onChange={onChange}
      options={COMPETITIONS.map((c) => ({ value: c.id, label: t.competitionShort[c.id] }))}
    />
  );
}
