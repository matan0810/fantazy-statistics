import type { ReactNode } from 'react';
import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { useArrowKeys } from '../../hooks/useArrowKeys';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { ChevronIcon } from '../../ui/icons';
import styles from './Seasons.module.css';

interface Props {
  earlier: Season | undefined;
  later: Season | undefined;
  onPick: (id: number) => void;
  children: ReactNode;
}

/** The way to the whole season, between arrows to the years beside it: the earlier on the left. */
export function YearSteps({ earlier, later, onPick, children }: Props) {
  const { t } = useI18n();
  useArrowKeys((to) => {
    const next = to === 'left' ? earlier : later;
    if (next) onPick(next.id);
    return next !== undefined;
  });
  const step = (season: Season | undefined, said: string, back: boolean) => (
    <Button
      icon
      disabled={!season}
      aria-label={season ? `${said}: ${seasonLabel(season.year, season.competition)}` : said}
      onClick={() => season && onPick(season.id)}
    >
      <ChevronIcon back={back} />
    </Button>
  );
  return (
    <div className={styles.steps} dir="ltr">
      {step(earlier, t.earlier, true)}
      {children}
      {step(later, t.later, false)}
    </div>
  );
}
