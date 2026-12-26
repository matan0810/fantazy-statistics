import type { SiteOverview } from '../../../shared/site';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Facts } from './Facts';
import styles from '../Admin.module.css';

interface Props {
  site: SiteOverview;
  /** Seasons that can still be corrected; null until known. */
  open: number | null;
}

/** The site in numbers: totals, and never whose. */
export function SiteNumbers({ site, open }: Props) {
  const { t } = useI18n();
  const { players } = useLeague();
  return (
    <section className={styles.block} aria-labelledby="numbers">
      <h2 id="numbers">{t.admin.numbers}</h2>
      <Facts
        rows={[
          [t.admin.accounts, String(site.accounts)],
          [t.admin.connectedPlayers, t.admin.outOf(site.connected, players.length)],
          [t.admin.visits, t.admin.sums(site.uses.visit)],
          [t.admin.signedInVisits, t.admin.sums(site.uses.account)],
          ...(open === null ? [] : [[t.admin.openSeasons, String(open)] as const]),
        ]}
      />
      <p>{t.admin.visitsHint}</p>
    </section>
  );
}
