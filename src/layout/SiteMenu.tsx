import { useI18n } from '../i18n/context';
import { setLook, useLook } from '../look/look';
import { Button } from '../ui/Button';
import { GlobeIcon, MenuIcon, MoonIcon, SunIcon } from '../ui/icons';
import { Menu } from '../ui/Menu';

/** The header's one button: how the site looks, and its language. */
export function SiteMenu() {
  const { t, language, setLanguage } = useI18n();
  const look = useLook();
  const other = look === 'light' ? 'dark' : 'light';
  return (
    <Menu
      label={t.menu}
      items={[
        {
          key: 'look',
          label: t.switchLook[other],
          icon: other === 'dark' ? <MoonIcon /> : <SunIcon />,
          onSelect: () => setLook(other),
        },
        {
          key: 'language',
          label: t.switchLanguage,
          icon: <GlobeIcon />,
          onSelect: () => setLanguage(language === 'he' ? 'en' : 'he'),
        },
      ]}
      trigger={(props) => (
        <Button {...props} icon variant="quiet" aria-label={t.menu} title={t.menu}>
          <MenuIcon />
        </Button>
      )}
    />
  );
}
