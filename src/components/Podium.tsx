import { useEffect, useRef, type ReactNode } from 'react';
import type { CompetitionId, Player } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { useArt } from '../ui/art';
import styles from './Podium.module.css';
import { podiumSlots, type Place } from './podiumSlots';
import { PeekLink } from '../peek/PeekLink';

export interface PodiumEntry {
  place: Place;
  player: Player;
  href: string;
  team: ReactNode;
  points: number | null;
}

interface Props {
  competition: CompetitionId;
  entries: PodiumEntry[];
  label: string;
  /** Whether the places are being revealed, third to first (usePodiumReveal). */
  revealing?: boolean;
}

/**
 * The first three on a marble podium: the champion under the trophy, the others under their
 * medals. It is a picture, so it is built the same way in any language; a place nobody is on
 * record for loses its medal.
 */
export function Podium({ competition, entries, label, revealing = false }: Props) {
  const { t, name } = useI18n();
  const art = useArt();
  const slots = podiumSlots(entries);
  const podium = useRef<HTMLDivElement>(null);
  // The names are on the blocks: the whole podium has to be on the screen to be announced.
  useEffect(() => {
    if (revealing) podium.current?.scrollIntoView({ block: 'end' });
  }, [revealing]);
  return (
    <div
      ref={podium}
      className={styles.podium}
      role="group"
      aria-label={label}
      dir="ltr"
      data-revealing={revealing ? '' : undefined}
    >
      <div className={styles.stage}>
        <img
          key={competition}
          className={styles.picture}
          src={art.podium[competition]}
          width={1500}
          height={920}
          alt=""
        />
        {slots.map(({ place, entry }) =>
          entry ? (
            // The trophy opens what the name below it does, which is the link that is announced.
            <PeekLink
              key={place}
              className={`${styles.spot} shine`}
              data-place={place}
              href={entry.href}
              tabIndex={-1}
              aria-hidden="true"
            >
              <span className="glint" />
            </PeekLink>
          ) : (
            <span key={place} className={styles.missing} data-place={place} />
          ),
        )}
        {revealing &&
          slots.map(({ place }) => (
            <span
              key={place}
              className={`${styles.missing} ${styles.lifting}`}
              data-place={place}
            />
          ))}
      </div>
      <div className={styles.names}>
        {slots.map(({ place, entry }) => (
          <div key={place} className={styles.slot} data-place={place}>
            {entry && (
              <PeekLink href={entry.href} dir="auto">
                <span className={styles.name}>{name(entry.player)}</span>
                <span className={styles.team}>{entry.team}</span>
                {entry.points !== null && (
                  <span className={`${styles.points} num`}>
                    {entry.points}
                    <span className="visually-hidden"> {t.points}</span>
                  </span>
                )}
              </PeekLink>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
