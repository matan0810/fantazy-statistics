import { readToken } from '../admin/token';
import { routeHash } from '../domain/routes';
import { goTo } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { setLook, useLook } from '../look/look';
import { Button } from '../ui/Button';
import { GlobeIcon, MedalIcon, MenuIcon, MoonIcon, SunIcon } from '../ui/icons';
import { Menu } from '../ui/Menu';

/** The header's one button: how the site looks, its language, and a player's own medal. */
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
        // Only on a device someone signed in on: to all others it would lead nowhere.
        ...(readToken()
          ? [
              {
                key: 'medal',
                label: t.mine.title,
                icon: <MedalIcon />,
                onSelect: () => goTo(routeHash({ name: 'my-medal' })),
                divider: true,
              },
            ]
          : []),
      ]}
      trigger={(props) => (
        <Button {...props} icon variant="quiet" aria-label={t.menu} title={t.menu}>
          <MenuIcon />
        </Button>
      )}
    />
  );
}
