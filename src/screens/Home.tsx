import { ChampionCup } from '../components/ChampionCup';
import { COMPETITIONS } from '../domain/competitions';
import { champions } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Section } from '../ui/Section';
import { Hero } from './home/Hero';
import { Legends } from './home/Legends';
import styles from './Home.module.css';

/** Who holds the trophies now, and everyone who ever did. */
export function Home() {
  const { t } = useI18n();
  const league = useLeague();
  const latest = COMPETITIONS.flatMap((c) => champions(league, c.id).slice(0, 1));

  return (
    <main>
      <Hero />
      <div className={styles.page}>
        <Section title={t.wallTitle} id="wall">
          <div className={styles.cups} data-stagger>
            {latest.map((entry) => (
              <ChampionCup key={entry.season.id} entry={entry} />
            ))}
          </div>
        </Section>

        <Legends />
      </div>
    </main>
  );
}
