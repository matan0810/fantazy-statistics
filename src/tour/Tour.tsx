import type { Route } from '../domain/routes';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { moveInPlace } from '../hooks/useRoute';
import { openCounted } from '../layout/openCounted';
import { SAVED } from '../saved';
import { TourSteps } from './TourSteps';

/** Opens the tour: once on a device, the first time it is at home, and whenever its address is. */
export function Tour({ route }: { route: Route }) {
  const [seen, setSeen] = useLocalStorage(SAVED.tour, false, (value) => value === true);
  const asked = route.name === 'how-to-use';
  const open = asked || (route.name === 'home' && !seen);
  if (!open) return null;

  const end = () => {
    setSeen(true);
    if (asked) moveInPlace('#/');
  };
  return (
    <TourSteps
      onEnd={end}
      onCount={() => {
        end();
        openCounted();
      }}
    />
  );
}
