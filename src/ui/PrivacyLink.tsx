import { useI18n } from '../i18n/context';
import { privacyPage } from './privacyPage';

export function PrivacyLink({ className }: { className?: string }) {
  const { t, language } = useI18n();
  return (
    <a className={className} href={privacyPage(language)}>
      {t.privacy}
    </a>
  );
}
