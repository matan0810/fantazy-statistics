import { routeHash } from '../../domain/routes';
import { useI18n } from '../../i18n/context';
import { Row } from '../../ui/Row';
import { Rows } from '../../ui/Rows';
import { privacyPage } from '../../ui/privacyPage';

/** What there is to know of the site itself: how it works, what it is, and privacy. */
export function SiteLinks() {
  const { t, language } = useI18n();
  return (
    <Rows>
      <Row href={routeHash({ name: 'how-to-use' })} title={t.tour.title} />
      <Row href={routeHash({ name: 'about' })} title={t.about} />
      <Row href={privacyPage(language)} title={t.privacy} />
    </Rows>
  );
}
