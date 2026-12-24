import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS } from '../domain/competitions';
import { useI18n } from '../i18n/context';
import { countedText } from '../i18n/counted';
import { FilterLine } from './FilterLine';

interface Props {
  active: readonly CompetitionId[];
  onToggle: (id: CompetitionId) => void;
}

/** Which competitions are counted, at home and on Records. */
export function CompetitionFilter({ active, onToggle }: Props) {
  const { t } = useI18n();
  return (
    <FilterLine
      label={t.filterLabel}
      text={countedText(active, t)}
      options={COMPETITIONS.map((c) => ({
        value: c.id,
        label: t.competition[c.id],
        on: active.includes(c.id),
      }))}
      onPress={onToggle}
    />
  );
}
